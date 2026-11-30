import { CommonModule } from "@angular/common";
import { Component, ViewEncapsulation } from "@angular/core";
import { TimeTrackingComponent } from "../../time-tracking.component";
import { DeviceTemplateBase } from "../device-template-base";
import { BeeConnectionScreenComponent } from "../../connection-screen.component";
import { BeePairingDialogComponent } from "../../pairing/bee-pairing-dialog.component";
import { BeePendingApprovalComponent } from "../../pairing/bee-pending-approval.component";
import { BeeButtonComponent, BeeCardComponent } from "../../shared/ui/bee-ui";
import { APP_VERSION } from "../../build-info";


@Component({
 selector:"bee-compact-template",standalone:true,imports:[CommonModule,TimeTrackingComponent,BeeConnectionScreenComponent,BeePairingDialogComponent,BeePendingApprovalComponent,BeeButtonComponent,BeeCardComponent],encapsulation:ViewEncapsulation.None,
 styleUrl: "./bee-compact-template.css",
 template:`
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
   <header class="topbar">
   <div class="brand"><div class="brand-mark"><span></span><span></span><span></span></div><div class="brand-copy"><span>BEE PROJECTS</span><strong>Devices</strong></div></div>
   <div class="connection-state connected"><i></i> SINCRONIZADO</div>
  </header>
 <button class="compact-menu-trigger" type="button" (click)="menuOpenChange.emit(true)" aria-label="Abrir menú"><span></span><span></span><span></span></button>
  <div class="compact-menu-backdrop" *ngIf="menuOpen" (click)="menuOpenChange.emit(false)"><nav class="compact-menu-panel" aria-label="Menú principal" (click)="$event.stopPropagation()">
   <button class="compact-close" type="button" (click)="menuOpenChange.emit(false)" aria-label="Cerrar menú">×</button><p class="compact-eyebrow">BEE DEVICES · MENÚ</p>
   <button class="compact-menu-item" type="button" [class.selected]="activeSection === 'home'" (click)="selectHome()">⌂ <span>Inicio</span><b>›</b></button>
   <div class="compact-group" *ngIf="canShowTimeTracking"><p>CONTROL HORARIO</p>
    <button class="compact-menu-item" *ngIf="canClockIn || canClockOut" type="button" (click)="openTimeTracking('clock')">◷ <span>Entrada / Salida</span><b>›</b></button>
    <button class="compact-menu-item" *ngIf="canRead" type="button" (click)="openTimeTracking('history')">▤ <span>Jornadas</span><b>›</b></button>
   </div><button class="compact-menu-item" type="button" (click)="requestRefresh()" [disabled]="busy">↻ <span>Actualizar dispositivo</span><b>›</b></button><div class="compact-caption">Sesión sincronizada · Bee Core</div>
  </nav></div>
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
