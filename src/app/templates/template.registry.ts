import { DEVICE_TEMPLATES, type DeviceTemplateDefinition, type DeviceTemplateId } from "./template.types";

export { DEVICE_TEMPLATES, type DeviceTemplateDefinition, type DeviceTemplateId };

/** Resuelve siempre a una plantilla empaquetada; un ID vacío o desconocido usa la primera. */
export function resolveDeviceTemplate(templateId?: string | null): DeviceTemplateDefinition {
  const id = templateId === "menu-bottom" ? "menu-bottom" : "menu-top";
  return DEVICE_TEMPLATES[id];
}
