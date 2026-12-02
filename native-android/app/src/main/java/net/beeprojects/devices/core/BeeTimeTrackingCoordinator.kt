package net.beeprojects.devices.core

import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.UUID
import java.util.Locale

data class BeeTimeTrackingEvent(val type: String, val occurredAt: String, val source: String = "")

internal fun resolveTimeTrackingOperationId(
    direction: String,
    pendingDirection: String,
    pendingId: String,
    newId: String
): String = if (pendingDirection == direction && pendingId.isNotBlank()) pendingId else newId

data class BeeTimeTrackingSession(
    val id: String,
    val status: String,
    val startedAt: String,
    val endedAt: String?,
    val events: List<BeeTimeTrackingEvent>
) {
    val isActive: Boolean
        get() = endedAt == null && status.lowercase() in setOf("working", "on_break")
}

data class BeeTimeTrackingCorrection(
    val id: String,
    val sessionId: String,
    val eventType: String,
    val originalAt: String,
    val requestedAt: String,
    val reason: String,
    val status: String,
    val createdAt: String,
    val reviewedAt: String = "",
    val reviewNote: String = ""
)

data class BeeTimeTrackingState(
    val session: BeeTimeTrackingSession? = null,
    val sessions: List<BeeTimeTrackingSession> = emptyList(),
    val corrections: List<BeeTimeTrackingCorrection> = emptyList(),
    val selectedSession: BeeTimeTrackingSession? = null,
    val correctionEvent: String = "",
    val requestedAt: String = "",
    val correctionReason: String = "",
    val loading: Boolean = false,
    val historyLoading: Boolean = false,
    val busy: Boolean = false,
    val error: String = "",
    val message: String = "",
    val pendingOperationId: String = "",
    val pendingOperationDirection: String = ""
)

/** Time Tracking state/actions; all requests pass through the capability-gated device coordinator. */
class BeeTimeTrackingCoordinator(private val device: BeeDeviceCoordinator) {
    private val mutableState = MutableStateFlow(BeeTimeTrackingState())
    val state: StateFlow<BeeTimeTrackingState> = mutableState.asStateFlow()

    fun reset() { publish(BeeTimeTrackingState()) }

    suspend fun loadStatus() {
        if (!canClock()) return
        publish(mutableState.value.copy(loading = true, error = "", message = ""))
        try {
            val response = device.requestTimeTracking("/time-tracking-connected/device/status")
            publish(mutableState.value.copy(
                session = response.optJSONObject("session")?.let(::parseSession),
                loading = false,
                error = ""
            ))
        } catch (error: Exception) {
            publish(mutableState.value.copy(loading = false, error = messageOf(error)))
        }
    }

    suspend fun clock(direction: String) {
        if (mutableState.value.busy || direction !in setOf("in", "out")) return
        val capability = if (direction == "in") "time-tracking-connected.clock-in" else "time-tracking-connected.clock-out"
        if (!device.state.value.grantedCapabilities.contains(capability)) {
            publish(mutableState.value.copy(error = "Bee Core no ha concedido el permiso necesario para esta acción."))
            return
        }
        val current = mutableState.value
        // Reuse an id only when retrying the same action after an uncertain network result.
        // Clock-in and clock-out are different operations and must never share an id.
        val operationId = resolveTimeTrackingOperationId(
            direction = direction,
            pendingDirection = current.pendingOperationDirection,
            pendingId = current.pendingOperationId,
            newId = UUID.randomUUID().toString()
        )
        publish(current.copy(
            busy = true,
            error = "",
            message = "",
            pendingOperationId = operationId,
            pendingOperationDirection = direction
        ))
        try {
            val route = if (direction == "in") "clock-in" else "clock-out"
            device.requestTimeTracking(
                "/time-tracking-connected/device/$route",
                method = "POST",
                body = JSONObject().put("operationId", operationId)
            )
            publish(mutableState.value.copy(pendingOperationId = "", pendingOperationDirection = ""))
            loadStatus()
            if (direction == "out" && canRead()) loadHistory()
        } catch (error: Exception) {
            val message = messageOf(error)
            loadStatus()
            publish(mutableState.value.copy(
                error = message,
                pendingOperationId = operationId,
                pendingOperationDirection = direction
            ))
        } finally {
            publish(mutableState.value.copy(busy = false))
        }
    }

