package net.beeprojects.devices.core

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.Cache
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import java.io.IOException
import java.util.concurrent.TimeUnit

/** Redirect-, cookie- and cache-free Bee Core transport. Call timeout includes body reads. */
interface BeeCoreTransport {
    suspend fun request(
        path: String,
        method: String = "GET",
        body: JSONObject? = null,
        bearerToken: String? = null,
        pairingSecret: String? = null
    ): JSONObject

    suspend fun requestWithQuery(
        path: String,
        queryParameters: Map<String, String>,
        method: String = "GET",
        body: JSONObject? = null,
        bearerToken: String? = null
    ): JSONObject = request(path, method, body, bearerToken)
}

class BeeCoreHttpClient(
    private val endpoint: BeeCoreEndpoint,
    private val client: OkHttpClient = secureClient()
) : BeeCoreTransport {
    override suspend fun request(
        path: String,
        method: String,
        body: JSONObject?,
        bearerToken: String?,
        pairingSecret: String?
    ): JSONObject = execute(path, emptyMap(), method, body, bearerToken, pairingSecret)

    override suspend fun requestWithQuery(
        path: String,
        queryParameters: Map<String, String>,
        method: String,
        body: JSONObject?,
        bearerToken: String?
    ): JSONObject = execute(path, queryParameters, method, body, bearerToken, null)

    private suspend fun execute(
        path: String,
        queryParameters: Map<String, String>,
        method: String,
        body: JSONObject?,
        bearerToken: String?,
        pairingSecret: String?
    ): JSONObject = withContext(Dispatchers.IO) {
        require(queryParameters.isEmpty() || method.uppercase() == "GET" && body == null) {
            "La consulta solo admite GET sin cuerpo."
        }
        require(bearerToken.isNullOrBlank() || pairingSecret.isNullOrBlank()) {
            "No se pueden enviar dos credenciales en una misma petición."
        }
        val builder = Request.Builder()
            .url(buildUrl(path, queryParameters))
            .header("Accept", "application/json")
            .header("Cache-Control", "no-store")
        if (!bearerToken.isNullOrBlank()) builder.header("Authorization", "Bearer " + bearerToken)
        if (!pairingSecret.isNullOrBlank()) builder.header("x-device-pairing-secret", pairingSecret)

        val requestBody = body?.toString()?.toRequestBody(JSON)
        when (method.uppercase()) {
            "GET" -> { require(body == null) { "GET no admite cuerpo." }; builder.get() }
            "POST", "PUT", "PATCH", "DELETE" ->
                builder.method(method.uppercase(), requestBody ?: EMPTY_BODY)
            else -> throw IllegalArgumentException("Método HTTP no permitido.")
        }

        client.newCall(builder.build()).execute().use { response ->
            val raw = response.body?.source()?.use { source ->
                // Bound memory use even when a compromised or misconfigured server streams
                // an unbounded response without a Content-Length header.
                if (source.request(MAX_RESPONSE_BYTES + 1L)) {
                    throw IOException("Bee Core devolvió una respuesta demasiado grande.")
                }
                source.readUtf8()
            }.orEmpty()
            val payload = if (raw.isBlank()) JSONObject() else try {
                JSONObject(raw)
            } catch (error: Exception) {
                if (response.isSuccessful) throw IOException("Bee Core devolvió una respuesta JSON no válida.", error)
                JSONObject()
            }
            if (!response.isSuccessful) {
                val message = payload.optJSONObject("error")?.optString("message").orEmpty()
                throw BeeCoreHttpException(
                    response.code,
                    message.ifBlank { "Bee Core respondió HTTP " + response.code + "." }
                )
            }
            payload
        }
    }

    private fun buildUrl(path: String, queryParameters: Map<String, String>): String {
        require(path.startsWith("/") && !path.startsWith("//")) {
            "La ruta API debe ser relativa a Bee Core."
        }
        require(!path.contains('?') && !path.contains('#') && '\\' !in path && '%' !in path) {
            "La ruta API contiene caracteres no permitidos."
        }
        val segments = path.removePrefix("/").split('/')
        require(segments.none { it == "." || it == ".." || it.isBlank() }) {
            "La ruta API contiene segmentos no permitidos."
        }
        require(
            queryParameters.isEmpty() ||
                path == "/time-tracking-connected/device/sessions" &&
                queryParameters.keys == setOf("limit") &&
                queryParameters["limit"]?.toIntOrNull()?.let { it in 1..100 } == true
        ) {
            "Los parámetros de consulta no están permitidos para esta ruta."
        }
        val root = (endpoint.value().trimEnd('/') + "/").toHttpUrl()
        val builder = root.newBuilder().addPathSegments(path.removePrefix("/"))
        queryParameters.forEach { (key, value) ->
            require(key == "limit" && value.toIntOrNull()?.let { it in 1..100 } == true) {
                "Parámetro de consulta no válido."
            }
            builder.addQueryParameter(key, value)
        }
        return builder.build().toString()
    }

    companion object {
        private const val MAX_RESPONSE_BYTES = 2 * 1024 * 1024
        private val JSON = "application/json; charset=utf-8".toMediaType()
        private val EMPTY_BODY = ByteArray(0).toRequestBody(JSON)

        fun secureClient(): OkHttpClient = OkHttpClient.Builder()
            .followRedirects(false)
            .followSslRedirects(false)
            .retryOnConnectionFailure(false)
            .cache(null as Cache?)
            .connectTimeout(10, TimeUnit.SECONDS)
            .readTimeout(15, TimeUnit.SECONDS)
            .writeTimeout(15, TimeUnit.SECONDS)
            .callTimeout(15, TimeUnit.SECONDS)
            .build()
    }
}

class BeeCoreHttpException(val statusCode: Int, override val message: String) : IOException(message)
