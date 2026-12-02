package net.beeprojects.devices.core

import kotlinx.coroutines.runBlocking
import java.net.InetAddress
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

private fun MockWebServer.loopbackBaseUrl(path: String): String =
    "http://127.0.0.1:$port${path.trimEnd('/')}"

class BeeCoreHttpClientTest {
    @Test fun sendsPairingSecretToConfiguredOrigin() = runBlocking {
        val server = MockWebServer()
        server.enqueue(MockResponse().setBody("{\"status\":\"pending\"}"))
        server.start(InetAddress.getByName("127.0.0.1"), 0)
        try {
            val endpoint = BeeCoreEndpoint(server.loopbackBaseUrl("/api"), allowLoopbackHttp = true)
            val result = BeeCoreHttpClient(endpoint).request(
                "/connected-devices/pairing-status", pairingSecret = "secret-value")
            val request = server.takeRequest()
            assertEquals("pending", result.getString("status"))
            assertEquals("secret-value", request.getHeader("x-device-pairing-secret"))
            assertEquals("/api/connected-devices/pairing-status", request.path)
        } finally { server.shutdown() }
    }

    @Test fun rejectsOversizedSuccessfulResponseBeforeParsing() = runBlocking {
        val server = MockWebServer()
        server.enqueue(
            MockResponse().setResponseCode(200).setBody("x".repeat(2 * 1024 * 1024 + 1))
        )
        server.start(InetAddress.getByName("127.0.0.1"), 0)
        try {
            val client = BeeCoreHttpClient(
                BeeCoreEndpoint(server.loopbackBaseUrl("/api"), allowLoopbackHttp = true)
            )
            assertThrows(java.io.IOException::class.java) {
                runBlocking { client.request("/connected-devices/device/me") }
            }
        } finally { server.shutdown() }
        Unit
    }

    @Test fun rejectsMalformedJsonOnSuccessfulResponse() = runBlocking {
        val server = MockWebServer()
        server.enqueue(MockResponse().setResponseCode(200).setBody("not-json"))
        server.start(InetAddress.getByName("127.0.0.1"), 0)
        try {
            val client = BeeCoreHttpClient(
                BeeCoreEndpoint(server.loopbackBaseUrl("/api"), allowLoopbackHttp = true)
            )
            assertThrows(java.io.IOException::class.java) {
                runBlocking { client.request("/connected-devices/device/me") }
            }
        } finally { server.shutdown() }
        Unit
    }

    @Test fun doesNotFollowRedirects() = runBlocking {
        val server = MockWebServer()
        server.enqueue(MockResponse().setResponseCode(302).addHeader("Location", "/redirect-target"))
        server.start(InetAddress.getByName("127.0.0.1"), 0)
        try {
            val client = BeeCoreHttpClient(BeeCoreEndpoint(server.loopbackBaseUrl("/api"), allowLoopbackHttp = true))
            assertThrows(java.io.IOException::class.java) {
                runBlocking { client.request("/private", pairingSecret = "must-not-leak") }
            }
            assertEquals(1, server.requestCount)
        } finally { server.shutdown() }
    }

    @Test fun sendsOnlyTheBoundedSessionsLimitQuery() = runBlocking {
        val server = MockWebServer()
        server.enqueue(MockResponse().setBody("{\"sessions\":[]}"))
        server.start(InetAddress.getByName("127.0.0.1"), 0)
        try {
            val client = BeeCoreHttpClient(BeeCoreEndpoint(server.loopbackBaseUrl("/api"), allowLoopbackHttp = true))
            client.requestWithQuery(
                "/time-tracking-connected/device/sessions",
                mapOf("limit" to "50"),
                bearerToken = "access-token"
            )
            val request = server.takeRequest()
            assertEquals("/api/time-tracking-connected/device/sessions?limit=50", request.path)
            assertEquals("Bearer access-token", request.getHeader("Authorization"))
        } finally { server.shutdown() }
    }

    @Test fun rejectsUnexpectedQueryParameters() {
        val client = BeeCoreHttpClient(BeeCoreEndpoint("https://beecore.beeprojects.net/api"))
        assertThrows(IllegalArgumentException::class.java) {
            runBlocking {
                client.requestWithQuery(
                    "/time-tracking-connected/device/sessions",
                    mapOf("redirect" to "https://evil.example")
                )
            }
        }
        assertThrows(IllegalArgumentException::class.java) {
            runBlocking {
                client.requestWithQuery(
                    "/time-tracking-connected/device/sessions",
                    mapOf("limit" to "1000")
                )
            }
        }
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
        assertThrows(IllegalArgumentException::class.java) {
            runBlocking { client.request("/%252e%252e/steal") }
        }
    }

    @Test fun rejectsQueryParametersForNonGetRequests() {
        val client = BeeCoreHttpClient(BeeCoreEndpoint("https://beecore.beeprojects.net/api"))
        assertThrows(IllegalArgumentException::class.java) {
            runBlocking {
                client.requestWithQuery(
                    "/time-tracking-connected/device/sessions",
                    mapOf("limit" to "50"),
                    method = "POST"
                )
            }
        }
        assertThrows(IllegalArgumentException::class.java) {
            runBlocking {
                client.requestWithQuery(
                    "/time-tracking-connected/device/sessions",
                    mapOf("limit" to "50"),
                    body = org.json.JSONObject().put("unexpected", true)
                )
            }
        }
    }

    @Test fun rejectsQueryParametersOnOtherEndpoints() {
        val client = BeeCoreHttpClient(BeeCoreEndpoint("https://beecore.beeprojects.net/api"))
        assertThrows(IllegalArgumentException::class.java) {
            runBlocking {
                client.requestWithQuery(
                    "/connected-devices/device/me",
                    mapOf("limit" to "10")
                )
            }
        }
    }

}
