import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Input, Output, ViewEncapsulation } from "@angular/core";
import { BeeHorizonIconComponent } from "./bee-horizon-icon.component";

@Component({
  selector: "bee-horizon-menu",
  standalone: true,
  imports: [CommonModule, BeeHorizonIconComponent],
  encapsulation: ViewEncapsulation.None,
  styleUrl: "./bee-horizon-menu.component.css",
  template: `
    <button class="horizon-menu-trigger" type="button" (click)="menuOpenChange.emit(true)" aria-label="Abrir menú"><span></span><span></span><span></span></button>
    <div class="horizon-backdrop" *ngIf="menuOpen" (click)="menuOpenChange.emit(false)">
      <nav class="horizon-menu" aria-label="Menú principal" (click)="$event.stopPropagation()">
        <section class="horizon-menu-profile">
          <div class="horizon-profile-row">
            <div class="horizon-avatar" aria-hidden="true">{{ownerInitials}}</div>
            <div class="horizon-profile-copy">
              <strong>{{ownerName?.trim() || 'Desconocido'}}</strong>
              <span class="horizon-sync-pill"><i></i>Sincronizado con Bee Core</span>
            </div>
          </div>
          <div class="horizon-device-line">
            <bee-horizon-icon name="device" [size]="20"/>
            <span>{{deviceName}} · Conectado</span>
          </div>
        </section>
        <div class="horizon-menu-content">
          <button class="horizon-section-toggle" type="button" (click)="toggleControlMenu()" [attr.aria-expanded]="controlMenuExpanded">
            <span>Control Horario</span><bee-horizon-icon name="chevron-down" [size]="20" [class]="controlMenuExpanded ? 'expanded' : ''"/>
          </button>
          <div class="horizon-menu-subitems" *ngIf="controlMenuExpanded">
            <button class="horizon-menu-item" [class.selected]="activeSection === 'time-tracking' && timeTrackingView === 'clock'" type="button" (click)="timeTrackingSelected.emit('clock')" [disabled]="!canClockIn && !canClockOut">
              <bee-horizon-icon name="home" [size]="24"/> <span>Inicio / Fichar</span>
            </button>
            <button class="horizon-menu-item" [class.selected]="activeSection === 'time-tracking' && timeTrackingView === 'history'" type="button" (click)="timeTrackingSelected.emit('history')" [disabled]="!canRead">
              <bee-horizon-icon name="calendar" [size]="24"/> <span>Jornadas e Historial</span>
            </button>
            <button class="horizon-menu-item" type="button" aria-label="Incidencias y Solicitudes">
              <bee-horizon-icon name="alert-circle" [size]="24"/> <span>Incidencias y Solicitudes</span>
            </button>
          </div>
          <div class="horizon-menu-divider"></div>
          <div class="horizon-account-section">
            <h2>Cuenta y Soporte</h2>
            <button class="horizon-menu-item" type="button">
              <bee-horizon-icon name="user-circle" [size]="24"/> <span>Mi Perfil</span>
            </button>
            <button class="horizon-menu-item" type="button">
              <bee-horizon-icon name="settings" [size]="24"/> <span>Ajustes de la aplicación</span>
            </button>
            <button class="horizon-menu-item" type="button" (click)="supportRequested.emit()">
              <bee-horizon-icon name="help-circle" [size]="24"/> <span>Ayuda y Centro de Soporte</span>
            </button>
          </div>
          <div class="horizon-menu-spacer"></div>
          <div class="horizon-menu-divider horizon-logout-divider"></div>
          <button class="horizon-logout" type="button">
            <bee-horizon-icon name="logout" [size]="24"/> <span>Cerrar sesión</span>
          </button>
          <p class="horizon-menu-version">Bee Devices v{{appVersion}} · Bee Core Connected</p>
        </div>
      </nav>
    </div>
  `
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

  @Output() menuOpenChange = new EventEmitter<boolean>();
  @Output() homeSelected = new EventEmitter<void>();
  @Output() timeTrackingSelected = new EventEmitter<"clock" | "history">();
  @Output() supportRequested = new EventEmitter<void>();

  controlMenuExpanded = true;

  get ownerInitials(): string {
    const name = this.ownerName?.trim() || "";
    if (!name) return "??";
    return name.split(/\\s+/).slice(0, 2).map(part => part.charAt(0).toUpperCase()).join("");
  }

  toggleControlMenu(): void {
    this.controlMenuExpanded = !this.controlMenuExpanded;
  }
}
