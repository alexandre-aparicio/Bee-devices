import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Input, Output, ViewEncapsulation } from "@angular/core";
import { BeeHorizonIconComponent } from "../bee-horizon-icon.component";

@Component({
  selector: "bee-horizon-menu",
  standalone: true,
  imports: [CommonModule, BeeHorizonIconComponent],
  encapsulation: ViewEncapsulation.None,
  templateUrl: "./bee-horizon-menu.component.html",
  styleUrl: "./bee-horizon-menu.component.css",
})
export class BeeHorizonMenuComponent {
  @Input() menuOpen = false;
  @Input() ownerName = "Desconocido";
  @Input() deviceName = "Dispositivo";
  @Input() appVersion = "";
  @Input() activeSection: "home" | "time-tracking" = "home";
  @Input() timeTrackingView: "clock" | "history" = "clock";
  @Input() canClockIn = false;
  @Input() canClockOut = false;
  @Input() canRead = false;
  @Input() canManageIncidents = false;
  @Input() canOpenSupport = false;
  @Input() canLogout = false;

  @Output() menuOpenChange = new EventEmitter<boolean>();
  @Output() timeTrackingSelected = new EventEmitter<"clock" | "history">();
  @Output() supportRequested = new EventEmitter<void>();

  controlMenuExpanded = true;

  get ownerInitials(): string {
    const name = this.ownerName?.trim() || "";
    if (!name) return "??";
    return name.split(/\s+/).slice(0, 2).map(part => part.charAt(0).toUpperCase()).join("");
  }

  get clockActionLabel(): string {
    if (this.canClockIn && this.canClockOut) return "Empezar turno / Finalizar turno";
    return this.canClockIn ? "Empezar turno" : "Finalizar turno";
  }

  toggleControlMenu(): void {
    this.controlMenuExpanded = !this.controlMenuExpanded;
  }
}
