import { Directive, EventEmitter, Input, Output } from "@angular/core";
import { ConnectedDevicesClient } from "../connected-devices.client";

@Directive()
export abstract class DeviceTemplateBase {
  @Input({ required: true }) client!: ConnectedDevicesClient;
  @Input() busy = false;
  @Input() deviceName = "Dispositivo";
  @Input() activeSection: "home" | "time-tracking" = "home";
  @Input() timeTrackingView: "clock" | "history" = "clock";
  @Input() menuOpen = false;
  @Output() activeSectionChange = new EventEmitter<"home" | "time-tracking">();
  @Output() timeTrackingViewChange = new EventEmitter<"clock" | "history">();
  @Output() menuOpenChange = new EventEmitter<boolean>();
  @Output() refreshRequested = new EventEmitter<void>();
  get canShowTimeTracking(): boolean { return this.client.capabilities.some(p => ["time-tracking-connected.clock-in","time-tracking-connected.clock-out","time-tracking-connected.records.read"].includes(p)); }
  get canClockIn(): boolean { return this.client.capabilities.includes("time-tracking-connected.clock-in"); }
  get canClockOut(): boolean { return this.client.capabilities.includes("time-tracking-connected.clock-out"); }
  get canRead(): boolean { return this.client.capabilities.includes("time-tracking-connected.records.read"); }
  selectHome(): void { this.activeSectionChange.emit("home"); this.menuOpenChange.emit(false); }
  requestRefresh(): void { this.menuOpenChange.emit(false); this.refreshRequested.emit(); }
  openTimeTracking(view: "clock" | "history"): void {
    if (view === "clock" && !this.canClockIn && !this.canClockOut) return;
    if (view === "history" && !this.canRead) return;
    this.timeTrackingViewChange.emit(view); this.activeSectionChange.emit("time-tracking"); this.menuOpenChange.emit(false);
  }
  capabilityLabel(id: string): string { return this.client.permissionLabel(id); }
}
