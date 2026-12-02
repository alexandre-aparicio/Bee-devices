package net.beeprojects.devices.templates

/** Template selection and device lifecycle state are independent dimensions. */
enum class BeeDeviceUiState { CONNECTION, PENDING, ACTIVE }

data class BeeTemplateDescriptor(
    val id: String,
    val displayName: String,
    val supportedStates: Set<BeeDeviceUiState>
) {
    fun supportsAllLifecycleStates(): Boolean =
        supportedStates.containsAll(BeeDeviceUiState.entries.toSet())
}

/**
 * Presentation metadata only. Templates will receive read-only presentation data
 * and callbacks; credentials, HTTP clients and permission authority stay in Core.
 */
object BeeTemplateRegistry {
    const val DEFAULT_TEMPLATE_ID = "bee-horizon"
    private val allStates = BeeDeviceUiState.entries.toSet()
    private val templates = listOf(
        BeeTemplateDescriptor("bee-horizon", "Bee Horizon", allStates),
        BeeTemplateDescriptor("bee-compact", "Bee Compact", allStates)
    ).associateBy { it.id }

    fun resolve(serverTemplateId: String?): BeeTemplateDescriptor {
        val candidate = templates[serverTemplateId?.trim()?.lowercase()]
        return candidate?.takeIf { it.supportsAllLifecycleStates() }
            ?: templates.getValue(DEFAULT_TEMPLATE_ID)
    }

    fun supportedIds(): Set<String> = templates.keys
}
