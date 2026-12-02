package net.beeprojects.devices.templates

import androidx.compose.runtime.Composable
import net.beeprojects.devices.core.BeeDeviceRuntimeState

/**
 * Presentation boundary for native templates. The engine receives only a
 * read-only runtime snapshot and composable slots; it never receives sessions,
 * credentials, transports or permission-granting operations.
 */
interface BeeMobileTemplate {
    val descriptor: BeeTemplateDescriptor

    @Composable
    fun Content(
        state: BeeDeviceRuntimeState,
        connectionContent: @Composable () -> Unit,
        pendingContent: @Composable () -> Unit,
        activeContent: @Composable () -> Unit
    )
}

private abstract class BeeBaseMobileTemplate : BeeMobileTemplate {
    @Composable
    override fun Content(
        state: BeeDeviceRuntimeState,
        connectionContent: @Composable () -> Unit,
        pendingContent: @Composable () -> Unit,
        activeContent: @Composable () -> Unit
    ) {
        when (state.status) {
            "pending" -> pendingContent()
            "active" -> activeContent()
            else -> connectionContent()
        }
    }
}

private object BeeHorizonMobileTemplate : BeeBaseMobileTemplate() {
    override val descriptor = BeeTemplateRegistry.resolve("bee-horizon")
}

private object BeeCompactMobileTemplate : BeeBaseMobileTemplate() {
    override val descriptor = BeeTemplateRegistry.resolve("bee-compact")
}

object BeeTemplateEngine {
    fun resolve(templateId: String?): BeeMobileTemplate {
        val descriptor = BeeTemplateRegistry.resolve(templateId)
        return when (descriptor.id) {
            "bee-compact" -> BeeCompactMobileTemplate
            else -> BeeHorizonMobileTemplate
        }
    }
}
