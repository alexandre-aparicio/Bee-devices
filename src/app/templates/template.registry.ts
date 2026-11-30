import { DEVICE_TEMPLATES, type DeviceTemplateDefinition, type DeviceTemplateId } from "./template.types";

export { DEVICE_TEMPLATES, type DeviceTemplateDefinition, type DeviceTemplateId };

const TEMPLATE_ALIASES: Record<string, DeviceTemplateId> = {
  "menu-top": "bee-horizon",
  "menu-bottom": "bee-compact",
  "bee-horizon": "bee-horizon",
  "bee-compact": "bee-compact"
};

/** Resuelve IDs actuales y antiguos; cualquier valor desconocido usa Bee Horizon. */
export function resolveDeviceTemplate(templateId?: string | null): DeviceTemplateDefinition {
  const id = templateId ? TEMPLATE_ALIASES[templateId] : undefined;
  return DEVICE_TEMPLATES[id ?? "bee-horizon"];
}
