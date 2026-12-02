package net.beeprojects.devices.core

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.async
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.supervisorScope

private class MemorySessionStore : BeeDeviceSessionStorage {
    var raw: String? = null
    override fun save(serializedSession: String) { raw = serializedSession }
    override fun read(): String? = raw
    override fun clear() { raw = null }
}

private class QueueBeeTransport(
    private val responses: MutableList<JSONObject>,
    private val store: MemorySessionStore? = null
) : BeeCoreTransport {
    data class Call(
        val path: String,
        val method: String,
        val body: JSONObject?,
        val bearer: String?,
        val pairing: String?,
        val persistedSessionAtCall: String?
    )
    val calls = mutableListOf<Call>()

    override suspend fun request(
        path: String,
        method: String,
        body: JSONObject?,
        bearerToken: String?,
        pairingSecret: String?
    ): JSONObject {
        calls += Call(path, method, body, bearerToken, pairingSecret, store?.read())
        check(responses.isNotEmpty()) { "Unexpected Bee Core request: " + path }
        return responses.removeAt(0)
    }
}

private class UnauthorizedBeeTransport : BeeCoreTransport {
    override suspend fun request(
        path: String,
        method: String,
        body: JSONObject?,
        bearerToken: String?,
        pairingSecret: String?
    ): JSONObject = throw BeeCoreHttpException(401, "Device revoked")
}

private class BlockingBeeTransport : BeeCoreTransport {
    val requestStarted = CompletableDeferred<Unit>()
    val response = CompletableDeferred<JSONObject>()

    override suspend fun request(
        path: String,
        method: String,
        body: JSONObject?,
        bearerToken: String?,
        pairingSecret: String?
    ): JSONObject {
        requestStarted.complete(Unit)
        return response.await()
    }
}

class BeeDeviceSessionManagerTest {
    @Test fun restoreClearsMalformedLocalSessionSoPairingCanRecover() = runBlocking {
        val store = MemorySessionStore().apply { raw = "{not-valid-json" }
        val manager = BeeDeviceSessionManager(
            BeeCoreEndpoint("https://beecore.beeprojects.net/api"),
            UnauthorizedBeeTransport(),
            store
        )

        assertNull(manager.restore())
        assertNull(store.read())
        assertNull(manager.session)
    }

    @Test fun restoreClearsUnreadableEncryptedSession() = runBlocking {
        var cleared = false
        val brokenStore = object : BeeDeviceSessionStorage {
            override fun save(serializedSession: String) = Unit
            override fun read(): String? = throw javax.crypto.AEADBadTagException("invalid ciphertext")
            override fun clear() { cleared = true }
        }
        val manager = BeeDeviceSessionManager(
            BeeCoreEndpoint("https://beecore.beeprojects.net/api"),
            UnauthorizedBeeTransport(),
            brokenStore
        )

        assertNull(manager.restore())
        assertTrue(cleared)
        assertNull(manager.session)
    }

    @Test fun restoreRejectsStoredSessionWithUntrustedOrigin() = runBlocking {
        val store = MemorySessionStore().apply {
            save(BeeDeviceSession(
                deviceId = "device-untrusted-origin",
                baseUrl = "http://attacker.example/api",
                pairingSecret = "s".repeat(48),
                status = "pending"
            ).toJson())
        }
        val endpoint = BeeCoreEndpoint("https://beecore.beeprojects.net/api")
        val manager = BeeDeviceSessionManager(endpoint, UnauthorizedBeeTransport(), store)

        assertNull(manager.restore())
        assertNull(store.read())
        assertNull(manager.session)
        assertEquals("https://beecore.beeprojects.net/api", endpoint.value())
    }

