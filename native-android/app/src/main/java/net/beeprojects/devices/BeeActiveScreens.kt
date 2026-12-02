package net.beeprojects.devices

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AccessTime
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Devices
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.PersonOutline
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import net.beeprojects.devices.core.BeeDeviceRuntimeState
import net.beeprojects.devices.core.BeeTimeTrackingCoordinator
import net.beeprojects.devices.core.BeeTimeTrackingSession
import net.beeprojects.devices.core.BeeTimeTrackingState
import net.beeprojects.devices.templates.BeeTemplateDescriptor
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

private val HorizonPurple = Color(0xFF625BF6)
private val HorizonPurpleDark = Color(0xFF4B43DF)
private val HorizonText = Color(0xFF1C2038)

@Composable
fun BeeActiveScreen(
    state: BeeDeviceRuntimeState,
    template: BeeTemplateDescriptor,
    activeSection: String,
    timeTrackingView: String,
    menuOpen: Boolean,
    onMenuOpen: () -> Unit,
    onMenuClose: () -> Unit,
    onHome: () -> Unit,
    onTimeTracking: (String) -> Unit,
    onSupport: () -> Unit,
    onRefresh: () -> Unit,
    timeTrackingState: BeeTimeTrackingState,
    timeTrackingCoordinator: BeeTimeTrackingCoordinator,
    onClock: (String) -> Unit,
    onOpenDetails: (BeeTimeTrackingSession) -> Unit,
    onRefreshTimeTracking: () -> Unit
) {
    when (template.id) {
        "bee-compact" -> BeeCompactActiveScreen(
            state, activeSection, timeTrackingView, menuOpen,
            onMenuOpen, onMenuClose, onHome, onTimeTracking, onRefresh,
            timeTrackingState, timeTrackingCoordinator, onClock, onOpenDetails, onRefreshTimeTracking
        )
        else -> BeeHorizonActiveScreen(
            state, activeSection, timeTrackingView, menuOpen,
            onMenuOpen, onMenuClose, onHome, onTimeTracking, onSupport, onRefresh,
            timeTrackingState, timeTrackingCoordinator, onClock, onOpenDetails, onRefreshTimeTracking
        )
    }
}

