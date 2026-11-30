export type DeviceTemplateId = "bee-horizon" | "bee-compact";
export const DEFAULT_DEVICE_TEMPLATE_ID: DeviceTemplateId = "bee-horizon";
export type LegacyDeviceTemplateId = "menu-top" | "menu-bottom";
export type DevicePresentationState = "connection" | "pending" | "active";
export type DeviceConnectionStatus = "unpaired" | "pending" | "active";

/**
 * Read-only presentation data. Templates never receive the connected-device
 * client, credentials, or API methods.
 */
export interface DeviceTemplateContext {
  status: DeviceConnectionStatus;
  device: { name?: string } | null;
  pendingDeviceId: string;
  ownerSummary: { name: string; email: string } | null;
  capabilities: readonly string[];
  permissions: ReadonlyArray<{ key: string; label: string }>;
}

export interface DeviceTemplateDefinition {
  id: DeviceTemplateId;
  name: string;
  description: string;
  menuPosition: "top" | "bottom";
  menuPresentation: "fullscreen" | "half-screen";
  homeComposition: "hero-cards" | "compact-list";
  component: "bee-horizon-template" | "bee-compact-template";
  /** Every installed template must present all connection lifecycle states. */
  states: readonly DevicePresentationState[];
}

const REQUIRED_TEMPLATE_STATES: readonly DevicePresentationState[] = ["connection", "pending", "active"];

/** Plantillas compiladas en el APK. La posición del menú es una propiedad, no el nombre. */
export const DEVICE_TEMPLATES: Record<DeviceTemplateId, DeviceTemplateDefinition> = {
  "bee-horizon": {
    id: "bee-horizon",
    name: "Bee Horizon",
    description: "Experiencia amplia con navegación superior a pantalla completa.",
    menuPosition: "top",
    menuPresentation: "fullscreen",
    homeComposition: "hero-cards",
    component: "bee-horizon-template",
    states: REQUIRED_TEMPLATE_STATES
  },
  "bee-compact": {
    id: "bee-compact",
    name: "Bee Compact",
    description: "Experiencia compacta con navegación desde la parte inferior.",
    menuPosition: "bottom",
    menuPresentation: "half-screen",
    homeComposition: "compact-list",
    component: "bee-compact-template",
    states: REQUIRED_TEMPLATE_STATES
  }
};
