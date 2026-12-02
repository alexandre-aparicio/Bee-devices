package net.beeprojects.devices.templates

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class BeeTemplateRegistryTest {
    @Test fun bothTemplatesCoverAllLifecycleStates() {
        BeeTemplateRegistry.supportedIds().forEach { id ->
            assertTrue(BeeTemplateRegistry.resolve(id).supportsAllLifecycleStates())
        }
    }

    @Test fun unknownTemplateFallsBackToHorizon() {
        assertEquals(BeeTemplateRegistry.DEFAULT_TEMPLATE_ID,
            BeeTemplateRegistry.resolve("unknown-template").id)
    }

    @Test fun legacyIdsResolveToTheSameTemplatesAsAngular() {
        assertEquals("bee-horizon", BeeTemplateRegistry.resolve("menu-top").id)
        assertEquals("bee-compact", BeeTemplateRegistry.resolve("menu-bottom").id)
    }

    @Test fun composeEngineSelectsBothTemplatesAndFallsBackSafely() {
        assertEquals("bee-horizon", BeeTemplateEngine.resolve(null).descriptor.id)
        assertEquals("bee-horizon", BeeTemplateEngine.resolve("unknown").descriptor.id)
        assertEquals("bee-compact", BeeTemplateEngine.resolve("bee-compact").descriptor.id)
        assertEquals("bee-compact", BeeTemplateEngine.resolve("menu-bottom").descriptor.id)
    }

    @Test fun horizonAndCompactKeepTheirMenuAndHomeComposition() {
        val horizon = BeeTemplateRegistry.resolve("bee-horizon")
        assertEquals(BeeMenuPosition.TOP, horizon.menuPosition)
        assertEquals(BeeMenuPresentation.FULLSCREEN, horizon.menuPresentation)
        assertEquals(BeeHomeComposition.HERO_CARDS, horizon.homeComposition)

        val compact = BeeTemplateRegistry.resolve("bee-compact")
        assertEquals(BeeMenuPosition.BOTTOM, compact.menuPosition)
        assertEquals(BeeMenuPresentation.HALF_SCREEN, compact.menuPresentation)
        assertEquals(BeeHomeComposition.COMPACT_LIST, compact.homeComposition)
    }
}
