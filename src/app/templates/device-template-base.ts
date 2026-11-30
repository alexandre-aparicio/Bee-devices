import { Directive, EventEmitter, Input, Output } from "@angular/core";
import type { DeviceTemplateContext } from "./template.types";

@Directive()
export abstract class DeviceTemplateBase {
  @Input({ required: true }) context!: DeviceTemplateContext;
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

  get canShowTimeTracking(): boolean {
    return this.context.capabilities.some(permission => [
      "time-tracking-connected.clock-in",
      "time-tracking-connected.clock-out",
      "time-tracking-connected.records.read"
    ].includes(permission));
  }

  get canClockIn(): boolean { return this.context.capabilities.includes("time-tracking-connected.clock-in"); }
  get canClockOut(): boolean { return this.context.capabilities.includes("time-tracking-connected.clock-out"); }
  get canRead(): boolean { return this.context.capabilities.includes("time-tracking-connected.records.read"); }

  selectHome(): void {
    this.activeSectionChange.emit("home");
    this.menuOpenChange.emit(false);
  }

  requestRefresh(): void {
    this.menuOpenChange.emit(false);
    this.refreshRequested.emit();
  }

  openTimeTracking(view: "clock" | "history"): void {
    if (view === "clock" && !this.canClockIn && !this.canClockOut) return;
    if (view === "history" && !this.canRead) return;
    this.timeTrackingViewChange.emit(view);
    this.activeSectionChange.emit("time-tracking");
    this.menuOpenChange.emit(false);
  }

  capabilityLabel(id: string): string {
    return this.context.permissions.find(permission => permission.key === id)?.label ?? id;
  }
}
