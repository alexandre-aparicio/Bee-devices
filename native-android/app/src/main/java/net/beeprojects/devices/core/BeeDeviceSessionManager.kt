package net.beeprojects.devices.core

import org.json.JSONObject
import java.net.URI
import java.net.URLDecoder
import java.nio.charset.StandardCharsets
import java.util.UUID
import java.util.concurrent.atomic.AtomicLong
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

data class BeeDeviceSession(
    val deviceId: String,
    val baseUrl: String,
    val pairingSecret: String,
    val accessToken: String = "",
    val accessTokenExpiresAt: String = "",
    val refreshToken: String = "",
    val refreshTokenExpiresAt: String = "",
    val pendingExchangeRequestId: String = "",
    val pendingRefreshRequestId: String = "",
    val status: String = "pending",
    val deviceName: String = "",
    val requestedAt: String = ""
) {
    fun toJson(): String = JSONObject()
        .put("deviceId", deviceId)
        .put("baseUrl", baseUrl)
        .put("pairingSecret", pairingSecret)
        .put("accessToken", accessToken)
        .put("accessTokenExpiresAt", accessTokenExpiresAt)
        .put("refreshToken", refreshToken)
        .put("refreshTokenExpiresAt", refreshTokenExpiresAt)
        .put("pendingExchangeRequestId", pendingExchangeRequestId)
        .put("pendingRefreshRequestId", pendingRefreshRequestId)
        .put("status", status)
        .put("deviceName", deviceName)
        .put("requestedAt", requestedAt)
        .toString()

    companion object {
        fun fromJson(raw: String): BeeDeviceSession {
            val json = JSONObject(raw)
            return BeeDeviceSession(
                deviceId = json.getString("deviceId"),
                baseUrl = json.getString("baseUrl"),
                pairingSecret = json.getString("pairingSecret"),
                accessToken = json.optString("accessToken"),
                accessTokenExpiresAt = json.optString("accessTokenExpiresAt"),
                refreshToken = json.optString("refreshToken"),
                refreshTokenExpiresAt = json.optString("refreshTokenExpiresAt"),
                pendingExchangeRequestId = json.optString("pendingExchangeRequestId"),
                pendingRefreshRequestId = json.optString("pendingRefreshRequestId"),
                status = json.optString("status", "pending"),
                deviceName = json.optString("deviceName"),
                requestedAt = json.optString("requestedAt")
            )
        }
    }
}

/**
 * Implements Bee Core's rotating session protocol. Request IDs are committed to
 * Keystore-encrypted storage before exchange/refresh calls so a lost response can
 * be retried idempotently with the same identifier.
 */

internal fun extractBeePairingToken(payload: String): String {
    val uri = try { URI(payload.trim()) } catch (_: Exception) {
        throw IllegalArgumentException("El QR no contiene una dirección de vinculación válida.")
    }
    require(
        uri.scheme == "bee-device" && uri.host == "pair" &&
            uri.rawUserInfo == null && uri.rawPath.isNullOrEmpty() &&
            uri.port == -1 && uri.rawFragment == null
    ) {
        "Este QR no pertenece al sistema de vinculación Bee."
    }
    val parameters = (uri.rawQuery ?: "").split('&')
    require(parameters.size == 1 && parameters.single().substringBefore('=') == "token") {
        "El QR contiene parámetros de vinculación no permitidos."
    }
    val rawToken = parameters.single().substringAfter('=', "")
    require(rawToken.isNotBlank() && rawToken.length <= 4096) {
        "El QR no contiene un token de vinculación válido."
    }
    // In URI query syntax '+' is a literal plus, unlike form-urlencoded data.
    val token = URLDecoder.decode(
        rawToken.replace("+", "%2B"),
        StandardCharsets.UTF_8.name()
    )
    require(token.isNotBlank() && token.length <= 4096 && token.none { it.isISOControl() }) {
        "El QR no contiene un token de vinculación válido."
    }
    return token
}

