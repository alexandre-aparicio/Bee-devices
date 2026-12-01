import { CommonModule } from "@angular/common";
import { Component, ViewEncapsulation } from "@angular/core";
import { TimeTrackingComponent } from "../../time-tracking.component";
import { DeviceTemplateBase } from "../device-template-base";
import { APP_VERSION } from "../../build-info";
import { ConnectionPageComponent } from "../../connection/connection-page/connection-page.component";
import { SynchronizationPageComponent } from "../../connection/synchronization-page/synchronization-page.component";
import { WaitingConfirmationPageComponent } from "../../connection/waiting-confirmation-page/waiting-confirmation-page.component";
import { BeeHorizonMenuComponent } from "./menu/bee-horizon-menu.component";
import { BeePageHeaderComponent } from "../../shared/layout/page-header/bee-page-header.component";
import { BeeCardComponent } from "../../shared/ui/bee-card.component";



@Component({
 selector: "bee-horizon-template", standalone: true, imports: [CommonModule, TimeTrackingComponent, BeeHorizonMenuComponent, BeePageHeaderComponent, BeeCardComponent, SynchronizationPageComponent, WaitingConfirmationPageComponent, ConnectionPageComponent], encapsulation: ViewEncapsulation.None,
 styleUrl: "./bee-horizon-template.css",
 templateUrl: "./bee-horizon-template.component.html",
})
export class BeeHorizonTemplateComponent extends DeviceTemplateBase {
 readonly appVersion = APP_VERSION;
 showSupportInformation(): void { this.menuOpenChange.emit(false); this.supportRequested.emit(); }
 get todayLabel(): string { return new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()); }
 get initials(): string { const name=this.context.device?.name || this.deviceName || "Bee"; return name.trim().split(/\s+/).slice(0,2).map(part=>part.charAt(0).toUpperCase()).join("") || "B"; }
}
