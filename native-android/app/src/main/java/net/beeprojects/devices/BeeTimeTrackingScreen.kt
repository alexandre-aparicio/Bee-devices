package net.beeprojects.devices

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.ArrowBack
import androidx.compose.material.icons.outlined.PlayArrow
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Stop
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.*
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import net.beeprojects.devices.core.BeeTimeTrackingCoordinator
import net.beeprojects.devices.core.BeeTimeTrackingCorrection
import net.beeprojects.devices.core.BeeTimeTrackingSession
import net.beeprojects.devices.core.BeeTimeTrackingState
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

private val TrackingInk = Color(0xFF242944)
private val TrackingMuted = Color(0xFF858BA1)
private val TrackingPurple = Color(0xFF625BF6)

@Composable
fun BeeTimeTrackingScreen(
    view: String,
    capabilities: List<String>,
    state: BeeTimeTrackingState,
    coordinator: BeeTimeTrackingCoordinator,
    onHome: () -> Unit,
    onRefresh: () -> Unit
) {
    val coroutineScope = rememberCoroutineScope()
    var nowMillis by remember { mutableLongStateOf(System.currentTimeMillis()) }
    LaunchedEffect(state.session?.id, state.session?.status, state.session?.endedAt) {
        while (state.session != null && state.session.endedAt == null) {
            nowMillis = System.currentTimeMillis()
            delay(1_000L)
        }
    }
    Column(
        Modifier.fillMaxSize().background(Color(0xFFF1F2F4)).padding(18.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween) {
            TextButton(onClick = onHome) {
                Icon(Icons.Outlined.ArrowBack, null, tint = TrackingPurple)
                Text(" Inicio", color = TrackingPurple)
            }
            Text(if (view == "history") "HISTORIAL" else "CONTROL HORARIO",
                color = Color(0xFFAAA9B9), fontSize = 10.sp, letterSpacing = 1.3.sp, fontWeight = FontWeight.Bold)
            TextButton(onClick = onRefresh) {
                Icon(Icons.Outlined.Refresh, "Actualizar", tint = TrackingPurple)
            }
        }
        if (view == "history") {
            BeeTimeTrackingHistory(state, coordinator) { session -> coroutineScope.launch { coordinator.openDetails(session) } }
        } else {
            BeeTimeTrackingClock(state, capabilities, coordinator, nowMillis) { direction -> coroutineScope.launch { coordinator.clock(direction) } }
        }
    }

    state.selectedSession?.let { selected ->
        AlertDialog(
            onDismissRequest = coordinator::closeDetails,
            title = { Text("Detalle de jornada", color = TrackingInk, fontWeight = FontWeight.Bold) },
            text = {
                Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(formatTrackingDate(selected.startedAt), color = TrackingMuted, fontSize = 13.sp)
                    Text("Tiempo trabajado: ${coordinator.durationLabel(selected)}",
                        color = TrackingInk, fontWeight = FontWeight.Bold)
                    selected.events.forEach { event ->
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(coordinator.eventLabel(event.type), color = TrackingMuted, fontSize = 13.sp)
                            Text(formatTrackingDateTime(event.occurredAt), color = TrackingInk, fontSize = 13.sp)
                        }
                    }
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        TextButton(onClick = { coordinator.startCorrection("clock_in") }) { Text("Cambiar entrada") }
                        TextButton(onClick = { coordinator.startCorrection("clock_out") }) { Text("Cambiar salida") }
                    }
                }
            },
            confirmButton = { TextButton(onClick = coordinator::closeDetails) { Text("Cerrar") } }
        )
    }

    if (state.correctionEvent.isNotBlank()) {
        AlertDialog(
            onDismissRequest = coordinator::closeCorrection,
            title = { Text(if (state.correctionEvent == "clock_in") "Modificar entrada" else "Modificar salida", color = TrackingInk) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("La solicitud será revisada por una persona autorizada. El registro original no se modifica al enviarla.",
                        color = TrackingMuted, fontSize = 13.sp)
                    OutlinedTextField(
                        value = state.requestedAt,
                        onValueChange = { coordinator.updateCorrectionForm(it, state.correctionReason) },
                        label = { Text("Fecha y hora solicitadas") },
                        supportingText = { Text("Formato: AAAA-MM-DDTHH:MM") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = state.correctionReason,
                        onValueChange = { coordinator.updateCorrectionForm(state.requestedAt, it) },
                        label = { Text("Motivo") },
                        placeholder = { Text("Explica por qué necesitas modificar este registro.") },
                        minLines = 3,
                        maxLines = 4,
                        modifier = Modifier.fillMaxWidth()
                    )
                    if (state.error.isNotBlank()) Text(state.error, color = Color(0xFFB3263B), fontSize = 12.sp)
                }
            },
            confirmButton = {
                Button(
                    onClick = { coroutineScope.launch { coordinator.submitCorrection() } },
                    enabled = !state.busy && state.requestedAt.isNotBlank() && state.correctionReason.trim().length >= 5,
                    colors = ButtonDefaults.buttonColors(containerColor = TrackingPurple)
                ) { Text(if (state.busy) "Enviando…" else "Enviar solicitud") }
            },
            dismissButton = { TextButton(onClick = coordinator::closeCorrection) { Text("Cancelar") } }
        )
    }
}

