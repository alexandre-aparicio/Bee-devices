package net.beeprojects.devices.core

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant

data class BeeConnectorPermission(
    val pluginId: String,
    val key: String,
    val module: String,
    val resource: String,
    val action: String,
    val label: String
)

data class BeeDeviceRuntimeState(
    val status: String = "unpaired",
    val deviceName: String = "",
    val ownerName: String = "",
    val ownerEmail: String = "",
    val grantedCapabilities: List<String> = emptyList(),
    val permissions: List<BeeConnectorPermission> = emptyList(),
    val templateId: String = "bee-horizon",
    val requestedAt: String = "",
    val checkingApproval: Boolean = false,
    val error: String = ""
)

/**
 * Coordinates the native client lifecycle. It is the only layer that combines
 * session credentials, API calls and presentation state; templates receive only
 * BeeDeviceRuntimeState snapshots.
 */
class BeeDeviceCoordinator(
    private val sessions: BeeDeviceSessionManager,
    private val api: BeeCoreTransport,
    private val scope: CoroutineScope,
    private val pollIntervalMillis: Long = 4_000L,
    private val approvalTimeoutMillis: Long = 15 * 60_000L
) {
    private val mutableState = MutableStateFlow(BeeDeviceRuntimeState())
    val state: StateFlow<BeeDeviceRuntimeState> = mutableState.asStateFlow()
    private var approvalJob: Job? = null
    private var heartbeatJob: Job? = null
    private val heartbeatMutex = Mutex()

    suspend fun restore(): BeeDeviceRuntimeState {
        return try {
            when (val restored = sessions.restore()) {
                null -> publish(BeeDeviceRuntimeState())
                else -> if (restored.status == "pending") {
                    publish(BeeDeviceRuntimeState(status = "pending", deviceName = restored.deviceName, requestedAt = restored.requestedAt))
                    startApprovalPolling()
                    mutableState.value
                } else {
                    loadDevice()
                }
            }
        } catch (error: Exception) {
            val saved = sessions.session
            if (saved == null) {
                publish(BeeDeviceRuntimeState(error = error.message ?: "No se pudo restaurar la sesión."))
            } else {
                publish(BeeDeviceRuntimeState(
                    status = saved.status,
                    deviceName = saved.deviceName,
                    requestedAt = saved.requestedAt,
                    error = error.message ?: "No se pudo restaurar la sesión."
                ))
            }
        }
    }

    suspend fun pair(qrPayload: String, deviceName: String): BeeDeviceRuntimeState {
        if (deviceName.isBlank()) {
            return publish(mutableState.value.copy(error = "Introduce un nombre para el dispositivo."))
        }
        if (sessions.session != null) {
            return publish(mutableState.value.copy(error = "Ya existe una sesión Bee vinculada o pendiente. Recupérala o desvincúlala antes de iniciar otra."))
        }
        return try {
            val created = sessions.pair(qrPayload, deviceName.trim())
            publish(BeeDeviceRuntimeState(status = "pending", deviceName = created.deviceName, requestedAt = created.requestedAt))
            mutableState.value
        } catch (error: Exception) {
            publish(mutableState.value.copy(error = error.message ?: "No se pudo vincular el dispositivo."))
        }
    }

    /** Executes one approval check; returns true only after profile and heartbeat succeed. */
    suspend fun pollApprovalOnce(): Boolean {
        publish(mutableState.value.copy(checkingApproval = true, error = ""))
        return try {
            val current = sessions.checkApproval()
            if (current.status == "pending") {
                publish(mutableState.value.copy(status = "pending", checkingApproval = false, error = ""))
                false
            } else {
                loadDevice()
                true
            }
        } catch (error: Exception) {
            if (sessions.session == null || error is BeeCoreHttpException &&
                (error.statusCode == 401 || error.statusCode == 404)) {
                sessions.clear()
                publish(BeeDeviceRuntimeState(error = "La vinculación ha caducado o ha sido revocada."))
            } else {
                publish(mutableState.value.copy(checkingApproval = false, error = error.message ?: "No se pudo comprobar la autorización."))
            }
            false
        }
    }

    fun startApprovalPolling() {
        if (approvalJob?.isActive == true || mutableState.value.status != "pending") return
        approvalJob = scope.launch {
            val requestedAtMillis = sessions.session?.requestedAt?.let {
                runCatching { Instant.parse(it).toEpochMilli() }.getOrNull()
            }
            val deadline = (requestedAtMillis ?: System.currentTimeMillis()) + approvalTimeoutMillis
            while (isActive && mutableState.value.status == "pending" &&
                System.currentTimeMillis() < deadline) {
                if (pollApprovalOnce()) return@launch
                if (mutableState.value.status != "pending") return@launch
                delay(pollIntervalMillis)
            }
            if (mutableState.value.status == "pending") {
                sessions.clear()
                publish(BeeDeviceRuntimeState(error = "La solicitud ha superado los 15 minutos. Genera un nuevo QR en Bee Core."))
            }
        }
    }

    fun stopApprovalPolling() {
        approvalJob?.cancel()
        approvalJob = null
    }

    suspend fun requestTimeTracking(
        path: String,
        method: String = "GET",
        body: JSONObject? = null,
        queryParameters: Map<String, String> = emptyMap()
    ): JSONObject {
        require(mutableState.value.status == "active") {
            "Este dispositivo no está emparejado y activo."
        }
        val requiredCapability = when {
            path == "/time-tracking-connected/device/status" -> {
                require(method == "GET") { "Método no permitido para consultar el estado de fichaje." }
                if (mutableState.value.grantedCapabilities.none {
                    it == "time-tracking-connected.clock-in" || it == "time-tracking-connected.clock-out"
                }) throw SecurityException("No tienes permiso para consultar el estado de fichaje.")
                null
            }
            path == "/time-tracking-connected/device/clock-in" -> {
                require(method == "POST") { "Método no permitido para registrar la entrada." }
                "time-tracking-connected.clock-in"
            }
            path == "/time-tracking-connected/device/clock-out" -> {
                require(method == "POST") { "Método no permitido para registrar la salida." }
                "time-tracking-connected.clock-out"
            }
            path == "/time-tracking-connected/device/sessions" -> {
                require(method == "GET") { "Método no permitido para consultar jornadas." }
                "time-tracking-connected.records.read"
            }
            path.matches(Regex("/time-tracking-connected/device/sessions/[A-Za-z0-9_-]{1,128}")) -> {
                require(method == "GET") { "Método no permitido para consultar el detalle." }
                "time-tracking-connected.records.read"
            }
            path == "/time-tracking-connected/device/corrections" -> {
                require(method == "GET" || method == "POST") { "Método no permitido para solicitudes de modificación." }
                "time-tracking-connected.records.read"
            }
            else -> throw IllegalArgumentException("La ruta no pertenece al conector de Control Horario.")
        }
        if (requiredCapability != null && !mutableState.value.grantedCapabilities.contains(requiredCapability)) {
            throw SecurityException("Bee Core no ha concedido el permiso necesario para esta acción.")
        }
        return try {
            val valid = sessions.ensureValidAccessToken()
            api.requestWithQuery(
                path = path,
                queryParameters = queryParameters,
                method = method,
                body = body,
                bearerToken = valid.accessToken
            )
        } catch (error: Exception) {
            if (sessions.session == null || error is BeeCoreHttpException &&
                (error.statusCode == 401 || error.statusCode == 404)) {
                sessions.clear()
                publish(BeeDeviceRuntimeState(error = "Bee Core ha revocado o desvinculado este dispositivo."))
            }
            throw error
        }
    }

    suspend fun refresh(): BeeDeviceRuntimeState {
        return try {
            loadDevice()
        } catch (error: Exception) {
            if (error is BeeCoreHttpException && (error.statusCode == 401 || error.statusCode == 404)) {
                sessions.clear()
                publish(BeeDeviceRuntimeState(error = "Bee Core ha revocado o desvinculado este dispositivo."))
            } else if (sessions.session == null) {
                publish(BeeDeviceRuntimeState(error = error.message ?: "No se pudo actualizar el dispositivo."))
            } else {
                publish(mutableState.value.copy(error = error.message ?: "No se pudo actualizar el dispositivo."))
            }
        }
    }

    suspend fun heartbeat(): Boolean = heartbeatMutex.withLock {
        val current = sessions.session ?: return@withLock false
        if (current.status != "active") return@withLock false
        try {
            val valid = sessions.ensureValidAccessToken()
            api.request(
                "/connected-devices/device/heartbeat",
                method = "POST",
                body = JSONObject(),
                bearerToken = valid.accessToken
            )
            true
        } catch (error: Exception) {
            if (sessions.session == null || error is BeeCoreHttpException && (error.statusCode == 401 || error.statusCode == 404)) {
                sessions.clear()
                publish(BeeDeviceRuntimeState(error = "Bee Core ha revocado o desvinculado este dispositivo."))
            } else {
                publish(mutableState.value.copy(error = error.message ?: "No se pudo enviar el heartbeat."))
            }
            false
        }
    }

    private fun startHeartbeatLoop() {
        if (heartbeatJob?.isActive == true) return
        heartbeatJob = scope.launch {
            while (isActive && mutableState.value.status == "active") {
                delay(60_000L)
                if (mutableState.value.status == "active") heartbeat() else return@launch
            }
        }
    }

    fun stopHeartbeatLoop() {
        heartbeatJob?.cancel()
        heartbeatJob = null
    }

    suspend fun clear() {
        stopApprovalPolling()
        stopHeartbeatLoop()
        sessions.clear()
        publish(BeeDeviceRuntimeState())
    }

    private suspend fun loadDevice(): BeeDeviceRuntimeState {
        val valid = sessions.ensureValidAccessToken()
        val response = api.request(
            "/connected-devices/device/me",
            bearerToken = valid.accessToken
        )
        val device = response.optJSONObject("device")
            ?: throw IllegalStateException("Bee Core no devolvió el perfil del dispositivo.")
        if (device.optString("status") != "active") {
            sessions.clear()
            throw IllegalStateException("Bee Core ya no considera activo este dispositivo.")
        }
        val capabilities = stringArray(device.optJSONArray("grantedCapabilities"))
        val permissions = parsePermissions(response.optJSONArray("availablePermissions"))
        val templateId = listOf(
            response.optJSONObject("appearance")?.optString("templateId"),
            device.optJSONObject("appearance")?.optString("templateId"),
            device.optString("templateId"),
            response.optString("templateId")
        ).firstOrNull { !it.isNullOrBlank() && it != "null" } ?: "bee-horizon"
        val owner = response.optJSONObject("owner")
        val next = BeeDeviceRuntimeState(
            status = "active",
            deviceName = device.optString("name"),
            ownerName = owner?.optString("name").orEmpty(),
            ownerEmail = owner?.optString("email").orEmpty(),
            grantedCapabilities = capabilities,
            permissions = permissions,
            templateId = templateId
        )
        publish(next)
        heartbeat()
        if (sessions.session != null && mutableState.value.status == "active") startHeartbeatLoop()
        return mutableState.value
    }

    private fun parsePermissions(array: JSONArray?): List<BeeConnectorPermission> {
        if (array == null) return emptyList()
        return (0 until array.length()).mapNotNull { index ->
            val item = array.optJSONObject(index) ?: return@mapNotNull null
            val key = item.optString("key")
            val label = item.optString("label")
            if (key.isBlank() || label.isBlank()) return@mapNotNull null
            BeeConnectorPermission(
                pluginId = item.optString("pluginId"),
                key = key,
                module = item.optString("module"),
                resource = item.optString("resource"),
                action = item.optString("action"),
                label = label
            )
        }
    }

    private fun stringArray(array: JSONArray?): List<String> {
        if (array == null) return emptyList()
        return (0 until array.length()).mapNotNull { index ->
            array.optString(index).takeIf { it.isNotBlank() && it != "null" }
        }
    }

    private fun publish(value: BeeDeviceRuntimeState): BeeDeviceRuntimeState {
        mutableState.value = value
        return value
    }
}