interface BeeDeviceSessionStorage {
    fun save(serializedSession: String)
    fun read(): String?
    fun clear()
}

class BeeDeviceSessionManager(
    private val endpoint: BeeCoreEndpoint,
    private val api: BeeCoreTransport,
    private val store: BeeDeviceSessionStorage
) {
    private val refreshMutex = Mutex()
    private val exchangeMutex = Mutex()
    private val sessionGeneration = AtomicLong(0L)
    private val sessionLock = Any()
    @Volatile var session: BeeDeviceSession? = null
        private set

    suspend fun pair(qrPayload: String, deviceName: String): BeeDeviceSession {
        require(session == null) { "Ya existe una sesión Bee vinculada o pendiente." }
        val generationAtStart = sessionGeneration.get()
        val token = extractBeePairingToken(qrPayload)
        val normalizedDeviceName = deviceName.trim()
        require(normalizedDeviceName.isNotBlank() && normalizedDeviceName.length <= 80 &&
            normalizedDeviceName.none { it.isISOControl() }) {
            "El nombre del dispositivo debe tener entre 1 y 80 caracteres válidos."
        }
        val result = api.request(
            "/connected-devices/pair",
            method = "POST",
            body = JSONObject()
                .put("token", token)
                .put("name", normalizedDeviceName)
                .put("deviceType", "companion")
                .put("platform", "android")
                .put("appVersion", "1.0.0")
        )
        val pairingStatus = result.optString("status", "pending")
        require(pairingStatus == "pending" || pairingStatus == "active") {
            "Bee Core no ha aceptado la solicitud de vinculación."
        }
        val pairingSecret = listOf(
            result.optString("pairingSecret"),
            result.optString("deviceCredential")
        ).firstOrNull { it.isNotBlank() && it != "null" }.orEmpty()
        val deviceId = result.optString("deviceId")
        require(
            deviceId.isNotBlank() && deviceId != "null" && deviceId.length <= 128 && deviceId.none { it.isISOControl() } &&
                pairingSecret.length in 40..4096 && pairingSecret.none { it.isISOControl() }
        ) {
            "Bee Core devolvió una respuesta de emparejamiento incompleta o no válida."
        }
        val created = BeeDeviceSession(
            deviceId = deviceId,
            baseUrl = endpoint.value(),
            pairingSecret = pairingSecret,
            // Even if approval is immediate, the rotating access/refresh tokens
            // have not been exchanged yet. Keep the local state pending until that exchange.
            status = "pending",
            deviceName = normalizedDeviceName,
            requestedAt = java.time.Instant.now().toString()
        )
        synchronized(sessionLock) {
            check(sessionGeneration.get() == generationAtStart && session == null) {
                "La vinculación se canceló porque la sesión cambió durante la solicitud."
            }
            persist(created)
            session = created
        }
        return created
    }

    suspend fun restore(): BeeDeviceSession? {
        val generationAtStart = sessionGeneration.get()
        val sessionAtStart = session
        val restored = try {
            val raw = store.read() ?: return null
            BeeDeviceSession.fromJson(raw).also { candidate ->
                require(
                    candidate.deviceId.isNotBlank() && candidate.deviceId != "null" && candidate.deviceId.length <= 128 &&
                        candidate.deviceId.none { it.isISOControl() } &&
                        candidate.pairingSecret.length in 40..4096 &&
                        candidate.pairingSecret.none { it.isISOControl() }
                ) {
                    "El registro de vinculación local está incompleto."
                }
            }
        } catch (_: Exception) {
            // Corrupt JSON, damaged ciphertext, invalid origin or a Keystore key invalidation
            // must not permanently trap the app in an unrestorable local pairing state.
            clearIfUnchanged(sessionAtStart, generationAtStart)
            return null
        }
        val current = restored
        try {
            synchronized(sessionLock) {
                check(sessionGeneration.get() == generationAtStart) {
                    "La restauración se canceló porque la sesión se cerró."
                }
                // Validate and switch origin atomically with publishing the restored session.
                endpoint.update(current.baseUrl, hasSession = false)
                session = current
            }
        } catch (error: IllegalArgumentException) {
            clearIfUnchanged(sessionAtStart, generationAtStart)
            return null
        }

        if (current.refreshToken.isNotBlank()) {
            current = ensureValidAccessToken()
            return current
        }
        if (current.pendingExchangeRequestId.isNotBlank()) {
            return establishRotatingSession()
        }

        val status = try {
            api.request(
                "/connected-devices/pairing-status",
                pairingSecret = current.pairingSecret
            ).optString("status")
        } catch (error: BeeCoreHttpException) {
            if (error.statusCode == 401 || error.statusCode == 404) clearIfCurrent(current, generationAtStart)
            throw error
        }
        synchronized(sessionLock) {
            check(sessionGeneration.get() == generationAtStart && session == current) {
                "La restauración se canceló porque la sesión cambió durante la comprobación."
            }
        }
        if (status == "active") return establishRotatingSession()
        if (status == "pending") return current
        clearIfCurrent(current, generationAtStart)
        return null
    }

    suspend fun checkApproval(): BeeDeviceSession {
        val generationAtStart = sessionGeneration.get()
        val current = session ?: throw IllegalStateException("No existe una solicitud de vinculación.")
        if (current.status != "pending") return ensureValidAccessToken()
        val response = try {
            api.request(
                "/connected-devices/pairing-status",
                pairingSecret = current.pairingSecret
            )
        } catch (error: BeeCoreHttpException) {
            if (error.statusCode == 401 || error.statusCode == 404) {
                clearIfCurrent(current, generationAtStart)
            }
            throw error
        }
        synchronized(sessionLock) {
            check(sessionGeneration.get() == generationAtStart && session == current) {
                "La solicitud de vinculación cambió durante la comprobación."
            }
        }
        return when (response.optString("status")) {
            "pending" -> current
            "active" -> establishRotatingSession()
            else -> {
                clearIfCurrent(current, generationAtStart)
                throw IllegalStateException("Bee Core ha cerrado o revocado la solicitud de vinculación.")
            }
        }
    }

    suspend fun ensureValidAccessToken(): BeeDeviceSession = refreshMutex.withLock {
        val generationAtStart = sessionGeneration.get()
        var current = session ?: throw IllegalStateException("No hay una sesión Bee Devices.")
        if (current.accessToken.isNotBlank() && expiresAfter(current.accessTokenExpiresAt, 60_000L)) {
            synchronized(sessionLock) {
                check(sessionGeneration.get() == generationAtStart && session == current) {
                    "La sesión se cerró durante la operación."
                }
            }
            return@withLock current
        }
        if (current.refreshToken.isBlank() || !expiresAfter(current.refreshTokenExpiresAt, 0L)) {
            clearIfCurrent(current, generationAtStart)
            throw IllegalStateException("La sesión ha caducado. Vuelve a vincular el dispositivo.")
        }

        if (current.pendingRefreshRequestId.isBlank()) {
            val updated = current.copy(pendingRefreshRequestId = UUID.randomUUID().toString())
            synchronized(sessionLock) {
                check(sessionGeneration.get() == generationAtStart && session == current) {
                    "La sesión se cerró antes de renovar las credenciales."
                }
                persist(updated)
                session = updated
            }
            current = updated
        }

        try {
            val response = api.request(
                "/connected-devices/device/session/refresh",
                method = "POST",
                body = JSONObject()
                    .put("refreshToken", current.refreshToken)
                    .put("requestId", current.pendingRefreshRequestId)
            )
            validateTokenResponse(response)
            val updated = current.copy(
                accessToken = response.getString("accessToken"),
                accessTokenExpiresAt = response.getString("accessTokenExpiresAt"),
                refreshToken = response.getString("refreshToken"),
                refreshTokenExpiresAt = response.getString("refreshTokenExpiresAt"),
                pendingRefreshRequestId = "",
                status = "active"
            )
            synchronized(sessionLock) {
                check(sessionGeneration.get() == generationAtStart && session == current) {
                    "La sesión se cerró mientras se renovaban las credenciales."
                }
                persist(updated)
                session = updated
            }
            updated
        } catch (error: BeeCoreHttpException) {
            if (error.statusCode == 401 || error.statusCode == 404) clearIfCurrent(current, generationAtStart)
            throw error
        }
    }

    suspend fun clear() {
        synchronized(sessionLock) {
            sessionGeneration.incrementAndGet()
            session = null
            store.clear()
        }
    }

    private fun clearIfCurrent(expected: BeeDeviceSession, generation: Long) {
        synchronized(sessionLock) {
            if (sessionGeneration.get() == generation && session == expected) {
                sessionGeneration.incrementAndGet()
                session = null
                store.clear()
            }
        }
    }

    private fun clearIfUnchanged(expected: BeeDeviceSession?, generation: Long) {
        synchronized(sessionLock) {
            if (sessionGeneration.get() == generation && session == expected) {
                sessionGeneration.incrementAndGet()
                session = null
                store.clear()
            }
        }
    }

    private suspend fun establishRotatingSession(): BeeDeviceSession = exchangeMutex.withLock {
        val generationAtStart = sessionGeneration.get()
        var current = session ?: throw IllegalStateException("No existe una sesión pendiente.")
        if (current.refreshToken.isNotBlank()) return@withLock ensureValidAccessToken()
        if (current.pendingExchangeRequestId.isBlank()) {
            val updated = current.copy(pendingExchangeRequestId = UUID.randomUUID().toString())
            synchronized(sessionLock) {
                check(sessionGeneration.get() == generationAtStart && session == current) {
                    "La sesión se cerró antes de intercambiar las credenciales."
                }
                persist(updated)
                session = updated
            }
            current = updated
        }
        val response = try {
            api.request(
                "/connected-devices/device/session/exchange",
                method = "POST",
                body = JSONObject().put("requestId", current.pendingExchangeRequestId),
                bearerToken = current.pairingSecret
            )
        } catch (error: BeeCoreHttpException) {
            if (error.statusCode == 401 || error.statusCode == 404) clearIfCurrent(current, generationAtStart)
            throw error
        }
        validateTokenResponse(response)
        val updated = current.copy(
            accessToken = response.getString("accessToken"),
            accessTokenExpiresAt = response.getString("accessTokenExpiresAt"),
            refreshToken = response.getString("refreshToken"),
            refreshTokenExpiresAt = response.getString("refreshTokenExpiresAt"),
            pendingExchangeRequestId = "",
            status = "active"
        )
        synchronized(sessionLock) {
            check(sessionGeneration.get() == generationAtStart && session == current) {
                "La sesión se cerró mientras se intercambiaban las credenciales."
            }
            persist(updated)
            session = updated
        }
        updated
    }

    private fun validateTokenResponse(response: JSONObject) {
        val accessToken = response.optString("accessToken")
        val accessExpiry = response.optString("accessTokenExpiresAt")
        val refreshToken = response.optString("refreshToken")
        val refreshExpiry = response.optString("refreshTokenExpiresAt")
        require(
            accessToken.isNotBlank() && accessToken != "null" && accessToken.length <= 8192 &&
                accessToken.none { it.isISOControl() } &&
                refreshToken.isNotBlank() && refreshToken != "null" && refreshToken.length <= 8192 &&
                refreshToken.none { it.isISOControl() } &&
                expiresAfter(accessExpiry, 0L) && expiresAfter(refreshExpiry, 0L)
        ) {
            "Bee Core devolvió credenciales de sesión incompletas o caducadas."
        }
    }

    private fun persist(value: BeeDeviceSession) {
        store.save(value.toJson())
    }

    private fun expiresAfter(value: String, minimumMillis: Long): Boolean {
        val expiry = runCatching { java.time.Instant.parse(value).toEpochMilli() }.getOrDefault(0L)
        return expiry > System.currentTimeMillis() + minimumMillis
    }
}