    @Test fun restoreClearsRevokedPendingPairingCredential() = runBlocking {
        val store = MemorySessionStore()
        store.save(BeeDeviceSession(
            deviceId = "revoked-device",
            baseUrl = "https://beecore.beeprojects.net/api",
            pairingSecret = "r".repeat(48),
            status = "pending"
        ).toJson())
        val manager = BeeDeviceSessionManager(
            BeeCoreEndpoint("https://beecore.beeprojects.net/api"),
            UnauthorizedBeeTransport(),
            store
        )

        assertThrows(BeeCoreHttpException::class.java) {
            runBlocking { manager.restore() }
        }
        assertNull(manager.session)
        assertNull(store.read())
    }

    @Test fun pairingRejectsBlankOversizedAndControlCharacterDeviceNames() = runBlocking {
        val store = MemorySessionStore()
        val transport = QueueBeeTransport(mutableListOf(), store)
        val manager = BeeDeviceSessionManager(
            BeeCoreEndpoint("https://beecore.beeprojects.net/api"),
            transport,
            store
        )

        listOf("", " ".repeat(3), "x".repeat(81), "Bee\nDevice").forEach { invalidName ->
            assertThrows(IllegalArgumentException::class.java) {
                runBlocking { manager.pair("bee-device://pair?token=one-time", invalidName) }
            }
        }
        assertTrue(transport.calls.isEmpty())
        assertNull(store.read())
    }

    @Test fun pairingRejectsControlCharactersInServerCredential() = runBlocking {
        val store = MemorySessionStore()
        val transport = QueueBeeTransport(
            mutableListOf(
                JSONObject()
                    .put("deviceId", "device-credential-injection")
                    .put("pairingSecret", "p".repeat(48) + "\n")
                    .put("status", "pending")
            ),
            store
        )
        val manager = BeeDeviceSessionManager(
            BeeCoreEndpoint("https://beecore.beeprojects.net/api"),
            transport,
            store
        )

        assertThrows(IllegalArgumentException::class.java) {
            runBlocking { manager.pair("bee-device://pair?token=one-time", "Bee Android") }
        }
        assertNull(store.read())
        assertNull(manager.session)
    }

    @Test fun pairingDoesNotPersistRejectedServerState() = runBlocking {
        val store = MemorySessionStore()
        val transport = QueueBeeTransport(
            mutableListOf(
                JSONObject()
                    .put("deviceId", "device-rejected")
                    .put("pairingSecret", "p".repeat(48))
                    .put("status", "rejected")
            ),
            store
        )
        val manager = BeeDeviceSessionManager(
            BeeCoreEndpoint("https://beecore.beeprojects.net/api"),
            transport,
            store
        )

        assertThrows(IllegalArgumentException::class.java) {
            runBlocking { manager.pair("bee-device://pair?token=one-time", "Bee Android") }
        }
        assertNull(store.read())
        assertNull(manager.session)
    }

    @Test fun pairingAndApprovalExchangeUseStablePersistedRequestId() = runBlocking {
        val store = MemorySessionStore()
        val transport = QueueBeeTransport(
            mutableListOf(
                JSONObject()
                    .put("deviceId", "device-1")
                    .put("pairingSecret", "p".repeat(48))
                    .put("status", "pending"),
                JSONObject().put("status", "active"),
                JSONObject()
                    .put("accessToken", "access-1")
                    .put("accessTokenExpiresAt", "2099-01-01T00:00:00Z")
                    .put("refreshToken", "refresh-1")
                    .put("refreshTokenExpiresAt", "2099-02-01T00:00:00Z")
            ),
            store
        )
        val manager = BeeDeviceSessionManager(
            BeeCoreEndpoint("https://beecore.beeprojects.net/api"),
            transport,
            store
        )

        val pending = manager.pair("bee-device://pair?token=one-time", "Bee Android")
        assertEquals("pending", pending.status)
        assertNotNull(store.read())

        val active = manager.checkApproval()
        assertEquals("active", active.status)
        assertEquals("access-1", active.accessToken)

        val exchange = transport.calls.last()
        assertEquals("/connected-devices/device/session/exchange", exchange.path)
        assertEquals("p".repeat(48), exchange.bearer)
        val persistedBeforeExchange = BeeDeviceSession.fromJson(exchange.persistedSessionAtCall!!)
        assertFalse(persistedBeforeExchange.pendingExchangeRequestId.isBlank())
        assertEquals(
            persistedBeforeExchange.pendingExchangeRequestId,
            exchange.body?.getString("requestId")
        )
    }