    suspend fun loadHistory() {
        if (!canRead()) return
        publish(mutableState.value.copy(historyLoading = true, error = "", message = ""))
        try {
            val (history, corrections) = coroutineScope {
                val historyRequest = async {
                    device.requestTimeTracking(
                        "/time-tracking-connected/device/sessions",
                        queryParameters = mapOf("limit" to "50")
                    )
                }
                val correctionsRequest = async {
                    device.requestTimeTracking("/time-tracking-connected/device/corrections")
                }
                historyRequest.await() to correctionsRequest.await()
            }
            publish(mutableState.value.copy(
                sessions = parseSessions(history.optJSONArray("sessions")),
                corrections = parseCorrections(corrections.optJSONArray("corrections")),
                historyLoading = false,
                error = ""
            ))
        } catch (error: Exception) {
            publish(mutableState.value.copy(historyLoading = false, error = messageOf(error)))
        }
    }

    suspend fun refresh(view: String) {
        if (view == "history") loadHistory() else loadStatus()
    }

    suspend fun openDetails(session: BeeTimeTrackingSession) {
        if (!canRead()) return
        if (!session.id.matches(Regex("[A-Za-z0-9_-]{1,128}"))) {
            publish(mutableState.value.copy(error = "El identificador de jornada no es válido."))
            return
        }
        try {
            val result = device.requestTimeTracking(
                "/time-tracking-connected/device/sessions/${session.id}"
            )
            val detailed = result.optJSONObject("session")?.let(::parseSession)
            if (detailed == null) {
                publish(mutableState.value.copy(error = "Bee Core no devolvió el detalle de la jornada."))
            } else {
                publish(mutableState.value.copy(selectedSession = detailed, error = ""))
            }
        } catch (error: Exception) {
            publish(mutableState.value.copy(error = messageOf(error)))
        }
    }

    fun closeDetails() {
        publish(mutableState.value.copy(selectedSession = null))
    }

    fun startCorrection(eventType: String) {
        val session = mutableState.value.selectedSession ?: return
        if (eventType !in setOf("clock_in", "clock_out") || !canRead()) return
        val event = session.events.firstOrNull { it.type == eventType }
        val local = event?.occurredAt?.let(::toLocalInput) ?: toLocalInput(Instant.now().toString())
        publish(mutableState.value.copy(
            correctionEvent = eventType,
            requestedAt = local,
            correctionReason = "",
            error = ""
        ))
    }

    fun updateCorrectionForm(requestedAt: String, reason: String) {
        publish(mutableState.value.copy(requestedAt = requestedAt, correctionReason = reason.take(1000)))
    }

    fun closeCorrection() {
        publish(mutableState.value.copy(correctionEvent = "", requestedAt = "", correctionReason = ""))
    }

    suspend fun submitCorrection() {
        val current = mutableState.value
        val selected = current.selectedSession ?: return
        if (current.correctionEvent !in setOf("clock_in", "clock_out") ||
            current.requestedAt.isBlank() || current.correctionReason.trim().length < 5 ||
            current.busy || !canRead()) return
        publish(current.copy(busy = true, error = "", message = ""))
        try {
            val requestedInstant = LocalDateTime.parse(current.requestedAt)
                .atZone(ZoneId.systemDefault()).toInstant().toString()
            device.requestTimeTracking(
                "/time-tracking-connected/device/corrections",
                method = "POST",
                body = JSONObject()
                    .put("sessionId", selected.id)
                    .put("eventType", current.correctionEvent)
                    .put("requestedAt", requestedInstant)
                    .put("reason", current.correctionReason.trim())
            )
            publish(mutableState.value.copy(
                selectedSession = null,
                correctionEvent = "",
                requestedAt = "",
                correctionReason = "",
                message = "Solicitud enviada. Podrás consultar su estado en Jornadas."
            ))
            loadHistory()
            publish(mutableState.value.copy(message = "Solicitud enviada. Podrás consultar su estado en Jornadas."))
        } catch (error: Exception) {
            publish(mutableState.value.copy(error = messageOf(error)))
        } finally {
            publish(mutableState.value.copy(busy = false))
        }
    }

