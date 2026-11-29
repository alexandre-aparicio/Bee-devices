export type DeviceTemplateId = "menu-top" | "menu-bottom";

export interface DeviceTemplateDefinition {
  id: DeviceTemplateId;
  name: string;
  description: string;
  menuPosition: "top" | "bottom";
  menuPresentation: "fullscreen" | "half-screen";
  homeComposition: "hero-cards" | "compact-list";
}

/** Catálogo compilado dentro del APK. Bee Core solo asigna un identificador. */
export const DEVICE_TEMPLATES: Record<DeviceTemplateId, DeviceTemplateDefinition> = {
  "menu-top": {
    id: "menu-top",
    name: "Menu Top",
    description: "Navegación a pantalla completa desde la parte superior.",
    menuPosition: "top",
    menuPresentation: "fullscreen",
    homeComposition: "hero-cards"
  },
  "menu-bottom": {
    id: "menu-bottom",
    name: "Menu Bottom",
    description: "Navegación compacta desde la esquina inferior izquierda.",
    menuPosition: "bottom",
    menuPresentation: "half-screen",
    homeComposition: "compact-list"
  }
};
