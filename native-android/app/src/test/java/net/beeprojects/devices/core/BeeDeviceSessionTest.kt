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
            status = "active",
            deviceName = "Bee Tablet",
            requestedAt = "2026-12-02T15:00:00Z"
        )
        assertEquals(original, BeeDeviceSession.fromJson(original.toJson()))
    }

    @Test fun extractsTokenOnlyFromBeePairingQr() {
        assertEquals("abc-123", extractBeePairingToken("bee-device://pair?token=abc-123"))
        assertEquals("a+b", extractBeePairingToken("bee-device://pair?token=a%2Bb"))
    }

    @Test fun preservesLiteralPlusAndRejectsAmbiguousOrDecoratedQr() {
        assertEquals("a+b", extractBeePairingToken("bee-device://pair?token=a+b"))
        assertThrows(IllegalArgumentException::class.java) {
            extractBeePairingToken("bee-device://pair?token=first&token=second")
        }
        assertThrows(IllegalArgumentException::class.java) {
            extractBeePairingToken("bee-device://pair?token=first&redirect=https%3A%2F%2Fevil.example")
        }
        assertThrows(IllegalArgumentException::class.java) {
            extractBeePairingToken("bee-device://pair?token=secret#fragment")
        }
        assertThrows(IllegalArgumentException::class.java) {
            extractBeePairingToken("bee-device://pair?token=%ZZ")
        }
        assertThrows(IllegalArgumentException::class.java) {
            extractBeePairingToken("bee-device://pair?token=secret%0Avalue")
        }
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
