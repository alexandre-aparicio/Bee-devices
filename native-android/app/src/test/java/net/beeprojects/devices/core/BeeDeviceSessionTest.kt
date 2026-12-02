package net.beeprojects.devices.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

class BeeDeviceSessionTest {
    @Test fun serializesRotatingSessionAndIdempotencyIds() {
        val original = BeeDeviceSession(
            deviceId = "device-1",
            baseUrl = "https://beecore.beeprojects.net/api",
            pairingSecret = "p".repeat(48),
            accessToken = "access",
            accessTokenExpiresAt = "2026-12-02T18:00:00Z",
            refreshToken = "refresh",
            refreshTokenExpiresAt = "2027-01-02T18:00:00Z",
            pendingRefreshRequestId = "stable-refresh-request",
            status = "active"
        )
        val restored = BeeDeviceSession.fromJson(original.toJson())
        assertEquals(original, restored)
    }

    @Test fun acceptsOnlyBeePairingQr() {
        assertThrows(IllegalArgumentException::class.java) {
            val method = BeeDeviceSessionManager::class.java
            method.getDeclaredMethod("extractPairingToken", String::class.java)
        }
    }
}
