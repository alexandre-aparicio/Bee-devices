package net.beeprojects.devices.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

class BeeCoreEndpointTest {
    @Test fun normalizesTrailingSlash() {
        assertEquals("https://beecore.beeprojects.net/api",
            BeeCoreEndpoint.normalizeAndValidate("https://beecore.beeprojects.net/api///"))
    }
    @Test fun rejectsHttpOutsideLoopback() {
        assertThrows(IllegalArgumentException::class.java) {
            BeeCoreEndpoint.normalizeAndValidate("http://beecore.beeprojects.net/api")
        }
    }
    @Test fun rejectsLoopbackHttpOutsideDebug() {
        listOf("http://localhost:8080/api", "http://127.0.0.1:8080/api", "http://[::1]:8080/api").forEach { value ->
            assertThrows(IllegalArgumentException::class.java) {
                BeeCoreEndpoint.normalizeAndValidate(value)
            }
        }
    }

    @Test fun allowsExplicitLoopbackDevelopment() {
        assertEquals("http://localhost:8080/api",
            BeeCoreEndpoint.normalizeAndValidate("http://localhost:8080/api/", allowLoopbackHttp = true))
        assertEquals("http://127.0.0.1:8080/api",
            BeeCoreEndpoint.normalizeAndValidate("http://127.0.0.1:8080/api/", allowLoopbackHttp = true))
    }
    @Test fun rejectsUserInfoQueryAndFragment() {
        listOf(
            "https://user:pass@beecore.beeprojects.net/api",
            "https://beecore.beeprojects.net/api?target=other",
            "https://beecore.beeprojects.net/api#fragment"
        ).forEach { value ->
            assertThrows(IllegalArgumentException::class.java) {
                BeeCoreEndpoint.normalizeAndValidate(value)
            }
        }
    }
    @Test fun allowsIpv6LoopbackAndRejectsTraversalInBasePath() {
        assertEquals("http://[::1]:8080/api",
            BeeCoreEndpoint.normalizeAndValidate("http://[::1]:8080/api", allowLoopbackHttp = true))
        listOf(
            "https://beecore.beeprojects.net/api/../other",
            "https://beecore.beeprojects.net/api/%2e%2e/other",
            "https://beecore.beeprojects.net/api%2f..%2fother",
            "https://beecore.beeprojects.net/api/%252e%252e/other"
        ).forEach { value ->
            assertThrows(IllegalArgumentException::class.java) {
                BeeCoreEndpoint.normalizeAndValidate(value)
            }
        }
    }

    @Test fun preventsServerChangeWhileSessionExists() {
        val endpoint = BeeCoreEndpoint("https://beecore.beeprojects.net/api")
        assertThrows(IllegalStateException::class.java) {
            endpoint.update("https://other.example/api", hasSession = true)
        }
        assertEquals("https://beecore.beeprojects.net/api", endpoint.value())
    }
}
