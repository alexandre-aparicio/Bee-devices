package net.beeprojects.devices

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.lifecycleScope
import com.google.android.gms.mlkit.codescanner.GmsBarcodeScannerOptions
import com.google.android.gms.mlkit.codescanner.GmsBarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import kotlinx.coroutines.launch
import net.beeprojects.devices.core.BeeCoreEndpoint
import net.beeprojects.devices.core.BeeCoreHttpClient
import net.beeprojects.devices.core.BeeDeviceCoordinator
import net.beeprojects.devices.core.BeeDeviceSessionManager
import net.beeprojects.devices.core.BeeTimeTrackingCoordinator
import net.beeprojects.devices.security.AndroidKeystoreSessionStore

class MainActivity : ComponentActivity() {
    private lateinit var endpoint: BeeCoreEndpoint
    private lateinit var coordinator: BeeDeviceCoordinator
    private lateinit var timeTracking: BeeTimeTrackingCoordinator
    private lateinit var sessions: BeeDeviceSessionManager
    private var scanError by mutableStateOf("")
    private var scanning by mutableStateOf(false)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        endpoint = BeeCoreEndpoint(BuildConfig.DEFAULT_API_URL, allowLoopbackHttp = BuildConfig.DEBUG)
        val transport = BeeCoreHttpClient(endpoint)
        sessions = BeeDeviceSessionManager(endpoint, transport, AndroidKeystoreSessionStore(applicationContext))
        coordinator = BeeDeviceCoordinator(sessions, transport, lifecycleScope)
        timeTracking = BeeTimeTrackingCoordinator(coordinator)

        setContent {
            val state by coordinator.state.collectAsStateWithLifecycle()
            BeeDeviceApp(
                state = state,
                defaultApiUrl = endpoint.value(),
                scanError = scanError,
                busy = scanning,
                onScan = ::scanAndPair,
                onApiUrlCommit = ::updateApiUrl,
                onSupport = { scanError = "Para recibir asistencia, contacta con el administrador de tu organización." },
                onRefresh = { lifecycleScope.launch { coordinator.refresh() } },
                timeTracking = timeTracking
            )
        }
        lifecycleScope.launch { coordinator.restore() }
    }

    override fun onResume() {
        super.onResume()
        if (::coordinator.isInitialized && coordinator.state.value.status == "active") {
            lifecycleScope.launch { coordinator.refresh() }
        }
    }

    private fun updateApiUrl(value: String): String? {
        return try {
            endpoint.update(value, hasSession = sessions.session != null)
            scanError = ""
            null
        } catch (error: Exception) {
            scanError = error.message ?: "La dirección API no es válida."
            scanError
        }
    }

    private fun scanAndPair(deviceName: String) {
        if (deviceName.isBlank()) {
            scanError = "Introduce un nombre para continuar."
            return
        }
        scanError = ""
        scanning = true
        val options = GmsBarcodeScannerOptions.Builder()
            .setBarcodeFormats(Barcode.FORMAT_QR_CODE)
            .build()
        GmsBarcodeScanning.getClient(this, options).startScan()
            .addOnSuccessListener { barcode ->
                val rawValue = barcode.rawValue
                if (rawValue.isNullOrBlank()) {
                    scanning = false
                    scanError = "No se ha leído ningún código QR."
                } else {
                    lifecycleScope.launch {
                        val result = coordinator.pair(rawValue, deviceName)
                        scanning = false
                        if (result.status == "pending") coordinator.startApprovalPolling()
                        else scanError = result.error
                    }
                }
            }
            .addOnCanceledListener { scanning = false }
            .addOnFailureListener { error ->
                scanning = false
                scanError = error.message ?: "No se pudo iniciar el lector QR."
            }
    }

    override fun onDestroy() {
        if (::coordinator.isInitialized) {
            coordinator.stopApprovalPolling()
            coordinator.stopHeartbeatLoop()
        }
        super.onDestroy()
    }
}