    @Test fun immediatelyApprovedPairingStillExchangesRotatingCredentials() = runBlocking {
        val store = MemorySessionStore()
        val transport = QueueBeeTransport(
            mutableListOf(
                JSONObject()
                    .put("deviceId", "device-immediately-approved")
                    .put("pairingSecret", "p".repeat(48))
                    .put("status", "active"),
                JSONObject().put("status", "active"),
                JSONObject()
                    .put("accessToken", "access-immediate")
                    .put("accessTokenExpiresAt", "2099-01-01T00:00:00Z")
                    .put("refreshToken", "refresh-immediate")
                    .put("refreshTokenExpiresAt", "2099-02-01T00:00:00Z")
            ),
            store
        )
        val manager = BeeDeviceSessionManager(
            BeeCoreEndpoint("https://beecore.beeprojects.net/api"),
            transport,
            store
        )

        assertEquals("pending", manager.pair("bee-device://pair?token=one-time", "Bee Android").status)
        val active = manager.checkApproval()
        assertEquals("active", active.status)
        assertEquals("access-immediate", active.accessToken)
        assertEquals(
            listOf(
                "/connected-devices/pair",
                "/connected-devices/pairing-status",
                "/connected-devices/device/session/exchange"
            ),
            transport.calls.map { it.path }
        )
    }

    @Test fun exchangeRejectsIncompleteOrExpiredRotatingTokens() = runBlocking {
        val store = MemorySessionStore()
        val transport = QueueBeeTransport(
            mutableListOf(
                JSONObject()
                    .put("deviceId", "device-invalid-token")
                    .put("pairingSecret", "p".repeat(48))
                    .put("status", "pending"),
                JSONObject().put("status", "active"),
                JSONObject().put("accessToken", "access-without-expiry")
            ),
            store
        )
        val manager = BeeDeviceSessionManager(
            BeeCoreEndpoint("https://beecore.beeprojects.net/api"),
            transport,
            store
        )

        manager.pair("bee-device://pair?token=one-time", "Bee Android")
        assertThrows(IllegalArgumentException::class.java) {
            runBlocking { manager.checkApproval() }
        }
        val persisted = BeeDeviceSession.fromJson(store.read()!!)
        assertTrue(persisted.pendingExchangeRequestId.isNotBlank())
        assertTrue(persisted.accessToken.isBlank())
    }

    @Test fun clearingDuringPairingCannotPersistALateServerResponse() = runBlocking {
        val store = MemorySessionStore()
        val transport = BlockingBeeTransport()
        val manager = BeeDeviceSessionManager(
            BeeCoreEndpoint("https://beecore.beeprojects.net/api"),
            transport,
            store
        )

        supervisorScope {
            val pairingJob = async { manager.pair("bee-device://pair?token=one-time", "Bee Android") }
            transport.requestStarted.await()
            manager.clear()
            transport.response.complete(
                JSONObject()
                    .put("deviceId", "device-late-pair")
                    .put("pairingSecret", "p".repeat(48))
                    .put("status", "pending")
            )
            try {
                pairingJob.await()
                throw AssertionError("A pairing response arriving after clear must be discarded.")
            } catch (_: IllegalStateException) {
                // Expected: clear invalidated the generation while the network call was pending.
            }
        }
        assertNull(manager.session)
        assertNull(store.read())
    }