@Composable
private fun BeeTimeTrackingClock(
    state: BeeTimeTrackingState,
    capabilities: List<String>,
    coordinator: BeeTimeTrackingCoordinator,
    nowMillis: Long,
    onClock: (String) -> Unit
) {
    val session = state.session
    val active = session != null && session.status != "closed"
    val direction = if (active) "out" else "in"
    val canClockIn = capabilities.contains("time-tracking-connected.clock-in")
    val canClockOut = capabilities.contains("time-tracking-connected.clock-out")
    val allowed = if (direction == "in") canClockIn else canClockOut
    val paused = session?.status == "on_break"

    Card(
        Modifier.fillMaxSize(),
        shape = RoundedCornerShape(24.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        border = BorderStroke(1.dp, Color(0xFFEAECF2))
    ) {
        Column(Modifier.fillMaxSize().padding(16.dp)) {
            Text("Control Horario", color = TrackingInk, fontSize = 25.sp, fontWeight = FontWeight.Bold)
            Text("Gestiona tu jornada", Modifier.padding(top = 6.dp, bottom = 17.dp), color = TrackingMuted, fontSize = 13.sp)
            Box(Modifier.fillMaxWidth().height(1.dp).background(Color(0xFFECEEF5)))
            if (state.error.isNotBlank()) {
                Text(state.error, Modifier.fillMaxWidth().padding(top = 13.dp)
                    .background(Color(0xFFFFF1F2), RoundedCornerShape(10.dp)).padding(10.dp),
                    color = Color(0xFFA52E42), fontSize = 12.sp)
            }
            if (state.message.isNotBlank()) {
                Text(state.message, Modifier.fillMaxWidth().padding(top = 13.dp)
                    .background(Color(0xFFEAF8F1), RoundedCornerShape(10.dp)).padding(10.dp),
                    color = Color(0xFF21966F), fontSize = 12.sp)
            }
            if (state.loading) {
                Box(Modifier.fillMaxWidth().weight(1f), contentAlignment = Alignment.Center) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        CircularProgressIndicator(color = TrackingPurple)
                        Text("Consultando el estado de tu jornada…", Modifier.padding(top = 14.dp),
                            color = TrackingMuted, fontSize = 13.sp)
                    }
                }
            } else {
                Row(Modifier.align(Alignment.CenterHorizontally).padding(top = 22.dp)
                    .background(if (active) Color(0xFFEAF8F1) else Color(0xFFF6F6FA), RoundedCornerShape(30.dp))
                    .border(1.dp, if (active) Color(0xFFD8F0E5) else Color(0xFFE9E8F4), RoundedCornerShape(30.dp))
                    .padding(horizontal = 13.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(7.dp).background(if (active) Color(0xFF21966F) else Color(0xFF777B91), CircleShape))
                    Text(if (active) "Jornada Iniciada" else "Jornada Finalizada",
                        Modifier.padding(start = 8.dp), color = if (active) Color(0xFF21966F) else Color(0xFF777B91),
                        fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
                if (active && session != null) {
                    Text("Entrada registrada · ${formatTrackingTime(session.startedAt)}",
                        Modifier.fillMaxWidth().padding(top = 10.dp), color = TrackingMuted,
                        textAlign = TextAlign.Center, fontSize = 12.sp)
                }
                Spacer(Modifier.weight(1f))
                Box(
                    Modifier.align(Alignment.CenterHorizontally).size(176.dp)
                        .shadow(12.dp, CircleShape)
                        .background(
                            Brush.linearGradient(
                                if (direction == "out") listOf(Color(0xFFF27B88), Color(0xFFD94358))
                                else listOf(Color(0xFF7774FA), Color(0xFF514BD4))
                            ), CircleShape
                        )
                        .border(8.dp, Color.White, CircleShape)
                        .clickable(enabled = !state.busy && allowed && !paused) { onClock(direction) },
                    contentAlignment = Alignment.Center
                ) {
                    if (direction == "out") Icon(Icons.Outlined.Stop, null, tint = Color.White, modifier = Modifier.size(66.dp))
                    else Icon(Icons.Outlined.PlayArrow, null, tint = Color.White, modifier = Modifier.size(72.dp))
                }
                Text(if (direction == "out") "Finalizar Jornada" else "Empezar Jornada",
                    Modifier.fillMaxWidth().padding(top = 13.dp), color = TrackingMuted,
                    textAlign = TextAlign.Center, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                if (paused) {
                    Text("Tu jornada está en pausa. Reanuda la actividad desde el sistema que gestiona tus pausas antes de finalizar.",
                        Modifier.fillMaxWidth().padding(top = 12.dp), color = TrackingMuted, fontSize = 11.sp,
                        lineHeight = 16.sp, textAlign = TextAlign.Center)
                } else if (!allowed) {
                    Text("Este dispositivo no tiene concedido el permiso necesario para esta acción.",
                        Modifier.fillMaxWidth().padding(top = 12.dp), color = TrackingMuted, fontSize = 11.sp,
                        lineHeight = 16.sp, textAlign = TextAlign.Center)
                }
                Spacer(Modifier.weight(1f))
                Column(
                    Modifier.fillMaxWidth().background(Color(0xFFFAFAFF), RoundedCornerShape(16.dp))
                        .border(1.dp, Color(0xFFEEEFF7), RoundedCornerShape(16.dp)).padding(15.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(7.dp)
                ) {
                    Text("TIEMPO TRABAJADO", color = Color(0xFF9998AD), fontSize = 9.sp,
                        fontWeight = FontWeight.ExtraBold, letterSpacing = 1.35.sp)
                    Text(coordinator.workedTime(session, nowMillis), color = Color(0xFF292744),
                        fontSize = 32.sp, fontWeight = FontWeight.Bold)
                    Text("El tiempo se calcula a partir de los eventos confirmados por Bee Core.",
                        color = Color(0xFF9998AA), fontSize = 10.sp, textAlign = TextAlign.Center)
                }
            }
        }
    }
}

@Composable
private fun BeeTimeTrackingHistory(state: BeeTimeTrackingState, coordinator: BeeTimeTrackingCoordinator, onOpenDetails: (BeeTimeTrackingSession) -> Unit) {
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Column {
                Text("Mis jornadas", color = TrackingInk, fontSize = 23.sp, fontWeight = FontWeight.Bold)
                Text("Registros asociados a este dispositivo y usuario.", color = TrackingMuted, fontSize = 12.sp)
            }
            Text("${state.sessions.size} registros", color = TrackingMuted, fontSize = 11.sp)
        }
        if (state.error.isNotBlank()) Text(state.error, color = Color(0xFFA52E42), fontSize = 12.sp)
        if (state.message.isNotBlank()) Text(state.message, color = Color(0xFF21966F), fontSize = 12.sp)
        if (state.historyLoading) {
            Box(Modifier.fillMaxWidth().padding(30.dp), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = TrackingPurple)
            }
        } else if (state.sessions.isEmpty()) {
            BeeTrackingEmpty("Todavía no hay jornadas cerradas.")
        } else {
            state.sessions.forEach { session ->
                Card(
                    Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    border = BorderStroke(1.dp, Color(0xFFEAECF2))
                ) {
                    Column(Modifier.fillMaxWidth().padding(15.dp), verticalArrangement = Arrangement.spacedBy(7.dp)) {
                        Text(formatTrackingDate(session.startedAt), color = TrackingInk, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                        Text("Entrada ${formatTrackingTime(session.startedAt)} · Salida ${session.endedAt?.let(::formatTrackingTime) ?: "—"}",
                            color = TrackingMuted, fontSize = 12.sp)
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Text(coordinator.durationLabel(session), color = TrackingInk, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                            TextButton(onClick = { onOpenDetails(session) }) { Text("Ver detalles  ›", color = TrackingPurple) }
                        }
                    }
                }
            }
        }
        Column(Modifier.fillMaxWidth().padding(top = 8.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text("Solicitudes de modificación", color = TrackingInk, fontSize = 19.sp, fontWeight = FontWeight.Bold)
            Text("Consulta el estado de las solicitudes que has enviado.", color = TrackingMuted, fontSize = 12.sp)
            if (state.corrections.isEmpty()) BeeTrackingEmpty("No tienes solicitudes de modificación.")
            else state.corrections.forEach { correction ->
                Card(Modifier.fillMaxWidth(), shape = RoundedCornerShape(14.dp),
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    border = BorderStroke(1.dp, Color(0xFFEAECF2))) {
                    Row(Modifier.fillMaxWidth().padding(13.dp), verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween) {
                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                            Text("${if (correction.eventType == "clock_in") "Entrada" else "Salida"} · ${formatTrackingDateTime(correction.createdAt)}",
                                color = TrackingInk, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                            Text("Hora solicitada: ${formatTrackingDateTime(correction.requestedAt)}",
                                color = TrackingMuted, fontSize = 11.sp)
                        }
                        Text(coordinator.correctionStatus(correction.status),
                            color = if (correction.status == "pending") Color(0xFFC47A21) else TrackingPurple,
                            fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
private fun BeeTrackingEmpty(text: String) {
    Box(Modifier.fillMaxWidth().background(Color.White, RoundedCornerShape(14.dp))
        .border(1.dp, Color(0xFFEAECF2), RoundedCornerShape(14.dp)).padding(22.dp),
        contentAlignment = Alignment.Center) {
        Text(text, color = TrackingMuted, fontSize = 13.sp, textAlign = TextAlign.Center)
    }
}

private fun formatTrackingDate(value: String): String = runCatching {
    DateTimeFormatter.ofPattern("EEEE, d 'de' MMMM 'de' yyyy", Locale("es", "ES"))
        .withZone(ZoneId.systemDefault()).format(Instant.parse(value))
}.getOrDefault("Fecha no disponible")

private fun formatTrackingTime(value: String): String = runCatching {
    DateTimeFormatter.ofPattern("HH:mm", Locale("es", "ES"))
        .withZone(ZoneId.systemDefault()).format(Instant.parse(value))
}.getOrDefault("—")

private fun formatTrackingDateTime(value: String): String = runCatching {
    DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm", Locale("es", "ES"))
        .withZone(ZoneId.systemDefault()).format(Instant.parse(value))
}.getOrDefault("—")
