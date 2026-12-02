package net.beeprojects.devices.core

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assert.assertThrows
import org.junit.Test

private class CoordinatorMemoryStore : BeeDeviceSessionStorage {
    var raw: String? = null
    override fun save(serializedSession: String) { raw = serializedSession }
    override fun read(): String? = raw
    override fun clear() { raw = null }
}

private class CoordinatorQueueTransport(
    private val responses: MutableList<JSONObject>
) : BeeCoreTransport {
    val paths = mutableListOf<String>()
    override suspend fun request(
        path: String,
        method: String,
        body: JSONObject?,
        bearerToken: String?,
        pairingSecret: String?
    ): JSONObject {
        paths += path
        check(responses.isNotEmpty()) { "Unexpected request: $path" }
        return responses.removeAt(0)
    }
}

class BeeDeviceCoordinatorTest {
    @Test fun pendingApprovalLoadsCapabilitiesTemplateAndHeartbeat() = runBlocking {
        val store = CoordinatorMemoryStore()
        val transport = CoordinatorQueueTransport(mutableListOf(
            JSONObject().put("deviceId", "device-1").put("pairingSecret", "p".repeat(48)).put("status", "pending"),
            JSONObject().put("status", "active"),
            JSONObject().put("accessToken", "access").put("accessTokenExpiresAt", "2099-01-01T00:00:00Z")
                .put("refreshToken", "refresh").put("refreshTokenExpiresAt", "2099-02-01T00:00:00Z"),
            JSONObject().put("device", JSONObject().put("id", "device-1").put("name", "Tablet")
                .put("status", "active").put("grantedCapabilities", org.json.JSONArray().put("time-tracking-connected.clock-in")))
                .put("templateId", "bee-compact")
                .put("availablePermissions", org.json.JSONArray().put(JSONObject()
                    .put("key", "time-tracking-connected.clock-in").put("label", "Entrar"))),
            JSONObject()
        ))
        val manager = BeeDeviceSessionManager(
            BeeCoreEndpoint("https://beecore.beeprojects.net/api"), transport, store
        )
        val scope = CoroutineScope(SupervisorJob() + Dispatchers.Unconfined)
        val coordinator = BeeDeviceCoordinator(manager, transport, scope)
        try {
            coordinator.pair("bee-device://pair?token=one-time", "Tablet")
            assertEquals("pending", coordinator.state.value.status)
            coordinator.stopApprovalPolling()
            assertTrue(coordinator.pollApprovalOnce())
            assertEquals("active", coordinator.state.value.status)
            assertEquals("Tablet", coordinator.state.value.deviceName)
            assertEquals(listOf("time-tracking-connected.clock-in"), coordinator.state.value.grantedCapabilities)
            assertEquals("bee-compact", coordinator.state.value.templateId)
            assertEquals("Entrar", coordinator.state.value.permissions.single().label)
            assertTrue(transport.paths.contains("/connected-devices/device/heartbeat"))
            assertThrows(SecurityException::class.java) {
                runBlocking {
                    coordinator.requestTimeTracking(
                        "/time-tracking-connected/device/clock-out",
                        method = "POST",
                        body = JSONObject().put("operationId", "not-authorized")
                    )
                }
            }
        } finally {
            coordinator.stopApprovalPolling()
            scope.cancel()
        }
        Unit
    }

    @Test fun timeTrackingRequestsAreRestrictedByRouteMethodAndCapability() = runBlocking {
        val store = CoordinatorMemoryStore()
        store.save(BeeDeviceSession(
            deviceId = "device-route-guard",
            baseUrl = "https://beecore.beeprojects.net/api",
            pairingSecret = "p".repeat(48),
            accessToken = "access",
            accessTokenExpiresAt = "2099-01-01T00:00:00Z",
            refreshToken = "refresh",
            refreshTokenExpiresAt = "2099-02-01T00:00:00Z",
            status = "active"
        ).toJson())
        val transport = CoordinatorQueueTransport(mutableListOf(
            JSONObject().put("device", JSONObject()
                .put("id", "device-route-guard")
                .put("name", "Tablet")
                .put("status", "active")
                .put("grantedCapabilities", org.json.JSONArray()
                    .put("time-tracking-connected.clock-in"))),
            JSONObject(),
            JSONObject()
        ))
        val manager = BeeDeviceSessionManager(
            BeeCoreEndpoint("https://beecore.beeprojects.net/api"), transport, store
        )
        val scope = CoroutineScope(SupervisorJob() + Dispatchers.Unconfined)
        val coordinator = BeeDeviceCoordinator(manager, transport, scope)
        try {
            assertEquals("active", coordinator.restore().status)
            assertThrows(SecurityException::class.java) {
                runBlocking {
                    coordinator.requestTimeTracking(
                        "/time-tracking-connected/device/clock-out",
                        method = "POST",
                        body = JSONObject().put("operationId", "unauthorized")
                    )
                }
            }
            assertThrows(IllegalArgumentException::class.java) {
                runBlocking {
                    coordinator.requestTimeTracking(
                        "/time-tracking-connected/device/clock-in",
                        method = "GET"
                    )
                }
            }
            assertThrows(IllegalArgumentException::class.java) {
                runBlocking { coordinator.requestTimeTracking("/connected-devices/device/me") }
            }
            coordinator.requestTimeTracking(
                "/time-tracking-connected/device/clock-in",
                method = "POST",
                body = JSONObject().put("operationId", "authorized")
            )
            assertEquals(
                listOf(
                    "/connected-devices/device/me",
                    "/connected-devices/device/heartbeat",
                    "/time-tracking-connected/device/clock-in"
                ),
                transport.paths
            )
        } finally {
            coordinator.stopHeartbeatLoop()
            scope.cancel()
        }
    }

    @Test fun pendingApprovalDoesNotExposeActiveState() = runBlocking {
        val store = CoordinatorMemoryStore()
        val transport = CoordinatorQueueTransport(mutableListOf(
            JSONObject().put("deviceId", "device-2").put("pairingSecret", "q".repeat(48)).put("status", "pending"),
            JSONObject().put("status", "pending")
        ))
        val manager = BeeDeviceSessionManager(
            BeeCoreEndpoint("https://beecore.beeprojects.net/api"), transport, store
        )
        val scope = CoroutineScope(SupervisorJob() + Dispatchers.Unconfined)
        val coordinator = BeeDeviceCoordinator(manager, transport, scope)
        try {
            coordinator.pair("bee-device://pair?token=another", "Phone")
            coordinator.stopApprovalPolling()
            assertFalse(coordinator.pollApprovalOnce())
            assertEquals("pending", coordinator.state.value.status)
            assertTrue(coordinator.state.value.grantedCapabilities.isEmpty())
        } finally {
            coordinator.stopApprovalPolling()
            scope.cancel()
        }
    }
}
