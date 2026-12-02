package net.beeprojects.devices.templates

/** Template selection and device lifecycle state are independent dimensions. */
enum class BeeDeviceUiState { CONNECTION, PENDING, ACTIVE }
enum class BeeMenuPosition { TOP, BOTTOM }
enum class BeeMenuPresentation { FULLSCREEN, HALF_SCREEN }
enum class BeeHomeComposition { HERO_CARDS, COMPACT_LIST }

data class BeeTemplateDescriptor(
    val id: String,
    val displayName: String,
    val menuPosition: BeeMenuPosition,
    val menuPresentation: BeeMenuPresentation,
    val homeComposition: BeeHomeComposition,
    val supportedStates: Set<BeeDeviceUiState>
) {
    fun supportsAllLifecycleStates(): Boolean =
        supportedStates.containsAll(BeeDeviceUiState.entries.toSet())
}

/**
 * Mirrors Bee Devices' Angular template registry. Templates receive only
 * read-only presentation data and callbacks, never credentials or API clients.
 */
object BeeTemplateRegistry {
    const val DEFAULT_TEMPLATE_ID = "bee-horizon"
    private val allStates = BeeDeviceUiState.entries.toSet()
    private val templates = listOf(
        BeeTemplateDescriptor(
            id = "bee-horizon",
            displayName = "Bee Horizon",
            menuPosition = BeeMenuPosition.TOP,
            menuPresentation = BeeMenuPresentation.FULLSCREEN,
            homeComposition = BeeHomeComposition.HERO_CARDS,
            supportedStates = allStates
        ),
        BeeTemplateDescriptor(
            id = "bee-compact",
            displayName = "Bee Compact",
            menuPosition = BeeMenuPosition.BOTTOM,
            menuPresentation = BeeMenuPresentation.HALF_SCREEN,
            homeComposition = BeeHomeComposition.COMPACT_LIST,
            supportedStates = allStates
        )
    ).associateBy { it.id }

    private val aliases = mapOf(
        "menu-top" to "bee-horizon",
        "menu-bottom" to "bee-compact"
    )

    fun resolve(serverTemplateId: String?): BeeTemplateDescriptor {
        val normalized = serverTemplateId?.trim()?.lowercase()
        val resolvedId = aliases[normalized] ?: normalized
        val candidate = templates[resolvedId]
        return candidate?.takeIf { it.supportsAllLifecycleStates() }
            ?: templates.getValue(DEFAULT_TEMPLATE_ID)
    }

    fun supportedIds(): Set<String> = templates.keys
}
