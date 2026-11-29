import { CommonModule } from "@angular/common";
import { Component, ViewEncapsulation } from "@angular/core";
import { TimeTrackingComponent } from "../../time-tracking.component";
import { DeviceTemplateBase } from "../device-template-base";

@Component({
 selector: "bee-horizon-template", standalone: true, imports: [CommonModule, TimeTrackingComponent], encapsulation: ViewEncapsulation.None,
 template: `
 <ng-container *ngIf="client.status === 'active'">
  <div class="horizon-menu-backdrop" *ngIf="menuOpen" (click)="menuOpenChange.emit(false)">
   <nav class="horizon-menu-panel" aria-label="Menú principal" (click)="$event.stopPropagation()">
    <button class="horizon-close" type="button" (click)="menuOpenChange.emit(false)" aria-label="Cerrar menú">×</button>
    <div class="horizon-brand"><b> B </b><span>BEE PROJECTS</span></div><p class="horizon-eyebrow">NAVEGACIÓN</p>
    <button class="horizon-menu-item" type="button" [class.selected]="activeSection === 'home'" (click)="selectHome()">⌂ <span>Inicio</span><i>↗</i></button>
    <div class="horizon-group" *ngIf="canShowTimeTracking"><p>CONTROL HORARIO</p>
     <button class="horizon-menu-item" *ngIf="canClockIn || canClockOut" type="button" (click)="openTimeTracking('clock')">◷ <span>Entrada / Salida</span><i>↗</i></button>
     <button class="horizon-menu-item" *ngIf="canRead" type="button" (click)="openTimeTracking('history')">▤ <span>Jornadas</span><i>↗</i></button>
    </div><button class="horizon-menu-item" type="button" (click)="requestRefresh()" [disabled]="busy">↻ <span>Actualizar dispositivo</span><i>↗</i></button><div class="horizon-caption">BEE DEVICES · {{client.device?.name || deviceName}}</div>
   </nav>
  </div>
  <main class="horizon-home" *ngIf="activeSection === 'home'">
   <section class="horizon-welcome"><p>ESPACIO DE TRABAJO</p><h1>Hola, <em>{{client.device?.name || deviceName}}</em></h1><div>Tu dispositivo está sincronizado y listo para trabajar.</div><span>● CONECTADO A BEE CORE</span></section>
   <section class="horizon-actions">
    <button class="horizon-action" *ngIf="canClockIn || canClockOut" type="button" (click)="openTimeTracking('clock')"><strong>◷ Entrada / Salida</strong><small>Gestiona tu jornada laboral</small><i>↗</i></button>
    <button class="horizon-action" *ngIf="canRead" type="button" (click)="openTimeTracking('history')"><strong>▤ Jornadas</strong><small>Consulta tu historial de actividad</small><i>↗</i></button>
    <p *ngIf="!canShowTimeTracking">Tu administrador todavía no ha asignado funcionalidades.</p>
   </section>
   <section class="horizon-permissions"><div><small>ESTADO DEL DISPOSITIVO</small><h2>Todo en orden</h2></div><span>{{client.capabilities.length}} permisos</span>
    <div class="horizon-capabilities" *ngIf="client.capabilities.length; else noHorizonCapabilities"><b *ngFor="let c of client.capabilities">✓ {{capabilityLabel(c)}}</b></div>
    <ng-template #noHorizonCapabilities><p>No hay permisos asignados actualmente.</p></ng-template>
    <footer><button type="button" (click)="requestRefresh()" [disabled]="busy">↻ Actualizar estado</button></footer>
   </section>
  </main>
  <main class="horizon-page" *ngIf="activeSection === 'time-tracking' && canShowTimeTracking"><button type="button" (click)="selectHome()">← Volver al inicio</button><bee-time-tracking [initialView]="timeTrackingView"></bee-time-tracking></main>
 </ng-container>`,
 styles:[`
 .horizon-menu-backdrop{position:fixed;inset:0;z-index:900;background:#10132fbb;display:flex;backdrop-filter:blur(7px)}.horizon-menu-panel{position:relative;width:100%;height:100%;overflow:auto;padding:100px clamp(28px,9vw,120px) 50px;background:linear-gradient(135deg,#151932,#24294d 55%,#4545a0);color:#fff;animation:horizon-reveal .4s ease both}
 .horizon-close{position:absolute;top:26px;left:26px;width:43px;height:43px;border:1px solid #ffffff30;border-radius:13px;background:#ffffff12;color:#fff;font-size:29px}.horizon-brand{display:flex;align-items:center;gap:12px;margin-bottom:65px;color:#c5c9e6;font-size:10px;font-weight:900;letter-spacing:2px}.horizon-brand b{display:grid;place-items:center;width:34px;height:34px;border-radius:11px;background:#625bf6;color:#fff;font-size:20px}
 .horizon-eyebrow,.horizon-group>p{font-size:9px;letter-spacing:2px;font-weight:900;color:#8ee9dc}.horizon-menu-item{display:flex;align-items:center;gap:16px;width:min(680px,100%);min-height:68px;margin:5px 0;padding:0 17px;border:1px solid transparent;border-radius:15px;background:transparent;color:#fff;font-size:17px;text-align:left}.horizon-menu-item.selected,.horizon-menu-item:hover{background:#ffffff12;border-color:#ffffff20}.horizon-menu-item i{margin-left:auto;color:#8ee9dc;font-style:normal}.horizon-group{width:min(680px,100%);margin-top:28px;padding-top:20px;border-top:1px solid #ffffff20}.horizon-caption{margin-top:50px;color:#8e96b8;font-size:9px;letter-spacing:1.5px}
 .horizon-home,.horizon-page{width:min(850px,calc(100% - 32px));margin:0 auto;padding:38px 0 100px}.horizon-welcome{padding:38px 34px;border-radius:25px;background:linear-gradient(120deg,#20264a,#3f43a0);color:#fff}.horizon-welcome>p,.horizon-permissions small{font-size:9px;letter-spacing:1.5px;font-weight:900;color:#aab2d5}.horizon-welcome h1{font-size:clamp(29px,5vw,43px);margin:14px 0}.horizon-welcome h1 em{color:#8ee9dc}.horizon-welcome>div{color:#c2c8e2;font-size:13px}.horizon-welcome>span{display:inline-block;margin-top:18px;padding:8px 11px;border:1px solid #ffffff30;border-radius:30px;color:#b8f5e9;font-size:9px}
 .horizon-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:20px}.horizon-action{position:relative;min-height:105px;padding:19px;border:1px solid #e8eaf2;border-radius:17px;background:#fff;color:#292e4b;text-align:left}.horizon-action strong,.horizon-action small{display:block}.horizon-action small{margin-top:8px;color:#8b90a5}.horizon-action i{position:absolute;right:18px;top:20px;color:#625bf6;font-style:normal}.horizon-actions>p{grid-column:1/-1;padding:20px;background:#fff;border-radius:15px;color:#596078}
 .horizon-permissions{display:flex;align-items:center;flex-wrap:wrap;gap:13px;margin-top:20px;padding:23px;border:1px solid #e8eaf2;border-radius:18px;background:#fff}.horizon-permissions>div:first-child{margin-right:auto}.horizon-permissions h2{margin:5px 0;color:#292e4b}.horizon-capabilities{display:flex;flex-wrap:wrap;gap:8px;width:100%}.horizon-capabilities b{padding:8px 12px;border:1px solid #ccefe5;border-radius:999px;background:#effbf7;color:#237e6d;font-size:10px}.horizon-permissions footer{display:flex;gap:10px;width:100%;padding-top:12px;border-top:1px solid #eff0f5}.horizon-permissions button,.horizon-page>button{padding:10px 13px;border:0;border-radius:9px;background:#f0efff;color:#5b55e8;font-size:10px;font-weight:850}
 @keyframes horizon-reveal{from{opacity:0;clip-path:inset(0 0 100% 0)}to{opacity:1;clip-path:inset(0)}}@media(max-width:600px){.horizon-home,.horizon-page{width:calc(100% - 28px);padding-top:18px}.horizon-welcome{padding:30px 23px}.horizon-actions{grid-template-columns:1fr}.horizon-menu-panel{padding:90px 25px 35px}.horizon-brand{margin-bottom:45px}}
 `]
})
export class BeeHorizonTemplateComponent extends DeviceTemplateBase {}
