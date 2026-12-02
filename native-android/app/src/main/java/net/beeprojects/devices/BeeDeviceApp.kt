package net.beeprojects.devices

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.CloudQueue
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.PersonOutline
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.Sync
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.rememberCoroutineScope
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.launch
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import net.beeprojects.devices.core.BeeDeviceRuntimeState
import net.beeprojects.devices.templates.BeeTemplateEngine
import net.beeprojects.devices.core.BeeTimeTrackingCoordinator
import net.beeprojects.devices.core.BeeTimeTrackingSession
import net.beeprojects.devices.core.BeeTimeTrackingState

private object BeePalette {
    val bg = Color(0xFFF1F2F4)
    val white = Color.White
    val primary = Color(0xFF625BF6)
    val text = Color(0xFF171F30)
    val secondary = Color(0xFF4F5664)
    val muted = Color(0xFF777E8A)
    val border = Color(0xFFE6E7EB)
    val danger = Color(0xFFC94C60)
    val pending = Color(0xFFC57B2F)
}

@Composable
fun BeeDeviceApp(
    state: BeeDeviceRuntimeState,
    defaultApiUrl: String,
    scanError: String,
    busy: Boolean,
    onScan: (String) -> Unit,
    onApiUrlCommit: (String) -> String?,
    onSupport: () -> Unit,
    onRefresh: () -> Unit,
    timeTracking: BeeTimeTrackingCoordinator
) {
    var showSync by rememberSaveable { mutableStateOf(false) }
    var deviceName by rememberSaveable { mutableStateOf("") }
    var apiUrl by rememberSaveable { mutableStateOf(defaultApiUrl) }
    var activeSection by rememberSaveable { mutableStateOf("home") }
    var timeTrackingView by rememberSaveable { mutableStateOf("clock") }
    var menuOpen by rememberSaveable { mutableStateOf(false) }
    val timeTrackingState by timeTracking.state.collectAsStateWithLifecycle()
    val coroutineScope = rememberCoroutineScope()
    LaunchedEffect(state.status) {
        if (state.status != "active") {
            showSync = false
            activeSection = "home"
            menuOpen = false
            timeTracking.reset()
        }
    }
    LaunchedEffect(state.status, activeSection, timeTrackingView) {
        if (state.status == "active" && activeSection == "time-tracking") timeTracking.refresh(timeTrackingView)
    }
    val template = remember(state.templateId) { BeeTemplateEngine.resolve(state.templateId) }
    MaterialTheme {
        Surface(Modifier.fillMaxSize(), color = BeePalette.bg) {
            template.Content(
                state = state,
                connectionContent = {
                    if (showSync) {
                        BeeSynchronizationScreen(
                            deviceName = deviceName,
                            onDeviceNameChange = { deviceName = it.take(80) },
                            apiUrl = apiUrl,
                            onApiUrlChange = { apiUrl = it },
                            error = state.error.ifBlank { scanError },
                            busy = busy,
                            onApiUrlCommit = { value ->
                                if (onApiUrlCommit(value) != null) apiUrl = defaultApiUrl
                            },
                            onScan = { onScan(deviceName.trim()) },
                            onClose = { showSync = false }
                        )
                    } else BeeConnectionScreen(
                        onSynchronize = { showSync = true },
                        onSupport = onSupport,
                        supportMessage = state.error.ifBlank { scanError }
                    )
                },
                pendingContent = { BeePendingScreen(state, state.error.ifBlank { scanError }) },
                activeContent = {
                    BeeActiveScreen(
                        state = state,
                        template = template.descriptor,
                        activeSection = activeSection,
                        timeTrackingView = timeTrackingView,
                        menuOpen = menuOpen,
                        onMenuOpen = { menuOpen = true },
                        onMenuClose = { menuOpen = false },
                        onHome = { activeSection = "home"; menuOpen = false },
                        onTimeTracking = { view ->
                            if (view == "clock" && state.grantedCapabilities.any { it == "time-tracking-connected.clock-in" || it == "time-tracking-connected.clock-out" } ||
                                view == "history" && state.grantedCapabilities.contains("time-tracking-connected.records.read")) {
                                timeTrackingView = view
                                activeSection = "time-tracking"
                            }
                            menuOpen = false
                        },
                        onSupport = onSupport,
                        onRefresh = onRefresh,
                        timeTrackingState = timeTrackingState,
                        timeTrackingCoordinator = timeTracking,
                        onClock = { direction -> coroutineScope.launch { timeTracking.clock(direction) } },
                        onOpenDetails = { session -> coroutineScope.launch { timeTracking.openDetails(session) } },
                        onRefreshTimeTracking = { coroutineScope.launch { timeTracking.refresh(timeTrackingView) } }
                    )
                }
            )
        }
    }
}

