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
    @Test fun selectionIsIndependentFromLifecycleState() {
        val template = BeeTemplateRegistry.resolve("bee-compact")
        assertEquals("bee-compact", template.id)
        assertEquals(BeeDeviceUiState.entries.toSet(), template.supportedStates)
    }
}
