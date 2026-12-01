import { CommonModule } from "@angular/common";
import { Component, ViewEncapsulation } from "@angular/core";
import { TimeTrackingComponent } from "../../time-tracking.component";
import { DeviceTemplateBase } from "../device-template-base";
import { ConnectionPageComponent } from "../../connection/connection-page/connection-page.component";
import { SynchronizationPageComponent } from "../../connection/synchronization-page/synchronization-page.component";
import { WaitingConfirmationPageComponent } from "../../connection/waiting-confirmation-page/waiting-confirmation-page.component";

import { APP_VERSION } from "../../build-info";
import { BeeCompactMenuComponent } from "./bee-compact-menu.component";


@Component({
 selector:"bee-compact-template",standalone:true,imports: [CommonModule, TimeTrackingComponent, BeeCompactMenuComponent, SynchronizationPageComponent, WaitingConfirmationPageComponent, ConnectionPageComponent],encapsulation:ViewEncapsulation.None,
 styleUrl: "./bee-compact-template.css",
 template:`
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
   <header class="topbar">
   <div class="brand"><div class="brand-mark"><span></span><span></span><span></span></div><div class="brand-copy"><span>BEE PROJECTS</span><strong>Devices</strong></div></div>
   <div class="connection-state connected"><i></i> SINCRONIZADO</div>
  </header>
 <bee-compact-menu
    [menuOpen]="menuOpen"
    [busy]="busy"
    [activeSection]="activeSection"
    [canShowTimeTracking]="canShowTimeTracking"
    [canClockIn]="canClockIn"
    [canClockOut]="canClockOut"
    [canRead]="canRead"
    (menuOpenChange)="menuOpenChange.emit($event)"
    (homeSelected)="selectHome()"
    (timeTrackingSelected)="openTimeTracking($event)"
    (refreshRequested)="requestRefresh()">
  </bee-compact-menu>
  <main class="compact-home" *ngIf="activeSection === 'home'">
   <section class="compact-welcome"><p>ESPACIO DE TRABAJO</p><h1>Hola, <em>{{context.device?.name || deviceName}}</em></h1><div>Tu dispositivo está sincronizado y listo para trabajar.</div><span>● CONECTADO A BEE CORE</span></section>
   <section class="compact-actions">
    <button class="compact-action" *ngIf="canClockIn || canClockOut" type="button" (click)="openTimeTracking('clock')"><strong>◷ Entrada / Salida</strong><small>Gestiona tu jornada laboral</small><b>↗</b></button>
    <button class="compact-action" *ngIf="canRead" type="button" (click)="openTimeTracking('history')"><strong>▤ Jornadas</strong><small>Consulta tu historial de actividad</small><b>↗</b></button>
    <p *ngIf="!canShowTimeTracking">Tu administrador todavía no ha asignado funcionalidades.</p>
   </section>
   <section class="compact-permissions"><div><small>ESTADO DEL DISPOSITIVO</small><h2>Todo en orden</h2></div><span>{{context.capabilities.length}} permisos</span>
    <div class="compact-capabilities" *ngIf="context.capabilities.length; else noCompactCapabilities"><b *ngFor="let c of context.capabilities">✓ {{capabilityLabel(c)}}</b></div>
    <ng-template #noCompactCapabilities><p>No hay permisos asignados actualmente.</p></ng-template>
    <footer><button type="button" (click)="requestRefresh()" [disabled]="busy">↻ Actualizar estado</button></footer>
   </section>
  </main>
  <main class="compact-page" *ngIf="activeSection === 'time-tracking' && canShowTimeTracking"><button type="button" (click)="selectHome()">← Volver al inicio</button><bee-time-tracking [initialView]="timeTrackingView" [capabilities]="context.capabilities"></bee-time-tracking></main>
  <footer class="app-version-footer"><span>Bee Devices</span><span>v{{appVersion}}</span></footer>
 </ng-container>
 </ng-container>`,
})
export class BeeCompactTemplateComponent extends DeviceTemplateBase {
 readonly appVersion = APP_VERSION;
}