@Composable
private fun BeeHeader(title: String, subtitle: String, action: String? = null, enabled: Boolean = true, onAction: () -> Unit = {}) {
    Row(
        Modifier.fillMaxWidth().height(62.dp).background(BeePalette.white).padding(horizontal = 22.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Spacer(Modifier.size(36.dp))
        Column(
            Modifier.weight(1f),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(title, color = BeePalette.text, fontSize = 26.sp, lineHeight = 30.sp, fontWeight = FontWeight.Bold)
            Text(subtitle, color = BeePalette.muted, fontSize = 13.sp)
        }
        if (action != null) {
            IconButton(onClick = onAction, enabled = enabled, modifier = Modifier.size(36.dp)) {
                if (action == "close") {
                    Icon(Icons.Outlined.Close, "Cerrar", tint = Color(0xFF515C69), modifier = Modifier.size(20.dp))
                } else {
                    Surface(shape = CircleShape, color = Color.Transparent, border = BorderStroke(2.dp, Color(0xFF515C69)), modifier = Modifier.size(27.dp)) {
                        Box(contentAlignment = Alignment.Center) {
                            Text("i", color = Color(0xFF515C69), fontSize = 17.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        } else {
            Spacer(Modifier.size(36.dp))
        }
    }
}

@Composable
private fun BeeConnectionScreen(onSynchronize: () -> Unit, onSupport: () -> Unit, supportMessage: String) {
    Column(Modifier.fillMaxSize().background(BeePalette.bg).windowInsetsPadding(WindowInsets.safeDrawing)) {
        BeeHeader("Bee Device", "Vinculación", "info", onAction = onSupport)
        Card(
            Modifier.widthIn(max = 520.dp).fillMaxWidth().weight(1f).padding(start = 10.dp, end = 10.dp, top = 10.dp, bottom = 12.dp).align(Alignment.CenterHorizontally),
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = BeePalette.white),
            border = BorderStroke(1.dp, BeePalette.border),
            elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
        ) {
            BoxWithConstraints(Modifier.fillMaxSize()) {
                val imageHeight = (maxHeight * 0.27f).coerceIn(145.dp, 220.dp)
                Column(Modifier.fillMaxSize().padding(16.dp)) {
                    Image(painterResource(R.drawable.bee_hub_disconnected), "Bee Hub desconectado",
                        Modifier.fillMaxWidth().height(imageHeight), contentScale = ContentScale.Fit)
                    Spacer(Modifier.height(8.dp))
                    Text("Dispositivo no vinculado", Modifier.fillMaxWidth(), color = BeePalette.text,
                        fontSize = 25.sp, lineHeight = 30.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
                    Spacer(Modifier.height(12.dp))
                    Text("Este dispositivo aún no está conectado a Bee Core. Vincula tu dispositivo para comenzar a registrar tus horas de trabajo en tiempo real.",
                        Modifier.fillMaxWidth(), color = Color(0xFF303743), fontSize = 16.sp, lineHeight = 23.sp, textAlign = TextAlign.Center)
                    Spacer(Modifier.height(14.dp))
                    Text("Enciende el dispositivo Bee Devices y pulsa el botón de abajo para buscar y sincronizar vía Bluetooth.",
                        Modifier.fillMaxWidth(), color = Color(0xFF303743), fontSize = 16.sp, lineHeight = 23.sp, textAlign = TextAlign.Center)
                    if (supportMessage.isNotBlank()) {
                        Text(supportMessage, Modifier.fillMaxWidth().padding(top = 12.dp),
                            color = Color(0xFF8A3B4B), fontSize = 12.sp, textAlign = TextAlign.Center)
                    }
                    Spacer(Modifier.weight(1f))
                    Row(
                        Modifier.fillMaxWidth().height(54.dp).background(Color(0xFFFAFBFC), RoundedCornerShape(12.dp)).padding(horizontal = 17.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(Modifier.size(15.dp).background(Color(0xFFAEB5BF), CircleShape))
                        Spacer(Modifier.width(14.dp))
                        Text("Estado: ", color = Color(0xFF414957), fontSize = 15.sp)
                        Text("Desconectado", color = BeePalette.text, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                    }
                    Spacer(Modifier.height(20.dp))
                    BeePrimaryButton("Sincronizar", { Icon(Icons.Outlined.Sync, null, Modifier.size(21.dp)) }, onClick = onSynchronize)
                }
            }
        }
    }
}

@Composable
private fun BeeSynchronizationScreen(
    deviceName: String,
    onDeviceNameChange: (String) -> Unit,
    apiUrl: String,
    onApiUrlChange: (String) -> Unit,
    error: String,
    busy: Boolean,
    onApiUrlCommit: (String) -> Unit,
    onScan: () -> Unit,
    onClose: () -> Unit
) {
    var apiEditing by rememberSaveable { mutableStateOf(false) }
    val focusRequester = remember { FocusRequester() }
    val focusManager = LocalFocusManager.current
    LaunchedEffect(apiEditing) { if (apiEditing) focusRequester.requestFocus() }

    Column(
        Modifier.fillMaxSize().background(BeePalette.bg).windowInsetsPadding(WindowInsets.safeDrawing)
            .padding(start = 10.dp, end = 10.dp, top = 14.dp, bottom = 12.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        BeeHeader("Bee Device", "Sincronización", "close", enabled = !busy, onAction = onClose)
        Card(
            Modifier.widthIn(max = 520.dp).fillMaxWidth().weight(4f).align(Alignment.CenterHorizontally),
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = BeePalette.white),
            border = BorderStroke(1.dp, BeePalette.border)
        ) {
            Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(16.dp)) {
                Text("Introduce tus datos de acceso y servidor para vincular tu dispositivo de forma segura",
                    Modifier.fillMaxWidth().padding(top = 8.dp, bottom = 12.dp),
                    color = BeePalette.secondary, fontSize = 13.sp, lineHeight = 18.sp, textAlign = TextAlign.Center)
                Text("Usuario", color = BeePalette.text, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                Text("Nombre de usuario", color = Color(0xFF626875), fontSize = 11.sp)
                Spacer(Modifier.height(5.dp))
                BeeInput(deviceName, onDeviceNameChange, "ej. usuario@bee.com",
                    { Icon(Icons.Outlined.PersonOutline, null, tint = Color(0xFF667080), modifier = Modifier.size(20.dp)) },
                    keyboardType = KeyboardType.Text, imeAction = ImeAction.Next)
                Spacer(Modifier.height(12.dp))
                Text("Servidor API", color = BeePalette.text, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                Text("Configuración del servidor API", color = Color(0xFF626875), fontSize = 11.sp)
                Spacer(Modifier.height(5.dp))
                BeeInput(
                    apiUrl, onApiUrlChange, "https://beecore.beeprojects.net/api",
                    { Icon(Icons.Outlined.CloudQueue, null, tint = Color(0xFF667080), modifier = Modifier.size(20.dp)) },
                    readOnly = !apiEditing, keyboardType = KeyboardType.Uri, imeAction = ImeAction.Done,
                    focusRequester = focusRequester,
                    onClick = { if (!apiEditing) apiEditing = true },
                    trailing = if (!apiEditing) {
                        { Text("HTTPS activo", Modifier.background(Color(0xFFF0F1F3), RoundedCornerShape(8.dp)).padding(horizontal = 8.dp, vertical = 6.dp), color = Color(0xFF4C5360), fontSize = 10.sp) }
                    } else null,
                    onDone = {
                        apiEditing = false
                        focusManager.clearFocus()
                        onApiUrlCommit(apiUrl)
                    },
                    onBlur = {
                        if (apiEditing) {
                            apiEditing = false
                            onApiUrlCommit(apiUrl)
                        }
                    }
                )
                if (apiEditing) {
                    TextButton(onClick = {
                        apiEditing = false
                        focusManager.clearFocus()
                        onApiUrlCommit(apiUrl)
                    }) { Text("Aplicar servidor", color = BeePalette.primary) }
                }
                if (error.isNotBlank()) Text(error, Modifier.padding(top = 8.dp), color = BeePalette.danger, fontSize = 12.sp, lineHeight = 16.sp)
                BeePrimaryButton(
                    if (busy) "Preparando lector…" else "Escanear código QR",
                    { Icon(Icons.Outlined.QrCodeScanner, null, Modifier.size(21.dp)) },
                    enabled = !busy && deviceName.isNotBlank(),
                    onClick = onScan,
                    modifier = Modifier.padding(top = 12.dp)
                )
                Row(Modifier.fillMaxWidth().padding(top = 10.dp, bottom = 5.dp), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.weight(1f).height(1.dp).background(Color(0xFFD7D9DE)))
                    Text("-- o configurar manualmente --", Modifier.padding(horizontal = 9.dp), color = BeePalette.muted, fontSize = 11.sp)
                    Box(Modifier.weight(1f).height(1.dp).background(Color(0xFFD7D9DE)))
                }
                Text("¿Dónde encuentro mi código?", modifier = Modifier.fillMaxWidth(),
                    color = Color(0xFF6660B9), fontSize = 12.sp, textAlign = TextAlign.Center,
                    lineHeight = 18.sp)
            }
        }
        Card(
            Modifier.widthIn(max = 520.dp).fillMaxWidth().weight(1f).align(Alignment.CenterHorizontally),
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = BeePalette.white),
            border = BorderStroke(1.dp, BeePalette.border)
        ) {
            Image(painterResource(R.drawable.phone_bee_signal), null,
                Modifier.fillMaxSize().padding(8.dp), contentScale = ContentScale.Fit)
        }
    }
}

@Composable
private fun BeeInput(
    value: String,
    onValueChange: (String) -> Unit,
    placeholder: String,
    leading: @Composable () -> Unit,
    readOnly: Boolean = false,
    keyboardType: KeyboardType,
    imeAction: ImeAction,
    focusRequester: FocusRequester? = null,
    onClick: () -> Unit = {},
    trailing: (@Composable () -> Unit)? = null,
    onDone: () -> Unit = {},
    onBlur: () -> Unit = {}
) {
    Row(
        Modifier.fillMaxWidth().height(48.dp).background(Color.White, RoundedCornerShape(12.dp))
            .then(if (readOnly) Modifier.clickable(onClick = onClick) else Modifier).padding(horizontal = 12.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        leading()
        Spacer(Modifier.width(11.dp))
        BasicTextField(
            value = value, onValueChange = onValueChange,
            modifier = Modifier.weight(1f)
                .onFocusChanged { if (!it.isFocused) onBlur() }
                .then(if (focusRequester != null) Modifier.focusRequester(focusRequester) else Modifier),
            singleLine = true, readOnly = readOnly,
            textStyle = TextStyle(color = Color(0xFF4D5564), fontSize = 14.sp),
            cursorBrush = SolidColor(BeePalette.primary),
            keyboardOptions = KeyboardOptions(keyboardType = keyboardType, imeAction = imeAction),
            keyboardActions = KeyboardActions(onDone = { onDone() }),
            decorationBox = { inner ->
                Box {
                    if (value.isEmpty()) Text(placeholder, color = Color(0xFF737B88), fontSize = 14.sp)
                    inner()
                }
            }
        )
        if (trailing != null) { Spacer(Modifier.width(8.dp)); trailing() }
    }
}

@Composable
private fun BeePrimaryButton(
    text: String,
    icon: @Composable () -> Unit,
    enabled: Boolean = true,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Button(
        onClick = onClick, enabled = enabled,
        modifier = modifier.fillMaxWidth().height(48.dp),
        shape = RoundedCornerShape(12.dp),
        colors = ButtonDefaults.buttonColors(containerColor = BeePalette.primary, contentColor = Color.White,
            disabledContainerColor = BeePalette.primary.copy(alpha = 0.55f), disabledContentColor = Color.White),
        elevation = ButtonDefaults.buttonElevation(defaultElevation = 3.dp)
    ) {
        icon()
        Spacer(Modifier.width(10.dp))
        Text(text, fontSize = 15.sp, fontWeight = FontWeight.Bold)
    }
}

@Composable
private fun BeePendingScreen(state: BeeDeviceRuntimeState, error: String) {
    Column(Modifier.fillMaxSize().background(BeePalette.bg).windowInsetsPadding(WindowInsets.safeDrawing)) {
        BeeHeader("Bee Device", "Autorización", "info")
        Card(
            Modifier.widthIn(max = 520.dp).fillMaxWidth().weight(1f).padding(start = 10.dp, end = 10.dp, bottom = 12.dp).align(Alignment.CenterHorizontally),
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = BeePalette.white),
            border = BorderStroke(1.dp, BeePalette.border)
        ) {
            Column(Modifier.fillMaxSize().padding(16.dp)) {
                Image(painterResource(R.drawable.bee_cloud_sync), "Bee Device comunicándose con Bee Core",
                    Modifier.fillMaxWidth().weight(1f), contentScale = ContentScale.Fit)
                Column(Modifier.fillMaxWidth().padding(vertical = 8.dp), horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("Esperando autorización", color = BeePalette.text, fontSize = 25.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
                    Text("Tu solicitud de vinculación ha sido enviada con éxito a Bee Core. El administrador del sistema debe autorizar este dispositivo antes de que puedas comenzar a fichar y registrar tu jornada. Te notificaremos en cuanto esté aprobado.",
                        color = Color(0xFF303743), fontSize = 15.sp, lineHeight = 21.sp, textAlign = TextAlign.Center)
                }
                Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Column(Modifier.fillMaxWidth().background(Color(0xFFFAFBFC), RoundedCornerShape(13.dp)).padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(Modifier.size(11.dp).background(Color(0xFFE58A37), CircleShape))
                            Spacer(Modifier.width(10.dp))
                            Text("Estado: ", color = Color(0xFF596171), fontSize = 14.sp)
                            Text("Pendiente de aprobación", color = BeePalette.pending, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                        }
                        Text("Dispositivo: ${state.deviceName.ifBlank { "Bee Device" }}", color = Color(0xFF596171), fontSize = 14.sp)
                        Text("Solicitado: ${formatRequestedAt(state.requestedAt)}", color = Color(0xFF596171), fontSize = 14.sp)
                        if (error.isNotBlank()) Text(error, color = BeePalette.danger, fontSize = 12.sp)
                    }
                    Row(Modifier.fillMaxWidth().height(24.dp), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
                        CircularProgressIndicator(Modifier.size(18.dp), color = Color(0xFFAAB0BC), strokeWidth = 2.dp)
                        Spacer(Modifier.width(10.dp))
                        Text(if (state.checkingApproval) "Verificando credenciales..." else "Esperando autorización...", color = Color(0xFF626A78), fontSize = 14.sp)
                    }
                }
            }
        }
    }
}

@Composable
private fun BeeActiveMigrationNotice(state: BeeDeviceRuntimeState, templateName: String, onRefresh: () -> Unit) {
    Column(Modifier.fillMaxSize().background(BeePalette.bg).windowInsetsPadding(WindowInsets.safeDrawing).padding(20.dp),
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
        Image(painterResource(R.drawable.logo_bee), "Bee", Modifier.size(72.dp), contentScale = ContentScale.Fit)
        Text("Dispositivo autorizado", color = BeePalette.text, fontSize = 24.sp, fontWeight = FontWeight.Bold)
        Text(state.deviceName, color = BeePalette.secondary, fontSize = 16.sp)
        Text("Template: $templateName", color = BeePalette.muted, fontSize = 13.sp)
        Text("La interfaz Active está en proceso de migración. La sesión y las capacidades ya se han recuperado desde Bee Core.",
            color = BeePalette.secondary, fontSize = 14.sp, textAlign = TextAlign.Center, modifier = Modifier.padding(vertical = 16.dp))
        BeePrimaryButton("Actualizar estado", { Icon(Icons.Outlined.Sync, null) }, onClick = onRefresh)
    }
}

private fun formatRequestedAt(value: String): String {
    if (value.isBlank()) return "Hora no disponible"
    return runCatching {
        val zone = ZoneId.systemDefault()
        val dateTime = Instant.parse(value).atZone(zone)
        if (dateTime.toLocalDate() == LocalDate.now(zone)) {
            "Hoy, " + DateTimeFormatter.ofPattern("HH:mm", Locale("es", "ES")).format(dateTime)
        } else {
            DateTimeFormatter.ofPattern("dd/MM/yyyy, HH:mm", Locale("es", "ES")).format(dateTime)
        }
    }.getOrDefault("Hora no disponible")
}