    @Test fun clearingDuringRefreshCannotResurrectTheSession() = runBlocking {
        val store = MemorySessionStore()
        store.save(BeeDeviceSession(
            deviceId = "device-clear-race",
            baseUrl = "https://beecore.beeprojects.net/api",
            pairingSecret = "p".repeat(48),
            accessToken = "expired-access",
            accessTokenExpiresAt = "2020-01-01T00:00:00Z",
            refreshToken = "refresh-old",
            refreshTokenExpiresAt = "2099-02-01T00:00:00Z",
            status = "active"
        ).toJson())
        val transport = BlockingBeeTransport()
        val manager = BeeDeviceSessionManager(
            BeeCoreEndpoint("https://beecore.beeprojects.net/api"),
            transport,
            store
        )

        supervisorScope {
            val restoreJob = async { manager.restore() }
            transport.requestStarted.await()
            manager.clear()
            transport.response.complete(
                JSONObject()
                    .put("accessToken", "access-new")
                    .put("accessTokenExpiresAt", "2099-01-01T00:00:00Z")
                    .put("refreshToken", "refresh-new")
                    .put("refreshTokenExpiresAt", "2099-03-01T00:00:00Z")
            )
            try {
                restoreJob.await()
                throw AssertionError("A cleared session must not be restored by an in-flight refresh.")
            } catch (_: IllegalStateException) {
                // Expected: the session generation changed while the refresh was in flight.
            }
        }
        assertNull(manager.session)
        assertNull(store.read())
    }

    @Test fun tokenExchangeRejectsNullSentinelCredentials() = runBlocking {
        val store = MemorySessionStore()
        val transport = QueueBeeTransport(
            mutableListOf(
                JSONObject()
                    .put("deviceId", "device-null-token")
                    .put("pairingSecret", "p".repeat(48))
                    .put("status", "pending"),
                JSONObject().put("status", "active"),
                JSONObject()
                    .put("accessToken", "null")
                    .put("accessTokenExpiresAt", "2099-01-01T00:00:00Z")
                    .put("refreshToken", "null")
                    .put("refreshTokenExpiresAt", "2099-02-01T00:00:00Z")
            ),
            store
        )
        val manager = BeeDeviceSessionManager(
            BeeCoreEndpoint("https://beecore.beeprojects.net/api"),
            transport,
            store
        )

        manager.pair("bee-device://pair?token=one-time", "Bee Android")
        assertThrows(IllegalArgumentException::class.java) {
            runBlocking { manager.checkApproval() }
        }
        assertTrue(BeeDeviceSession.fromJson(store.read()!!).accessToken.isBlank())
    }

    @Test fun expiredAccessTokenRefreshPersistsStableRequestIdBeforeNetworkCall() = runBlocking {
        val store = MemorySessionStore()
        val original = BeeDeviceSession(
            deviceId = "device-2",
            baseUrl = "https://beecore.beeprojects.net/api",
            pairingSecret = "p".repeat(48),
            accessToken = "expired-access",
            accessTokenExpiresAt = "2020-01-01T00:00:00Z",
            refreshToken = "refresh-old",
            refreshTokenExpiresAt = "2099-02-01T00:00:00Z",
            status = "active"
        )
        store.save(original.toJson())
        val transport = QueueBeeTransport(
            mutableListOf(
                JSONObject()
                    .put("accessToken", "access-new")
                    .put("accessTokenExpiresAt", "2099-01-01T00:00:00Z")
                    .put("refreshToken", "refresh-new")
                    .put("refreshTokenExpiresAt", "2099-03-01T00:00:00Z")
            ),
            store
        )
        val manager = BeeDeviceSessionManager(
            BeeCoreEndpoint("https://beecore.beeprojects.net/api"),
            transport,
            store
        )

        val restored = manager.restore()
        assertNotNull(restored)
        assertEquals("access-new", restored?.accessToken)
        assertEquals("/connected-devices/device/session/refresh", transport.calls.single().path)
        assertTrue(
            BeeDeviceSession.fromJson(transport.calls.single().persistedSessionAtCall!!)
                .pendingRefreshRequestId.isNotBlank()
        )
        assertEquals("refresh-old", transport.calls.single().body?.getString("refreshToken"))
        assertEquals("refresh-new", BeeDeviceSession.fromJson(store.read()!!).refreshToken)
    }
}
