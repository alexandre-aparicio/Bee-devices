export type DeviceTemplateId = "bee-horizon" | "bee-compact";

export type LegacyDeviceTemplateId = "menu-top" | "menu-bottom";

export interface DeviceTemplateDefinition {
  id: DeviceTemplateId;
  name: string;
  description: string;
  menuPosition: "top" | "bottom";
  menuPresentation: "fullscreen" | "half-screen";
  homeComposition: "hero-cards" | "compact-list";
  component: "bee-horizon-template" | "bee-compact-template";
}

/** Plantillas compiladas en el APK. La posición del menú es una propiedad, no el nombre. */
export const DEVICE_TEMPLATES: Record<DeviceTemplateId, DeviceTemplateDefinition> = {
  "bee-horizon": {
    id: "bee-horizon",
    name: "Bee Horizon",
    description: "Experiencia amplia con navegación superior a pantalla completa.",
    menuPosition: "top",
    menuPresentation: "fullscreen",
    homeComposition: "hero-cards",
    component: "bee-horizon-template"
  },
  "bee-compact": {
    id: "bee-compact",
    name: "Bee Compact",
    description: "Experiencia compacta con navegación desde la parte inferior.",
    menuPosition: "bottom",
    menuPresentation: "half-screen",
    homeComposition: "compact-list",
    component: "bee-compact-template"
  }
};
