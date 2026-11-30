import { DEFAULT_DEVICE_TEMPLATE_ID, DEVICE_TEMPLATES, type DeviceTemplateDefinition, type DeviceTemplateId } from "./template.types";

export { DEFAULT_DEVICE_TEMPLATE_ID, DEVICE_TEMPLATES, type DeviceTemplateDefinition, type DeviceTemplateId, type DevicePresentationState, type DeviceTemplateContext, type DeviceConnectionStatus } from "./template.types";

const TEMPLATE_ALIASES: Record<string, DeviceTemplateId> = {
  "menu-top": "bee-horizon",
  "menu-bottom": "bee-compact",
  "bee-horizon": "bee-horizon",
  "bee-compact": "bee-compact"
};

/** Resuelve IDs actuales y antiguos; cualquier valor desconocido usa Bee Horizon. */
export function resolveDeviceTemplate(templateId?: string | null): DeviceTemplateDefinition {
  const id = templateId ? TEMPLATE_ALIASES[templateId] : undefined;
  return DEVICE_TEMPLATES[id ?? DEFAULT_DEVICE_TEMPLATE_ID];
}
