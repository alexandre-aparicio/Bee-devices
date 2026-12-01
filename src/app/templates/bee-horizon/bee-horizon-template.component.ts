import { CommonModule } from "@angular/common";
import { Component, ViewEncapsulation } from "@angular/core";
import { TimeTrackingComponent } from "../../time-tracking.component";
import { DeviceTemplateBase } from "../device-template-base";
import { APP_VERSION } from "../../build-info";
import { ConnectionPageComponent } from "../../connection/connection-page/connection-page.component";
import { SynchronizationPageComponent } from "../../connection/synchronization-page/synchronization-page.component";
import { WaitingConfirmationPageComponent } from "../../connection/waiting-confirmation-page/waiting-confirmation-page.component";
import { BeeHorizonMenuComponent } from "./bee-horizon-menu.component";



@Component({
 selector: "bee-horizon-template", standalone: true, imports: [CommonModule, TimeTrackingComponent, BeeHorizonMenuComponent, SynchronizationPageComponent, WaitingConfirmationPageComponent, ConnectionPageComponent], encapsulation: ViewEncapsulation.None,
 styleUrl: "./bee-horizon-template.css",
 template: `
 <ng-container [ngSwitch]="context.status">
 <ng-container *ngSwitchCase="'unpaired'">
  <bee-connection-page
    [busy]="busy"
    (pairingRequested)="pairingRequested.emit()"
    (supportRequested)="supportRequested.emit()">
  </bee-connection-page>

  <bee-synchronization-page
    *ngIf="pairingOpen"
    [deviceName]="deviceName"
    [apiUrl]="apiUrl"
    [busy]="busy"
    [error]="error"
    (deviceNameChange)="deviceNameChange.emit($event)"
    (apiUrlChange)="apiUrlChange.emit($event)"
    (apiUrlCommit)="apiUrlCommit.emit()"
    (scan)="scanRequested.emit()"
    (help)="supportRequested.emit()"
    (close)="pairingCloseRequested.emit()">
  </bee-synchronization-page>
 </ng-container>
 <bee-waiting-confirmation-page
   *ngSwitchCase="'pending'"
   [deviceName]="deviceName"
   [requestedAt]="pendingRequestedAt"
   [checking]="checkingApproval"
   [error]="error"
  >
 </bee-waiting-confirmation-page>
 <ng-container *ngSwitchCase="'active'">


  <div class="bee-horizon-layout">
   <header class="bee-home-header">
    <bee-horizon-menu
      [menuOpen]="menuOpen"
      [ownerName]="context.ownerSummary?.name || 'Desconocido'"
      [deviceName]="context.device?.name || deviceName"
      [appVersion]="appVersion"
      [activeSection]="activeSection"
      [timeTrackingView]="timeTrackingView"
      [canClockIn]="canClockIn"
      [canClockOut]="canClockOut"
      [canRead]="canRead"
      (menuOpenChange)="menuOpenChange.emit($event)"
      (homeSelected)="selectHome()"
      (timeTrackingSelected)="openTimeTracking($event)"
      (supportRequested)="showSupportInformation()">
    </bee-horizon-menu>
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
 showSupportInformation(): void { this.menuOpenChange.emit(false); this.supportRequested.emit(); }
 get todayLabel(): string { return new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()); }
 get initials(): string { const name=this.context.device?.name || this.deviceName || "Bee"; return name.trim().split(/\s+/).slice(0,2).map(part=>part.charAt(0).toUpperCase()).join("") || "B"; }
}