    fun workedTime(session: BeeTimeTrackingSession?, nowMillis: Long = System.currentTimeMillis()): String {
        if (session == null) return "00 h 00 min"
        val start = runCatching { Instant.parse(session.startedAt).toEpochMilli() }.getOrNull() ?: return "00 h 00 min"
        val end = if (session.endedAt != null) {
            runCatching { Instant.parse(session.endedAt).toEpochMilli() }.getOrNull()
                ?: return "00 h 00 min"
        } else if (session.isActive) {
            nowMillis
        } else {
            session.events.asSequence()
                .filter { it.type == "clock_out" }
                .mapNotNull { runCatching { Instant.parse(it.occurredAt).toEpochMilli() }.getOrNull() }
                .maxOrNull() ?: return "00 h 00 min"
        }
        if (end < start) return "00 h 00 min"
        var paused = 0L
        var pauseStart: Long? = null
        session.events.mapNotNull { event ->
            runCatching { event.type to Instant.parse(event.occurredAt).toEpochMilli() }.getOrNull()
        }.filter { (_, at) -> at in start..end }
            .sortedBy { it.second }
            .forEach { (type, at) ->
                when (type) {
                    // Ignore duplicate/nested starts rather than losing the original pause boundary.
                    "break_start" -> if (pauseStart == null) pauseStart = at
                    "break_end" -> pauseStart?.let { started ->
                        paused += (at - started).coerceAtLeast(0L)
                        pauseStart = null
                    }
                }
            }
        pauseStart?.let { paused += (end - it).coerceAtLeast(0L) }
        val minutes = ((end - start - paused).coerceAtLeast(0L)) / 60_000L
        return minutes.toHoursMinutes()
    }

    fun durationLabel(session: BeeTimeTrackingSession): String = workedTime(
        session,
        session.endedAt?.let { runCatching { Instant.parse(it).toEpochMilli() }.getOrNull() } ?: System.currentTimeMillis()
    )

    fun eventLabel(type: String): String = when (type) {
        "clock_in" -> "Entrada"
        "clock_out" -> "Salida"
        "break_start" -> "Inicio de pausa"
        "break_end" -> "Fin de pausa"
        else -> type
    }

    fun correctionStatus(status: String): String = when (status) {
        "pending" -> "Pendiente"
        "approved" -> "Aprobada"
        "rejected" -> "Rechazada"
        else -> status
    }

    private fun canClock(): Boolean = device.state.value.grantedCapabilities.any {
        it == "time-tracking-connected.clock-in" || it == "time-tracking-connected.clock-out"
    }

    private fun canRead(): Boolean =
        device.state.value.grantedCapabilities.contains("time-tracking-connected.records.read")

    private fun parseSession(json: JSONObject): BeeTimeTrackingSession? {
        val id = json.optString("id")
        val startedAt = json.optString("startedAt")
        if (id.isBlank() || startedAt.isBlank() || startedAt == "null") return null
        val endedAt = json.optString("endedAt").takeUnless { it.isBlank() || it == "null" }
        return BeeTimeTrackingSession(
            id = id,
            status = json.optString("status", "closed"),
            startedAt = startedAt,
            endedAt = endedAt,
            events = parseEvents(json.optJSONArray("events"))
        )
    }

    private fun parseSessions(array: JSONArray?): List<BeeTimeTrackingSession> {
        if (array == null) return emptyList()
        return (0 until array.length()).mapNotNull { array.optJSONObject(it)?.let(::parseSession) }
    }

    private fun parseEvents(array: JSONArray?): List<BeeTimeTrackingEvent> {
        if (array == null) return emptyList()
        return (0 until array.length()).mapNotNull { index ->
            val event = array.optJSONObject(index) ?: return@mapNotNull null
            val type = event.optString("type")
            val occurredAt = event.optString("occurredAt")
            if (type.isBlank() || occurredAt.isBlank() || occurredAt == "null") null
            else BeeTimeTrackingEvent(type, occurredAt, event.optString("source"))
        }
    }

    private fun parseCorrections(array: JSONArray?): List<BeeTimeTrackingCorrection> {
        if (array == null) return emptyList()
        return (0 until array.length()).mapNotNull { index ->
            val item = array.optJSONObject(index) ?: return@mapNotNull null
            val id = item.optString("id")
            val sessionId = item.optString("sessionId")
            if (id.isBlank() || sessionId.isBlank()) return@mapNotNull null
            BeeTimeTrackingCorrection(
                id = id,
                sessionId = sessionId,
                eventType = item.optString("eventType"),
                originalAt = item.optString("originalAt"),
                requestedAt = item.optString("requestedAt"),
                reason = item.optString("reason"),
                status = item.optString("status"),
                createdAt = item.optString("createdAt"),
                reviewedAt = item.optString("reviewedAt"),
                reviewNote = item.optString("reviewNote")
            )
        }
    }

    private fun toLocalInput(value: String): String {
        val instant = runCatching { Instant.parse(value) }.getOrElse { Instant.now() }
        return DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm")
            .withZone(ZoneId.systemDefault()).format(instant)
    }

    private fun messageOf(error: Exception): String =
        error.message ?: "No se pudo completar la operación con Bee Core."

    private fun publish(value: BeeTimeTrackingState) {
        mutableState.value = value
    }

    private fun Long.toHoursMinutes(): String =
        String.format(Locale.ROOT, "%02d h %02d min", this / 60L, this % 60L)
}
