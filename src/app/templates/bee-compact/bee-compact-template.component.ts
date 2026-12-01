import { CommonModule } from "@angular/common";
import { Component, ViewEncapsulation } from "@angular/core";
import { TimeTrackingComponent } from "../../time-tracking.component";
import { DeviceTemplateBase } from "../device-template-base";
import { ConnectionPageComponent } from "../../connection/connection-page/connection-page.component";
import { SynchronizationPageComponent } from "../../connection/synchronization-page/synchronization-page.component";
import { WaitingConfirmationPageComponent } from "../../connection/waiting-confirmation-page/waiting-confirmation-page.component";
import { BeeCompactMenuComponent } from "./bee-compact-menu.component";
import { BeeCompactHeaderComponent } from "./header/bee-compact-header.component";
import { BeeCompactHomeComponent } from "./home/bee-compact-home.component";
import { APP_VERSION } from "../../build-info";

@Component({
  selector: "bee-compact-template",
  standalone: true,
  imports: [CommonModule, TimeTrackingComponent, BeeCompactMenuComponent, BeeCompactHeaderComponent, BeeCompactHomeComponent, SynchronizationPageComponent, WaitingConfirmationPageComponent, ConnectionPageComponent],
  encapsulation: ViewEncapsulation.None,
  styleUrl: "./bee-compact-template.css",
  templateUrl: "./bee-compact-template.component.html"
})
export class BeeCompactTemplateComponent extends DeviceTemplateBase {
  readonly appVersion = APP_VERSION;
}