@Composable
private fun BeeHorizonActiveScreen(
    state: BeeDeviceRuntimeState,
    activeSection: String,
    timeTrackingView: String,
    menuOpen: Boolean,
    onMenuOpen: () -> Unit,
    onMenuClose: () -> Unit,
    onHome: () -> Unit,
    onTimeTracking: (String) -> Unit,
    onSupport: () -> Unit,
    onRefresh: () -> Unit,
    timeTrackingState: BeeTimeTrackingState,
    timeTrackingCoordinator: BeeTimeTrackingCoordinator,
    onClock: (String) -> Unit,
    onOpenDetails: (BeeTimeTrackingSession) -> Unit,
    onRefreshTimeTracking: () -> Unit
) {
    Box(Modifier.fillMaxSize().background(Color(0xFFF3F4F7))) {
        Column(Modifier.fillMaxSize()) {
            Row(
                Modifier.fillMaxWidth().height(62.dp).background(Color.White)
                    .padding(horizontal = 20.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = onMenuOpen, modifier = Modifier.size(42.dp)) {
                    Icon(Icons.Outlined.Menu, "Abrir menú", tint = Color(0xFF1C2028), modifier = Modifier.size(27.dp))
                }
                Box(Modifier.weight(1f), contentAlignment = Alignment.Center) {
                    Image(painterResource(R.drawable.logo_bee), "Bee Devices",
                        Modifier.height(42.dp).widthIn(max = 190.dp), contentScale = ContentScale.Fit)
                }
                Spacer(Modifier.size(42.dp))
            }
            if (activeSection == "home") {
                BeeHorizonHome(state, Modifier.weight(1f))
            } else {
                BeeTimeTrackingScreen(timeTrackingView, state.grantedCapabilities, timeTrackingState, timeTrackingCoordinator, onHome, Modifier.weight(1f), onClock, onOpenDetails, "bee-horizon")
            }
            Row(
                Modifier.fillMaxWidth().height(30.dp).background(Color.White)
                    .padding(horizontal = 16.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text("Bee Devices", color = Color(0xFF858B98), fontSize = 10.sp)
                Text("v${BuildConfig.VERSION_NAME}", color = Color(0xFF858B98), fontSize = 10.sp)
            }
        }
        if (menuOpen) BeeHorizonDrawer(
            state = state,
            activeSection = activeSection,
            timeTrackingView = timeTrackingView,
            onDismiss = onMenuClose,
            onTimeTracking = onTimeTracking,
            onSupport = onSupport
        )
    }
}

@Composable
private fun BeeHorizonHome(state: BeeDeviceRuntimeState, modifier: Modifier = Modifier) {
    Column(modifier.fillMaxSize().background(Color(0xFFF3F4F7))) {
        Column(Modifier.fillMaxWidth().padding(start = 21.dp, end = 21.dp, top = 24.dp, bottom = 19.dp)) {
            Text("¡Hola, ${state.ownerName.trim().ifBlank { "Desconocido" }}!",
                color = Color(0xFF171C27), fontSize = 28.sp, lineHeight = 32.sp, fontWeight = FontWeight.Bold)
            Row(
                Modifier.padding(top = 12.dp).background(Color(0xFFD9F1E5), RoundedCornerShape(20.dp))
                    .padding(horizontal = 9.dp, vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(Modifier.size(8.dp).background(Color(0xFF39A879), CircleShape))
                Spacer(Modifier.width(7.dp))
                Text("Dispositivo sincronizado", color = Color(0xFF276B4F), fontSize = 12.sp)
            }
            Text(
                LocalDate.now().format(DateTimeFormatter.ofPattern("EEEE, d 'de' MMMM 'de' yyyy", Locale("es", "ES"))),
                Modifier.padding(top = 8.dp),
                color = Color(0xFF626875), fontSize = 13.sp
            )
        }
        androidx.compose.material3.Card(
            Modifier.fillMaxWidth().weight(1f).padding(start = 18.dp, end = 18.dp, bottom = 12.dp),
            shape = RoundedCornerShape(24.dp),
            colors = androidx.compose.material3.CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(1.dp, Color(0xFFE6E8ED))
        ) {
            Column(Modifier.fillMaxSize().padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center) {
                Image(painterResource(R.drawable.bee_ripple), "Ilustración Bee Devices",
                    Modifier.fillMaxWidth().weight(0.58f), contentScale = ContentScale.Fit)
                Column(Modifier.fillMaxWidth().weight(0.42f), horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center) {
                    Text("Todo listo para comenzar", color = Color(0xFF171D29),
                        fontSize = 25.sp, lineHeight = 31.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
                    Text("Tu dispositivo está sincronizado y configurado correctamente.",
                        Modifier.padding(top = 10.dp), color = Color(0xFF626875), fontSize = 16.sp,
                        lineHeight = 23.sp, textAlign = TextAlign.Center)
                }
            }
        }
    }
}

@Composable
private fun BeeHorizonDrawer(
    state: BeeDeviceRuntimeState,
    activeSection: String,
    timeTrackingView: String,
    onDismiss: () -> Unit,
    onTimeTracking: (String) -> Unit,
    onSupport: () -> Unit
) {
    var controlExpanded by rememberSaveable { mutableStateOf(false) }
    val canClockIn = state.grantedCapabilities.contains("time-tracking-connected.clock-in")
    val canClockOut = state.grantedCapabilities.contains("time-tracking-connected.clock-out")
    val canRead = state.grantedCapabilities.contains("time-tracking-connected.records.read")
    Box(Modifier.fillMaxSize().background(Color(0x5614161D)).clickable { onDismiss() }) {
        Column(
            Modifier.widthIn(max = 440.dp).fillMaxWidth(0.82f).fillMaxHeight()
                .background(Color.White, RoundedCornerShape(bottomEnd = 24.dp))
                .clickable { }
        ) {
            Column(
                Modifier.fillMaxWidth().weight(2f)
                    .background(Brush.linearGradient(listOf(HorizonPurpleDark, HorizonPurple)))
                    .padding(start = 28.dp, end = 22.dp, top = 32.dp, bottom = 18.dp)
                    .windowInsetsPadding(WindowInsets.safeDrawing)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    val initials = state.ownerName.trim().split(Regex("\\s+")).take(2)
                        .mapNotNull { it.firstOrNull()?.uppercaseChar() }.joinToString("").ifBlank { "??" }
                    Box(Modifier.size(54.dp).background(Color(0x2EFFFFFF), CircleShape)
                        .padding(2.dp).background(Color(0x1FFFFFFF), CircleShape),
                        contentAlignment = Alignment.Center) {
                        Text(initials, color = Color.White, fontSize = 16.sp, fontWeight = FontWeight.Bold)
                    }
                    Column(Modifier.padding(start = 18.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(state.ownerName.trim().ifBlank { "Desconocido" }, color = Color.White,
                            fontSize = 19.sp, fontWeight = FontWeight.Bold, maxLines = 1)
                        if (state.ownerEmail.isNotBlank()) {
                            Text(state.ownerEmail, color = Color(0xD9FFFFFF), fontSize = 12.sp, maxLines = 1)
                        }
                        Row(Modifier.background(Color(0x30FFFFFF), RoundedCornerShape(20.dp))
                            .padding(horizontal = 11.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                            Box(Modifier.size(8.dp).background(Color(0xFF47D49C), CircleShape))
                            Spacer(Modifier.width(8.dp))
                            Text("Sincronizado", color = Color.White, fontSize = 12.sp)
                        }
                    }
                }
                Row(Modifier.padding(top = 16.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Outlined.Devices, null, tint = Color.White, modifier = Modifier.size(20.dp))
                    Text("${state.deviceName} · Conectado", Modifier.padding(start = 10.dp),
                        color = Color.White, fontSize = 14.sp)
                }
            }
            Column(
                Modifier.fillMaxWidth().weight(6f).verticalScroll(rememberScrollState())
                    .padding(horizontal = 14.dp, vertical = 8.dp)
            ) {
                if (canClockIn || canClockOut || canRead) {
                    Row(
                        Modifier.fillMaxWidth().height(44.dp).clickable { controlExpanded = !controlExpanded }
                            .padding(horizontal = 13.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text("Control Horario", color = HorizonText, fontSize = 18.sp, fontWeight = FontWeight.SemiBold)
                        Icon(Icons.Outlined.ExpandMore, null, tint = Color(0xFF777D96),
                            modifier = Modifier.size(20.dp).rotate(if (controlExpanded) 180f else 0f))
                    }
                    if (controlExpanded) {
                        if (canClockIn || canClockOut) BeeHorizonMenuItem(
                            "Turno de Trabajo", Icons.Outlined.AccessTime,
                            activeSection == "time-tracking" && timeTrackingView == "clock"
                        ) { onTimeTracking("clock") }
                        if (canRead) BeeHorizonMenuItem(
                            "Consultar Historial", Icons.Outlined.CalendarMonth,
                            activeSection == "time-tracking" && timeTrackingView == "history"
                        ) { onTimeTracking("history") }
                    }
                }
                Spacer(Modifier.padding(top = 8.dp).fillMaxWidth().height(1.dp).background(Color(0xFFE8EAF2)))
            }
            Column(
                Modifier.fillMaxWidth().weight(2f).padding(horizontal = 14.dp, vertical = 5.dp),
                verticalArrangement = Arrangement.Bottom
            ) {
                Text("Cuenta y Soporte", Modifier.padding(start = 12.dp, bottom = 4.dp),
                    color = HorizonText, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                BeeHorizonMenuItem("Mi Perfil", Icons.Outlined.PersonOutline, false) {}
                BeeHorizonMenuItem("Ajustes de la aplicación", Icons.Outlined.Settings, false) {}
                // The current Angular menu hides the support entry unless the server enables it.
            }
        }
    }
}

@Composable
private fun BeeHorizonMenuItem(
    label: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    selected: Boolean,
    onClick: () -> Unit
) {
    Row(
        Modifier.fillMaxWidth().height(43.dp)
            .background(if (selected) Color(0x1A625BF6) else Color.Transparent, RoundedCornerShape(12.dp))
            .clickable(onClick = onClick).padding(horizontal = 14.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(icon, null, tint = if (selected) HorizonPurple else Color(0xFF777D96), modifier = Modifier.size(24.dp))
        Text(label, Modifier.padding(start = 13.dp), color = if (selected) HorizonPurple else HorizonText,
            fontSize = 15.sp, fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium)
    }
}

@Composable
private fun BeeCompactActiveScreen(
    state: BeeDeviceRuntimeState,
    activeSection: String,
    timeTrackingView: String,
    menuOpen: Boolean,
    onMenuOpen: () -> Unit,
    onMenuClose: () -> Unit,
    onHome: () -> Unit,
    onTimeTracking: (String) -> Unit,
    onRefresh: () -> Unit,
    timeTrackingState: BeeTimeTrackingState,
    timeTrackingCoordinator: BeeTimeTrackingCoordinator,
    onClock: (String) -> Unit,
    onOpenDetails: (BeeTimeTrackingSession) -> Unit,
    onRefreshTimeTracking: () -> Unit
) {
    val canClockIn = state.grantedCapabilities.contains("time-tracking-connected.clock-in")
    val canClockOut = state.grantedCapabilities.contains("time-tracking-connected.clock-out")
    val canRead = state.grantedCapabilities.contains("time-tracking-connected.records.read")
    Box(Modifier.fillMaxSize().background(Color(0xFFF1F2F4))) {
        Column(Modifier.fillMaxSize()) {
            Row(
                Modifier.fillMaxWidth().height(68.dp)
                    .background(Brush.linearGradient(listOf(Color(0xFF6D6BF0), Color(0xFF5A56E0))))
                    .padding(horizontal = 14.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Row(Modifier.size(34.dp).background(Color(0x24FFFFFF), RoundedCornerShape(13.dp))
                        .border(1.dp, Color(0x35FFFFFF), RoundedCornerShape(13.dp)),
                        horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
                        Column(verticalArrangement = Arrangement.spacedBy(2.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                            Row(horizontalArrangement = Arrangement.spacedBy(2.dp), verticalAlignment = Alignment.CenterVertically) {
                                Box(Modifier.size(width = 4.dp, height = 13.dp).background(Color.White, RoundedCornerShape(5.dp)))
                                Box(Modifier.size(width = 4.dp, height = 19.dp).background(Color.White, RoundedCornerShape(5.dp)))
                                Box(Modifier.size(width = 4.dp, height = 10.dp).background(Color.White, RoundedCornerShape(5.dp)))
                            }
                        }
                    }
                    Column(Modifier.padding(start = 12.dp)) {
                        Text("BEE PROJECTS", color = Color(0xAAFFFFFF), fontSize = 9.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = 2.sp)
                        Text("Devices", color = Color.White, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                    }
                }
                Row(Modifier.background(Color(0x2EFFFFFF), RoundedCornerShape(30.dp))
                    .border(1.dp, Color(0x35FFFFFF), RoundedCornerShape(30.dp))
                    .padding(horizontal = 10.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(7.dp).background(Color(0xFFA5F3D0), CircleShape))
                    Text(" SINCRONIZADO", Modifier.padding(start = 7.dp), color = Color.White, fontSize = 10.sp, fontWeight = FontWeight.SemiBold)
                }
            }
            if (activeSection == "home") {
                BeeCompactHome(state, Modifier.weight(1f))
            } else {
                BeeTimeTrackingScreen(timeTrackingView, state.grantedCapabilities, timeTrackingState, timeTrackingCoordinator,
                    onHome, Modifier.weight(1f), onClock, onOpenDetails, "bee-compact")
                Row(Modifier.fillMaxWidth().height(30.dp).background(Color.White).padding(horizontal = 16.dp),
                    verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Bee Devices", color = Color(0xFF858B98), fontSize = 10.sp)
                    Text("v${BuildConfig.VERSION_NAME}", color = Color(0xFF858B98), fontSize = 10.sp)
                }
            }
        }
        Box(Modifier.align(Alignment.BottomStart).padding(start = 18.dp, bottom = 18.dp)
            .size(58.dp).background(Brush.linearGradient(listOf(Color(0xFF7069FF), Color(0xFF514BD4))), RoundedCornerShape(19.dp))
            .clickable(onClick = onMenuOpen), contentAlignment = Alignment.Center) {
            Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
                repeat(3) { Box(Modifier.width(19.dp).height(2.dp).background(Color.White, RoundedCornerShape(3.dp))) }
            }
        }
        if (menuOpen) BeeCompactDrawer(
            canClockIn || canClockOut || canRead, canClockIn || canClockOut, canRead,
            activeSection, onDismiss = onMenuClose, onHome = onHome, onTimeTracking = onTimeTracking
        )
    }
}

@Composable
private fun BeeCompactHome(state: BeeDeviceRuntimeState, modifier: Modifier = Modifier) {
    Column(modifier.fillMaxSize().padding(start = 16.dp, end = 16.dp, top = 25.dp, bottom = 22.dp)) {
        androidx.compose.material3.Card(
            Modifier.fillMaxSize(),
            shape = RoundedCornerShape(20.dp),
            colors = androidx.compose.material3.CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(1.dp, Color(0xFFE6E9F2))
        ) {
            Column(Modifier.fillMaxSize().padding(25.dp)) {
                Text("ESPACIO DE TRABAJO", color = Color(0xFF7D83A0), fontSize = 10.sp,
                    letterSpacing = 1.6.sp, fontWeight = FontWeight.ExtraBold)
                Text(buildAnnotatedString {
                    append("Hola, ")
                    withStyle(SpanStyle(color = HorizonPurple)) {
                        append(state.ownerName.trim().ifBlank { "Desconocido" })
                    }
                }, Modifier.padding(top = 16.dp), color = Color(0xFF252943), fontSize = 36.sp,
                    lineHeight = 41.sp, fontWeight = FontWeight.ExtraBold)
                Text("Tu dispositivo ${state.deviceName} está conectado y listo para trabajar.",
                    Modifier.padding(top = 12.dp), color = Color(0xFF858BA1), fontSize = 13.sp, lineHeight = 20.sp)
                Row(Modifier.padding(top = 19.dp).background(Color(0xFFEFFBF7), RoundedCornerShape(30.dp))
                    .border(1.dp, Color(0xFFCCEFE5), RoundedCornerShape(30.dp))
                    .padding(horizontal = 12.dp, vertical = 9.dp), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(7.dp).background(Color(0xFF28AE8B), CircleShape))
                    Text(" CONECTADO A BEE CORE", Modifier.padding(start = 8.dp),
                        color = Color(0xFF237E6D), fontSize = 9.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = 0.4.sp)
                }
                Spacer(Modifier.weight(1f))
            }
        }
    }
}

@Composable
private fun BeeCompactDrawer(
    canShowTimeTracking: Boolean,
    canClock: Boolean,
    canRead: Boolean,
    activeSection: String,
    onDismiss: () -> Unit,
    onHome: () -> Unit,
    onTimeTracking: (String) -> Unit
) {
    var expanded by rememberSaveable { mutableStateOf(false) }
    BoxWithConstraints(Modifier.fillMaxSize()) {
        Box(Modifier.fillMaxSize().background(Color(0x8011142B)).clickable { onDismiss() })
        val panelHeight = (maxHeight * 0.54f).coerceIn(340.dp, 520.dp)
            .coerceAtMost(maxHeight * 0.70f).coerceAtLeast(340.dp)
        Column(
            Modifier.align(Alignment.BottomStart).padding(start = 16.dp, bottom = 18.dp)
                .widthIn(max = 440.dp).fillMaxWidth(0.88f).height(panelHeight)
                .background(Color.White, RoundedCornerShape(24.dp))
                .clickable { }.padding(horizontal = 22.dp, vertical = 18.dp)
        ) {
            Row(Modifier.fillMaxWidth().height(42.dp), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(38.dp).background(Color(0xFFF0EFFF), RoundedCornerShape(12.dp))
                    .clickable(onClick = onHome), contentAlignment = Alignment.Center) {
                    Icon(Icons.Outlined.Home, "Inicio", tint = HorizonPurple)
                }
                Box(Modifier.weight(1f), contentAlignment = Alignment.Center) {
                    Text("BEE DEVICES · MENÚ", color = Color(0xFF9297AA), fontSize = 9.sp,
                        letterSpacing = 1.5.sp, fontWeight = FontWeight.ExtraBold)
                }
                Box(Modifier.size(38.dp).background(Color(0xFFF0EFFF), RoundedCornerShape(12.dp))
                    .clickable(onClick = onDismiss), contentAlignment = Alignment.Center) {
                    Icon(Icons.Outlined.Close, "Cerrar menú", tint = HorizonPurple)
                }
            }
            Spacer(Modifier.height(26.dp))
            if (canShowTimeTracking) {
                Row(
                    Modifier.fillMaxWidth().height(52.dp)
                        .background(if (activeSection == "time-tracking" || expanded) Color(0xFFF0EFFF) else Color.Transparent, RoundedCornerShape(13.dp))
                        .clickable { expanded = !expanded }.padding(horizontal = 13.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("◷", color = HorizonPurple, fontSize = 20.sp)
                    Text("Control horario", Modifier.padding(start = 13.dp), color = Color(0xFF303550), fontSize = 14.sp)
                    Spacer(Modifier.weight(1f))
                    Text(if (expanded) "⌄" else "›", color = HorizonPurple, fontSize = 22.sp)
                }
                if (expanded) {
                    if (canClock) BeeCompactSubmenuItem("Entrada / salida") { onTimeTracking("clock") }
                    if (canRead) BeeCompactSubmenuItem("Consultar históricos") { onTimeTracking("history") }
                }
            }
        }
    }
}

@Composable
private fun BeeCompactSubmenuItem(label: String, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth().padding(start = 35.dp).height(44.dp)
        .clickable(onClick = onClick).padding(horizontal = 12.dp),
        verticalAlignment = Alignment.CenterVertically) {
        Text(label, color = Color(0xFF555B73), fontSize = 13.sp)
        Spacer(Modifier.weight(1f))
        Text("›", color = HorizonPurple, fontSize = 20.sp)
    }
}

@Composable
private fun BeeTimeTrackingPlaceholder(view: String, onHome: () -> Unit, onRefresh: () -> Unit, modifier: Modifier = Modifier) {
    Column(modifier.fillMaxSize().padding(18.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
            TextButton(onClick = onHome) { Text("← Inicio", color = HorizonPurple) }
            Text(if (view == "history") "HISTORIAL" else "CONTROL HORARIO", color = Color(0xFFAAA9B9), fontSize = 10.sp, letterSpacing = 1.3.sp)
        }
        androidx.compose.material3.Card(
            Modifier.fillMaxWidth().weight(1f),
            colors = androidx.compose.material3.CardDefaults.cardColors(containerColor = Color.White),
            shape = RoundedCornerShape(22.dp)
        ) {
            Column(Modifier.fillMaxSize().padding(22.dp), verticalArrangement = Arrangement.Center,
                horizontalAlignment = Alignment.CenterHorizontally) {
                Text("Control horario", color = HorizonText, fontSize = 24.sp, fontWeight = FontWeight.Bold)
                Text("La integración nativa de fichaje e historial es la siguiente fase de la migración.",
                    Modifier.padding(top = 12.dp), color = Color(0xFF777D96), fontSize = 14.sp, textAlign = TextAlign.Center)
                TextButton(onClick = onRefresh, modifier = Modifier.padding(top = 10.dp)) {
                    Text("Actualizar dispositivo", color = HorizonPurple)
                }
            }
        }
    }
}
