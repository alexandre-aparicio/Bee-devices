package net.beeprojects.devices.core

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlinx.coroutines.runBlocking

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

class BeeDeviceSessionManagerTest {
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
        assertEquals("Bearer " + "p".repeat(48), "Bearer " + exchange.bearer)
        val persistedBeforeExchange = BeeDeviceSession.fromJson(exchange.persistedSessionAtCall!!)
        assertFalse(persistedBeforeExchange.pendingExchangeRequestId.isBlank())
        assertEquals(
            persistedBeforeExchange.pendingExchangeRequestId,
            exchange.body?.getString("requestId")
        )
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
