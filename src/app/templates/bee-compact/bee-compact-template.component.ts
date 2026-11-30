import { CommonModule } from "@angular/common";
import { Component, ViewEncapsulation } from "@angular/core";
import { TimeTrackingComponent } from "../../time-tracking.component";
import { DeviceTemplateBase } from "../device-template-base";
import { BeeConnectionScreenComponent } from "../../connection-screen.component";
import { BeePairingDialogComponent } from "../../pairing/bee-pairing-dialog.component";
import { BeePendingApprovalComponent } from "../../pairing/bee-pending-approval.component";
import { APP_VERSION } from "../../build-info";


@Component({
 selector:"bee-compact-template",standalone:true,imports:[CommonModule,TimeTrackingComponent,BeeConnectionScreenComponent,BeePairingDialogComponent,BeePendingApprovalComponent],encapsulation:ViewEncapsulation.None,
 template:`
 <ng-container [ngSwitch]="context.status">
 <ng-container *ngSwitchCase="'unpaired'">
  <bee-connection-screen class="linking-flow-screen" subtitle="Vinculación" action="info" layout="linking"
    (actionClick)="supportRequested.emit()">
    <section class="linking-card connection-card">
      <div class="linking-illustration" role="img" aria-label="Dispositivo Bee buscando una conexión">
        <img class="pairing-device-image" src="assets/bee-hub-disconnected.webp" alt="Bee Hub desconectado">
      </div>
      <h2>Dispositivo no vinculado</h2>
      <p class="linking-copy">Este dispositivo aún no está conectado a Bee Core. Vincula tu dispositivo para comenzar a registrar tus horas de trabajo en tiempo real.</p>
      <p class="linking-instructions">Enciende el dispositivo Bee Devices y pulsa el botón de abajo para buscar y sincronizar vía Bluetooth.</p>
      <div class="linking-status"><span></span><span>Estado: <strong>Desconectado</strong></span></div>
      <button type="button" class="linking-sync" (click)="pairingRequested.emit()" [disabled]="busy">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3"/></svg>
        <span>Sincronizar</span>
      </button>
    </section>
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
  <main class="compact-page" *ngIf="activeSection === 'time-tracking' && canShowTimeTracking"><button type="button" (click)="selectHome()">← Volver al inicio</button><bee-time-tracking [initialView]="timeTrackingView"></bee-time-tracking></main>
  <footer class="app-version-footer"><span>Bee Devices</span><span>v{{appVersion}}</span></footer>
 </ng-container>
 </ng-container>`,
 styles:[`
 .app-version-footer{flex:0 0 auto;padding:10px 16px 14px;text-align:center;color:#858ba1;font-size:9px;letter-spacing:.5px;font-weight:700;opacity:.8}
 .topbar{height:68px;padding:0 14px;display:flex;align-items:center;justify-content:space-between;gap:14px;background:linear-gradient(115deg,#6d6bf0,#5a56e0);color:#fff}
 .brand{display:flex;align-items:center;gap:12px}.brand-mark{width:34px;height:34px;border-radius:13px;background:#ffffff24;border:1px solid #ffffff35;display:flex;align-items:center;justify-content:center;gap:2px}.brand-mark span{width:4px;height:13px;border-radius:5px;background:#fff}.brand-mark span:nth-child(2){height:19px}.brand-mark span:nth-child(3){height:10px}
 .brand-copy{display:flex;flex-direction:column;gap:1px}.brand-copy span{font-size:9px;letter-spacing:2px;color:#ffffffa8;font-weight:800}.brand-copy strong{font-size:18px;letter-spacing:-.4px}
 .connection-state{display:flex;align-items:center;gap:9px;border:1px solid #ffffff35;border-radius:30px;padding:8px 10px;background:#ffffff18;color:#fff;font-size:10px;font-weight:650;white-space:nowrap}.connection-state i{width:7px;height:7px;border-radius:50%;background:#a5f3d0;box-shadow:0 0 0 4px #a5f3d022}
 .compact-menu-trigger{position:fixed;z-index:800;left:18px;bottom:max(18px,env(safe-area-inset-bottom));width:58px;height:58px;border:0;border-radius:19px;background:linear-gradient(145deg,#7069ff,#514bd4);box-shadow:0 12px 30px #312c9c55;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px}.compact-menu-trigger span{width:19px;height:2px;border-radius:3px;background:#fff}
 .compact-menu-backdrop{position:fixed;inset:0;z-index:900;display:flex;align-items:flex-end;background:#11142b80;backdrop-filter:blur(5px)}.compact-menu-panel{position:relative;width:min(88%,440px);height:min(54vh,520px);min-height:340px;max-height:70vh;overflow:auto;margin:0 0 max(18px,env(safe-area-inset-bottom)) 16px;padding:58px 22px 24px;border-radius:24px;background:#fff;color:#303550;box-shadow:0 20px 70px #080a1f55;animation:compact-rise .34s ease both}
 .compact-close{position:absolute;top:14px;right:14px;width:38px;height:38px;border:0;border-radius:12px;background:#f0efff;color:#5b55e8;font-size:25px}.compact-eyebrow,.compact-group>p{color:#9297aa;font-size:9px;letter-spacing:1.5px;font-weight:900}.compact-menu-item{display:flex;align-items:center;gap:13px;width:100%;min-height:52px;margin:4px 0;padding:0 13px;border:0;border-radius:13px;background:transparent;color:#303550;text-align:left}.compact-menu-item.selected{background:#f0efff;color:#514bd4}.compact-menu-item b{margin-left:auto;color:#625bf6}.compact-group{margin-top:12px;padding-top:18px;border-top:1px solid #eceef5}.compact-caption{margin-top:35px;color:#9297aa;font-size:10px}
 .compact-home,.compact-page{width:min(690px,calc(100% - 32px));margin:0 auto;padding:25px 0 100px}.compact-welcome{padding:25px;border:1px solid #e6e9f2;border-radius:20px;background:#fff;color:#252943;box-shadow:0 10px 28px #2529430a}.compact-welcome>p,.compact-permissions small{color:#7d83a0;font-size:9px;letter-spacing:1.5px;font-weight:900}.compact-welcome h1{font-size:clamp(27px,4.8vw,36px);letter-spacing:-1.3px}.compact-welcome h1 em{color:#625bf6}.compact-welcome>div{color:#858ba1;font-size:12px}.compact-welcome>span{display:inline-block;margin-top:16px;padding:8px 11px;border-radius:30px;background:#eafaf6;color:#208a76;font-size:9px}
 .compact-actions{display:grid;grid-template-columns:1fr;gap:10px;margin-top:14px}.compact-action{position:relative;min-height:76px;padding:13px 45px 13px 16px;border:1px solid #e8eaf2;border-radius:14px;background:#fff;color:#292e4b;text-align:left}.compact-action strong,.compact-action small{display:block}.compact-action small{margin-top:5px;color:#8b90a5;font-size:10px}.compact-action b{position:absolute;right:16px;top:15px;color:#625bf6}.compact-actions>p{padding:18px;border:1px solid #e8eaf2;border-radius:14px;background:#fff;color:#596078;font-size:12px}
 .compact-permissions{display:flex;align-items:center;flex-wrap:wrap;gap:12px;margin-top:14px;padding:18px;border:1px solid #e8eaf2;border-radius:15px;background:#fff}.compact-permissions>div:first-child{margin-right:auto}.compact-permissions h2{margin:5px 0;font-size:16px;color:#292e4b}.compact-capabilities{display:flex;flex-wrap:wrap;gap:7px;width:100%}.compact-capabilities b{padding:7px 10px;border:1px solid #ccefe5;border-radius:999px;background:#effbf7;color:#237e6d;font-size:10px}.compact-permissions footer{display:flex;gap:9px;width:100%;padding-top:10px;border-top:1px solid #eff0f5}.compact-permissions button,.compact-page>button{padding:10px 13px;border:0;border-radius:9px;background:#f0efff;color:#5b55e8;font-size:10px;font-weight:850}
 @keyframes compact-rise{from{transform:translateY(100%);opacity:.3}to{transform:translateY(0);opacity:1}}@media(max-width:600px){.compact-home,.compact-page{width:calc(100% - 28px);padding-top:18px}.compact-welcome{padding:22px}.compact-menu-panel{width:calc(100% - 24px);margin-left:12px;height:54vh}}
 `]
})
export class BeeCompactTemplateComponent extends DeviceTemplateBase {
 readonly appVersion = APP_VERSION;
}
