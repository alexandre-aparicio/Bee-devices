package net.beeprojects.devices.core

import kotlinx.coroutines.runBlocking
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

class BeeCoreHttpClientTest {
    @Test fun sendsPairingSecretToConfiguredOrigin() = runBlocking {
        val server = MockWebServer()
        server.enqueue(MockResponse().setBody("{\"status\":\"pending\"}"))
        server.start()
        try {
            val endpoint = BeeCoreEndpoint(server.url("/api").toString().trimEnd('/'))
            val result = BeeCoreHttpClient(endpoint).request(
                "/connected-devices/pairing-status", pairingSecret = "secret-value")
            val request = server.takeRequest()
            assertEquals("pending", result.getString("status"))
            assertEquals("secret-value", request.getHeader("x-device-pairing-secret"))
            assertEquals("/api/connected-devices/pairing-status", request.path)
        } finally { server.shutdown() }
    }

    @Test fun doesNotFollowRedirects() = runBlocking {
        val server = MockWebServer()
        server.enqueue(MockResponse().setResponseCode(302).addHeader("Location", "/redirect-target"))
        server.start()
        try {
            val client = BeeCoreHttpClient(BeeCoreEndpoint(server.url("/api").toString().trimEnd('/')))
            assertThrows(java.io.IOException::class.java) {
                runBlocking { client.request("/private", pairingSecret = "must-not-leak") }
            }
            assertEquals(1, server.requestCount)
        } finally { server.shutdown() }
    }

    @Test fun rejectsAbsoluteAndTraversalPaths() {
        val client = BeeCoreHttpClient(BeeCoreEndpoint("https://beecore.beeprojects.net/api"))
        assertThrows(IllegalArgumentException::class.java) {
            runBlocking { client.request("https://evil.example/steal") }
        }
        assertThrows(IllegalArgumentException::class.java) {
            runBlocking { client.request("/../steal") }
        }
        assertThrows(IllegalArgumentException::class.java) {
            runBlocking { client.request("/%2e%2e/steal") }
        }
    }
}
