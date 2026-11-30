import { CommonModule } from "@angular/common";
import { Component, ViewEncapsulation } from "@angular/core";
import { TimeTrackingComponent } from "../../time-tracking.component";
import { BeeHorizonIconComponent } from "./bee-horizon-icon.component";
import { DeviceTemplateBase } from "../device-template-base";
import { APP_VERSION } from "../../build-info";
import { BeeConnectionScreenComponent } from "../../connection-screen.component";
import { BeePairingDialogComponent } from "../../pairing/bee-pairing-dialog.component";
import { BeePendingApprovalComponent } from "../../pairing/bee-pending-approval.component";
import { BeeButtonComponent, BeeCardComponent } from "../../shared/ui/bee-ui";


@Component({
 selector: "bee-horizon-template", standalone: true, imports: [CommonModule, TimeTrackingComponent, BeeHorizonIconComponent, BeeConnectionScreenComponent, BeePairingDialogComponent, BeePendingApprovalComponent, BeeButtonComponent, BeeCardComponent], encapsulation: ViewEncapsulation.None,
 styleUrl: "./bee-horizon-template.css",
 template: `
 <ng-container [ngSwitch]="context.status">
 <ng-container *ngSwitchCase="'unpaired'">
  <bee-connection-screen class="linking-flow-screen" subtitle="Vinculación" action="info" layout="linking"
    (actionClick)="supportRequested.emit()">
    <bee-card layout="vertical" [fill]="true" hostClass="bee-ui-card--white">
      <div bee-card-media class="bee-ui-card__media" role="img" aria-label="Dispositivo Bee buscando una conexión">
        <img class="bee-ui-card__image" src="assets/bee-hub-disconnected.webp" alt="Bee Hub desconectado">
      </div>
      <div bee-card-content class="bee-ui-card__content">
        <h2 class="bee-ui-card__title">Dispositivo no vinculado</h2>
        <p class="bee-ui-card__description">Este dispositivo aún no está conectado a Bee Core. Vincula tu dispositivo para comenzar a registrar tus horas de trabajo en tiempo real.</p>
        <p class="bee-ui-card__description">Enciende el dispositivo Bee Devices y pulsa el botón de abajo para buscar y sincronizar vía Bluetooth.</p>
      </div>
      <div bee-card-actions class="bee-ui-card__actions">
        <div class="bee-ui-card__status"><span class="bee-ui-card__status-dot"></span><span>Estado: <strong>Desconectado</strong></span></div>
        <bee-button variant="primary" (click)="pairingRequested.emit()" [disabled]="busy">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3"/></svg>
          <span>Sincronizar</span>
        </bee-button>
      </div>
    </bee-card>
  </bee-connection-screen>

  <bee-pairing-dialog
    *ngIf="pairingOpen"
    [deviceName]="deviceName" [apiUrl]="apiUrl" [busy]="busy" [error]="error"
    (deviceNameChange)="deviceNameChange.emit($event)"
    (apiUrlChange)="apiUrlChange.emit($event)"
    (apiUrlCommit)="apiUrlCommit.emit()"
    (scan)="scanRequested.emit()"
    (help)="supportRequested.emit()"
    (close)="pairingCloseRequested.emit()">
  </bee-pairing-dialog>
 </ng-container>
 <bee-pending-approval
   *ngSwitchCase="'pending'"
   [deviceName]="deviceName"
   [userLabel]="pendingUserLabel"
   [userEmail]="pendingUserEmail"
   [requestedAt]="pendingRequestedAt"
   [deviceId]="context.pendingDeviceId"
   [checking]="checkingApproval"
   [error]="error"
   (check)="approvalCheckRequested.emit()"
   (back)="approvalCheckRequested.emit()"
   (help)="supportRequested.emit()">
 </bee-pending-approval>
 <ng-container *ngSwitchCase="'active'">
  <div class="horizon-backdrop" *ngIf="menuOpen" (click)="menuOpenChange.emit(false)">
   <nav class="horizon-menu" aria-label="Menú principal" (click)="$event.stopPropagation()">
    <section class="horizon-menu-profile">
     <div class="horizon-profile-row">
      <div class="horizon-avatar" aria-hidden="true">{{ownerInitials}}</div>
      <div class="horizon-profile-copy">
       <strong>{{context.ownerSummary?.name?.trim() || 'Desconocido'}}</strong>
       <span class="horizon-sync-pill"><i></i>Sincronizado con Bee Core</span>
      </div>
     </div>
     <div class="horizon-device-line">
      <bee-horizon-icon name="device" [size]="20"/>
      <span>{{context.device?.name || deviceName}} · Conectado</span>
     </div>
    </section>
    <div class="horizon-menu-content">
     <button class="horizon-section-toggle" type="button" (click)="toggleControlMenu()" [attr.aria-expanded]="controlMenuExpanded">
      <span>Control Horario</span><bee-horizon-icon name="chevron-down" [size]="20" [class]="controlMenuExpanded ? 'expanded' : ''"/>
     </button>
     <div class="horizon-menu-subitems" *ngIf="controlMenuExpanded">
      <button class="horizon-menu-item" [class.selected]="activeSection === 'time-tracking' && timeTrackingView === 'clock'" type="button" (click)="openTimeTracking('clock')" [disabled]="!canClockIn && !canClockOut">
       <bee-horizon-icon name="home" [size]="24"/> <span>Inicio / Fichar</span>
      </button>
      <button class="horizon-menu-item" [class.selected]="activeSection === 'time-tracking' && timeTrackingView === 'history'" type="button" (click)="openTimeTracking('history')" [disabled]="!canRead">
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
      <button class="horizon-menu-item" type="button" (click)="showSupportInformation()">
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

  <div class="bee-horizon-layout">
   <header class="bee-home-header">
    <button class="horizon-menu-trigger" type="button" (click)="menuOpenChange.emit(true)" aria-label="Abrir menú"><span></span><span></span><span></span></button>
    <div class="bee-home-wordmark" aria-label="Bee Devices">
     <svg viewBox="0 0 34 40" aria-hidden="true"><path d="M17 7.5c-3.5-4.8-8.8-3.4-9.2.1-.3 2.4 1.8 4.1 4.2 4.4-2.7 2-4.1 5.4-3.8 9.2.4 6.1 4.4 11.3 8.8 14.2 4.4-2.9 8.4-8.1 8.8-14.2.3-3.8-1.1-7.2-3.8-9.2 2.4-.3 4.5-2 4.2-4.4-.4-3.5-5.7-4.9-9.2-.1Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M11 18.5h12M10.8 23.2h12.4M13 28h8M17 7V3m-5.5 9.2-3-2.5m14 2.5 3-2.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
     <span>Bee Devices</span>
    </div>
    <div class="bee-home-settings" aria-label="Configuración">
     <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Z"/><path d="m19.4 13.5 1.1.9-1.1 1.9-1.4-.5a7.8 7.8 0 0 1-1.4.8l-.2 1.5h-2.2l-.4-1.4a7.7 7.7 0 0 1-1.6 0l-.4 1.4H9.6l-.2-1.5a7.8 7.8 0 0 1-1.4-.8l-1.4.5-1.1-1.9 1.1-.9a7.7 7.7 0 0 1-.2-1.5l-1.3-.7.7-2.1 1.5.1c.3-.5.7-.9 1.2-1.2l-.1-1.5 2.1-.7.7 1.3a7.7 7.7 0 0 1 1.5 0l.7-1.3 2.1.7-.1 1.5c.5.3.9.7 1.2 1.2l1.5-.1.7 2.1-1.3.7a7.7 7.7 0 0 1-.2 1.5Z"/></svg>
    </div>
   </header>
  <main class="bee-home-reference" *ngIf="activeSection === 'home'">

   <section class="bee-home-intro">
    <h1>¡Hola, {{context.ownerSummary?.name?.trim() || 'Desconocido'}}!</h1>
    <div class="bee-home-status"><i></i>vinculado con Bee Core</div>
    <p>{{todayLabel}}</p>
   </section>
   <section class="bee-home-main" aria-label="Estado del dispositivo">
    <div class="bee-home-emblem" aria-hidden="true">
     <div class="bee-home-ring ring-outer"></div><div class="bee-home-ring ring-middle"></div><div class="bee-home-ring ring-inner"></div>
     <svg class="bee-home-hex" viewBox="0 0 220 220">
      <path class="hex-shadow" d="M110 13 193 61v96l-83 48-83-48V61Z"/>
      <path class="hex-border" d="M110 13 193 61v96l-83 48-83-48V61Z"/>
      <path class="hex-inset" d="M110 29 179 69v80l-69 40-69-40V69Z"/>
      <g class="bee-home-mark"><path d="M110 80c-12-17-30-13-31-1-.8 8 7 14 16 15-10 7-15 18-14 31 1.4 19 14 35 29 44 15-9 28-25 29-44 1-13-4-24-14-31 9-1 17-7 16-15-1-12-19-16-31 1Z"/><path d="M110 80V66m-8 9c-9-13-22-12-27-5m43 5c9-13 22-12 27-5M91 111h38m-39 14h40m-33 14h26"/></g>
     </svg>
    </div>
    <div class="bee-home-copy"><h2>Todo listo para comenzar</h2><p>Tu dispositivo está sincronizado y configurado correctamente.</p></div>
    <div class="bee-home-lower-space" aria-hidden="true"></div>
    <footer class="bee-home-support"><span class="bee-home-help-icon">?</span><span>Ayuda y soporte</span></footer>
   </section>
  </main>
  <main class="horizon-tracking" *ngIf="activeSection === 'time-tracking' && canShowTimeTracking"><div class="horizon-back"><button type="button" (click)="selectHome()">← Inicio</button><small>{{timeTrackingView === 'history' ? 'HISTORIAL' : 'CONTROL HORARIO'}}</small></div><bee-time-tracking [initialView]="timeTrackingView" [capabilities]="context.capabilities"></bee-time-tracking></main>
  <footer class="bee-app-footer" aria-label="Pie de aplicación"><span>Bee Devices</span><span>v{{appVersion}}</span></footer>
  </div>
 </ng-container>
 </ng-container>`,
})
export class BeeHorizonTemplateComponent extends DeviceTemplateBase {
 readonly appVersion = APP_VERSION;
 controlMenuExpanded = true;
 get ownerInitials(): string {
  const name = this.context.ownerSummary?.name?.trim() || "";
  if (!name) return "??";
  return name.split(/\s+/).slice(0, 2).map(part => part.charAt(0).toUpperCase()).join("");
 }
 toggleControlMenu(): void { this.controlMenuExpanded = !this.controlMenuExpanded; }
 showSupportInformation(): void { this.menuOpenChange.emit(false); this.supportRequested.emit(); }
 get todayLabel(): string { return new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()); }
 get initials(): string { const name=this.context.device?.name || this.deviceName || "Bee"; return name.trim().split(/\s+/).slice(0,2).map(part=>part.charAt(0).toUpperCase()).join("") || "B"; }
}
