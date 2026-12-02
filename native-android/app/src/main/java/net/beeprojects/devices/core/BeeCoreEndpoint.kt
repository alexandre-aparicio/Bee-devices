package net.beeprojects.devices.core

import java.net.URI

/** Validates and pins the full Bee Core base URL while a device session exists. */
class BeeCoreEndpoint(initialUrl: String, private val allowLoopbackHttp: Boolean = false) {
    @Volatile private var current: String = normalizeAndValidate(initialUrl, allowLoopbackHttp)

    @Synchronized fun value(): String = current

    @Synchronized
    fun update(value: String, hasSession: Boolean) {
        val normalized = normalizeAndValidate(value, allowLoopbackHttp)
        if (hasSession && normalized != current) {
            throw IllegalStateException(
                "No se puede cambiar Bee Core mientras el dispositivo está vinculado. Desvincula primero el dispositivo."
            )
        }
        current = normalized
    }

    companion object {
        fun normalizeAndValidate(value: String, allowLoopbackHttp: Boolean = false): String {
            val parsed = try { URI(value.trim()) } catch (_: Exception) {
                throw IllegalArgumentException("La dirección de Bee Core no es válida.")
            }
            val scheme = parsed.scheme?.lowercase()
            val host = parsed.host?.lowercase()
            if (host.isNullOrBlank() || parsed.userInfo != null ||
                parsed.rawQuery != null || parsed.rawFragment != null) {
                throw IllegalArgumentException("La URL no puede incluir credenciales, parámetros ni fragmentos.")
            }
            val loopbackHost = host.removePrefix("[").removeSuffix("]")
            val loopback = loopbackHost == "localhost" || loopbackHost == "127.0.0.1" || loopbackHost == "::1"
            if (scheme != "https" && !(allowLoopbackHttp && scheme == "http" && loopback)) {
                throw IllegalArgumentException("Bee Core debe utilizar HTTPS.")
            }
            if (parsed.port !in -1..65535) {
                throw IllegalArgumentException("El puerto de Bee Core no es válido.")
            }
            val rawPath = parsed.rawPath ?: ""
            require(
                '\\' !in rawPath && !rawPath.trimEnd('/').contains("//") &&
                    !Regex("%2e|%2f|%5c", RegexOption.IGNORE_CASE).containsMatchIn(rawPath) &&
                    rawPath.trim('/').split('/').none { it == "." || it == ".." }
            ) {
                "La ruta base de Bee Core contiene segmentos no permitidos."
            }
            val path = rawPath.trimEnd('/')
            val port = if (parsed.port == -1) "" else ":" + parsed.port
            return scheme + "://" + host + port + path
        }
    }
}
