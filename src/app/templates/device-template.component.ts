import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Input, Output } from "@angular/core";
import { ConnectedDevicesClient } from "../connected-devices.client";
import type { DeviceTemplateId } from "./template.types";
import { BeeHorizonTemplateComponent } from "./bee-horizon/bee-horizon-template.component";
import { BeeCompactTemplateComponent } from "./bee-compact/bee-compact-template.component";

@Component({
  selector: "bee-device-template",
  standalone: true,
  imports: [CommonModule, BeeHorizonTemplateComponent, BeeCompactTemplateComponent],
  template: `
    <bee-compact-template
      *ngIf="templateId === compactId"
      [client]="client"
      [busy]="busy"
      [deviceName]="deviceName"
      [apiUrl]="apiUrl"
      [pairingOpen]="pairingOpen"
      [error]="error"
      [pendingUserLabel]="pendingUserLabel"
      [pendingUserEmail]="pendingUserEmail"
      [pendingRequestedAt]="pendingRequestedAt"
      [checkingApproval]="checkingApproval"
      [activeSection]="activeSection"
      [timeTrackingView]="timeTrackingView"
      [menuOpen]="menuOpen"
      (pairingRequested)="pairingRequested.emit()"
      (pairingCloseRequested)="pairingCloseRequested.emit()"
      (deviceNameChange)="deviceNameChange.emit($event)"
      (apiUrlChange)="apiUrlChange.emit($event)"
      (apiUrlCommit)="apiUrlCommit.emit()"
      (scanRequested)="scanRequested.emit()"
      (approvalCheckRequested)="approvalCheckRequested.emit()"
      (supportRequested)="supportRequested.emit()"
      (activeSectionChange)="activeSectionChange.emit($event)"
      (timeTrackingViewChange)="timeTrackingViewChange.emit($event)"
      (menuOpenChange)="menuOpenChange.emit($event)"
      (refreshRequested)="refreshRequested.emit()"
      (unlinkRequested)="unlinkRequested.emit()">
    </bee-compact-template>

    <bee-horizon-template
      *ngIf="templateId !== compactId"
      [client]="client"
      [busy]="busy"
      [deviceName]="deviceName"
      [apiUrl]="apiUrl"
      [pairingOpen]="pairingOpen"
      [error]="error"
      [pendingUserLabel]="pendingUserLabel"
      [pendingUserEmail]="pendingUserEmail"
      [pendingRequestedAt]="pendingRequestedAt"
      [checkingApproval]="checkingApproval"
      [activeSection]="activeSection"
      [timeTrackingView]="timeTrackingView"
      [menuOpen]="menuOpen"
      (pairingRequested)="pairingRequested.emit()"
      (pairingCloseRequested)="pairingCloseRequested.emit()"
      (deviceNameChange)="deviceNameChange.emit($event)"
      (apiUrlChange)="apiUrlChange.emit($event)"
      (apiUrlCommit)="apiUrlCommit.emit()"
      (scanRequested)="scanRequested.emit()"
      (approvalCheckRequested)="approvalCheckRequested.emit()"
      (supportRequested)="supportRequested.emit()"
      (activeSectionChange)="activeSectionChange.emit($event)"
      (timeTrackingViewChange)="timeTrackingViewChange.emit($event)"
      (menuOpenChange)="menuOpenChange.emit($event)"
      (refreshRequested)="refreshRequested.emit()"
      (unlinkRequested)="unlinkRequested.emit()">
    </bee-horizon-template>
  `
})
export class DeviceTemplateComponent {
  readonly compactId: DeviceTemplateId = "bee-compact";

  @Input({ required: true }) templateId: DeviceTemplateId = "bee-horizon";
  @Input({ required: true }) client!: ConnectedDevicesClient;
  @Input() busy = false;
  @Input() deviceName = "Dispositivo";
  @Input() apiUrl = "";
  @Input() pairingOpen = false;
  @Input() error = "";
  @Input() pendingUserLabel = "Desconocido";
  @Input() pendingUserEmail = "Desconocido";
  @Input() pendingRequestedAt = "";
  @Input() checkingApproval = false;
  @Input() activeSection: "home" | "time-tracking" = "home";
  @Input() timeTrackingView: "clock" | "history" = "clock";
  @Input() menuOpen = false;

  @Output() pairingRequested = new EventEmitter<void>();
  @Output() pairingCloseRequested = new EventEmitter<void>();
  @Output() deviceNameChange = new EventEmitter<string>();
  @Output() apiUrlChange = new EventEmitter<string>();
  @Output() apiUrlCommit = new EventEmitter<void>();
  @Output() scanRequested = new EventEmitter<void>();
  @Output() approvalCheckRequested = new EventEmitter<void>();
  @Output() supportRequested = new EventEmitter<void>();
  @Output() activeSectionChange = new EventEmitter<"home" | "time-tracking">();
  @Output() timeTrackingViewChange = new EventEmitter<"clock" | "history">();
  @Output() menuOpenChange = new EventEmitter<boolean>();
  @Output() refreshRequested = new EventEmitter<void>();
  @Output() unlinkRequested = new EventEmitter<void>();
}
