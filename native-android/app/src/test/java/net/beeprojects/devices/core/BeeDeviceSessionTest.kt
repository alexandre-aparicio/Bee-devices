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
        assertEquals(original, BeeDeviceSession.fromJson(original.toJson()))
    }

    @Test fun extractsTokenOnlyFromBeePairingQr() {
        assertEquals("abc-123", extractBeePairingToken("bee-device://pair?token=abc-123"))
        assertEquals("a+b", extractBeePairingToken("bee-device://pair?token=a%2Bb"))
    }

    @Test fun rejectsForeignQrAndMissingToken() {
        assertThrows(IllegalArgumentException::class.java) {
            extractBeePairingToken("https://evil.example/?token=secret")
        }
        assertThrows(IllegalArgumentException::class.java) {
            extractBeePairingToken("bee-device://pair")
        }
    }
}
