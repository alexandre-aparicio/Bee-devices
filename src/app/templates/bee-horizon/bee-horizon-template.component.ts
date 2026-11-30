import { CommonModule } from "@angular/common";
import { Component, ViewEncapsulation } from "@angular/core";
import { TimeTrackingComponent } from "../../time-tracking.component";
import { BeeHorizonIconComponent } from "./bee-horizon-icon.component";
import { DeviceTemplateBase } from "../device-template-base";
import { APP_VERSION } from "../../build-info";
import { BeeConnectionScreenComponent } from "../../connection-screen.component";
import { BeePairingDialogComponent } from "../../pairing/bee-pairing-dialog.component";
import { BeePendingApprovalComponent } from "../../pairing/bee-pending-approval.component";


@Component({
 selector: "bee-horizon-template", standalone: true, imports: [CommonModule, TimeTrackingComponent, BeeHorizonIconComponent, BeeConnectionScreenComponent, BeePairingDialogComponent, BeePendingApprovalComponent], encapsulation: ViewEncapsulation.None,
 template: `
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
  <main class="horizon-tracking" *ngIf="activeSection === 'time-tracking' && canShowTimeTracking"><div class="horizon-back"><button type="button" (click)="selectHome()">← Inicio</button><small>{{timeTrackingView === 'history' ? 'HISTORIAL' : 'CONTROL HORARIO'}}</small></div><bee-time-tracking [initialView]="timeTrackingView"></bee-time-tracking></main>
  <footer class="bee-app-footer" aria-label="Pie de aplicación"><span>Bee Devices</span><span>v{{appVersion}}</span></footer>
  </div>
 </ng-container>
 </ng-container>`,
 styles:[`
 .horizon-menu-trigger{position:fixed;z-index:850;top:max(17px,env(safe-area-inset-top));left:17px;width:46px;height:46px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:5px;border:1px solid #ffffff38;border-radius:15px;background:#ffffff20;backdrop-filter:blur(14px);box-shadow:0 6px 20px #2c287b25;cursor:pointer}.horizon-menu-trigger span{width:18px;height:2px;border-radius:4px;background:#fff}
 .horizon-backdrop{position:fixed;inset:0;z-index:900;background:rgba(20,22,29,.34);display:flex;align-items:stretch}
 .horizon-menu{width:min(82vw,440px);height:100%;height:100dvh;max-height:100dvh;overflow:hidden;display:flex;flex-direction:column;background:#fff;border-radius:0 0 24px 0;box-shadow:12px 0 35px rgba(0,0,0,.16);animation:horizon-menu-enter .34s cubic-bezier(.2,.75,.25,1) both}
 .horizon-menu-profile{flex:0 0 auto;min-height:290px;box-sizing:border-box;padding:calc(env(safe-area-inset-top) + 24px) 28px 25px;background:linear-gradient(112deg,#5149c9 0%,#5d58df 52%,#625fe8 100%);border-radius:0 0 25px 25px;color:#fff;display:flex;flex-direction:column;justify-content:space-between}
 .horizon-profile-row{display:flex;align-items:center;gap:18px;min-width:0}.horizon-avatar{width:61px;height:61px;flex:0 0 61px;display:grid;place-items:center;border:2px solid rgba(255,255,255,.82);border-radius:50%;background:#7774c9;color:#fff;font-size:17px;font-weight:700;letter-spacing:.3px;box-shadow:0 2px 6px rgba(25,20,90,.16)}
 .horizon-profile-copy{min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:8px}.horizon-profile-copy>strong{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:21px;line-height:1.15;font-weight:700;letter-spacing:-.3px}
 .horizon-sync-pill{display:inline-flex;align-items:center;gap:8px;max-width:100%;padding:7px 12px;border-radius:20px;background:rgba(255,255,255,.19);color:#f3f2ff;font-size:13px;white-space:nowrap}.horizon-sync-pill i{width:9px;height:9px;flex:0 0 9px;border-radius:50%;background:#47d49c}
 .horizon-device-line{display:flex;align-items:center;gap:12px;padding-left:2px;color:#fff;font-size:15px;font-weight:500}.horizon-device-line bee-horizon-icon{color:#fff}
 .horizon-menu-content{min-height:0;flex:1;overflow-y:auto;display:flex;flex-direction:column;padding:17px 14px max(16px,env(safe-area-inset-bottom)) 14px;background:#fff;color:#161b25}
 .horizon-section-toggle{width:100%;min-height:46px;display:flex;align-items:center;justify-content:space-between;padding:0 13px;border:0;background:#fff;color:#171b24;text-align:left;font-size:19px;font-weight:650}
 .horizon-section-toggle bee-horizon-icon{color:#59616d;transition:transform .2s ease}.horizon-section-toggle bee-horizon-icon.expanded{transform:rotate(180deg)}
 .horizon-menu-subitems{display:flex;flex-direction:column;gap:2px;padding:2px 0 9px}
 .horizon-menu-item{width:100%;min-height:53px;display:flex;align-items:center;gap:15px;padding:0 14px;border:0;border-radius:11px;background:transparent;color:#171b24;text-align:left;font-size:18px;font-weight:450;cursor:pointer}
 .horizon-menu-item bee-horizon-icon{flex:0 0 25px;color:#596573}.horizon-menu-item span{min-width:0}.horizon-menu-item.selected{background:#eeedfb;color:#514bb6;font-weight:600}.horizon-menu-item.selected bee-horizon-icon{color:#5d57c8}
 .horizon-menu-item:disabled{opacity:.42;cursor:default}
 .horizon-menu-divider{height:1px;flex:0 0 1px;margin:4px 12px 15px;background:#dfe2e6}
 .horizon-account-section h2{margin:0 12px 11px;color:#171b24;font-size:18px;line-height:1.3;font-weight:650}
 .horizon-account-section .horizon-menu-item{min-height:53px}
 .horizon-menu-spacer{flex:1 0 34px;min-height:34px}
 .horizon-logout-divider{margin:0 12px 11px}
 .horizon-logout{width:100%;min-height:49px;display:flex;align-items:center;gap:15px;padding:0 14px;border:0;background:#fff;color:#707985;text-align:left;font-size:17px;font-weight:450}
 .horizon-menu-version{margin:10px 12px 0;color:#77808b;font-size:13px;line-height:1.35;letter-spacing:.05px}
 @keyframes horizon-menu-enter{from{transform:translateX(-100%)}to{transform:translateX(0)}}
 @media(max-height:700px){.horizon-menu-profile{min-height:235px;box-sizing:border-box;padding-top:calc(env(safe-area-inset-top) + 18px);padding-bottom:18px}.horizon-profile-copy>strong{font-size:18px}.horizon-menu-item{min-height:46px;font-size:16px}.horizon-account-section .horizon-menu-item{min-height:46px}.horizon-section-toggle{min-height:42px;font-size:17px}}
 @media(min-width:700px){.horizon-menu{width:min(64vw,440px)}}
 .horizon-shell{width:min(760px,100%);min-height:100vh;margin:0 auto;padding:0 0 30px;background:#f1f2f4}.horizon-hero{position:relative;isolation:isolate;overflow:hidden;min-height:360px;padding:calc(env(safe-area-inset-top) + 82px) 24px 25px;border-radius:0 0 32px 32px;background:linear-gradient(155deg,#6d6bf0,#625ee9 48%,#5a56e0);color:#fff;box-shadow:0 12px 35px #5b56e02b}.horizon-orbit{position:absolute;z-index:-1;border:1px solid #ffffff20;border-radius:50%;pointer-events:none}.orbit-a{width:280px;height:280px;right:-110px;top:15px;box-shadow:0 0 0 25px #ffffff08,0 0 0 52px #ffffff05}.orbit-b{width:130px;height:130px;right:35px;bottom:-75px;background:#ffffff09}.horizon-hero-meta{display:flex;align-items:center;justify-content:space-between;gap:9px}.horizon-hero-meta>span{font-size:8px;letter-spacing:1.3px;font-weight:850;color:#ffffffb8}.horizon-hero-meta>span i{display:inline-block;width:3px;height:3px;margin:0 4px 2px;border-radius:50%;background:#fff}.horizon-hero-meta>b{display:flex;align-items:center;gap:6px;padding:7px 9px;border:1px solid #ffffff35;border-radius:30px;background:#ffffff17;font-size:8px}.horizon-hero-meta>b i{width:6px;height:6px;border-radius:50%;background:#82f2d0}.horizon-hero>p{margin:31px 0 8px;color:#ffffffbd;font-size:13px}.horizon-hero h1{margin:0;font-size:clamp(35px,8vw,48px);line-height:1.02;letter-spacing:-1.8px;font-weight:800}.horizon-hero h1 em{font-style:normal;color:#e3e2ff}.horizon-hero>small{display:block;margin:13px 0 24px;color:#ffffffc9;font-size:12px}.horizon-device{display:flex;align-items:center;gap:12px;padding:13px;border:1px solid #ffffff2b;border-radius:17px;background:#ffffff18;backdrop-filter:blur(12px)}.horizon-device-icon{width:43px;height:43px;display:grid;place-items:center;border-radius:13px;background:#ffffff20}.horizon-device-icon svg{width:31px;height:31px;stroke:#fff}.horizon-device>span:nth-child(2){display:grid;gap:4px}.horizon-device b{font-size:11px}.horizon-device small{font-size:9px;color:#ffffffb8}.horizon-device strong{margin-left:auto}
 .horizon-section-title{display:flex;align-items:end;justify-content:space-between;padding:27px 23px 13px}.horizon-section-title small{color:#9695b0;font-size:8px;font-weight:900;letter-spacing:1.5px}.horizon-section-title h2{margin:6px 0 0;color:#17172e;font-size:19px;letter-spacing:-.6px}.horizon-section-title>i{width:7px;height:7px;margin-bottom:5px;border-radius:50%;background:#6b67ec;box-shadow:0 0 0 5px #6b67ec17}
 .horizon-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;padding:0 16px}.horizon-card{position:relative;min-height:185px;display:flex;flex-direction:column;align-items:flex-start;padding:16px;border:1px solid #ebeaf5;border-radius:21px;background:#fff;text-align:left;box-shadow:0 5px 18px #28244b08;cursor:pointer;transition:transform .18s,box-shadow .18s}.horizon-card:hover{transform:translateY(-3px);box-shadow:0 12px 26px #28244b12}.horizon-card-icon{width:43px;height:43px;display:grid;place-items:center;border-radius:14px;background:#efeeff;color:#5b56df}.horizon-card-arrow{position:absolute;right:17px;top:20px;color:#b0aec8}.horizon-card>b{margin-top:16px;color:#242342;font-size:13px}.horizon-card>small{margin-top:7px;color:#9695a9;font-size:10px;line-height:1.5}.horizon-card>strong{display:flex;gap:8px;margin-top:auto;padding-top:12px;color:#5b56df;font-size:9px}.horizon-card>strong i{font-style:normal;font-size:14px}.horizon-card.history .horizon-card-icon{background:#f4eaff;color:#9b56d9}.horizon-empty{grid-column:1/-1;display:grid;gap:9px;padding:23px;border:1px dashed #d9d7f0;border-radius:18px;background:#fff}.horizon-empty b{color:#272644;font-size:13px}.horizon-empty small{color:#9291a7;font-size:11px;line-height:1.5}
 .horizon-status{margin:16px;padding:18px;border:1px solid #ebeaf5;border-radius:21px;background:#fff;box-shadow:0 5px 18px #28244b07}.horizon-status-head{display:flex;align-items:center;gap:11px}.horizon-shield{width:40px;height:40px;display:grid;place-items:center;border-radius:13px;background:#eaf8f1;color:#21966f}.horizon-status-head>span:nth-child(2){display:grid;gap:4px}.horizon-status-head small{color:#a09fb1;font-size:8px;letter-spacing:1px;font-weight:900}.horizon-status-head b{color:#292744;font-size:12px}.horizon-status-head em{margin-left:auto;padding:7px 9px;border-radius:20px;background:#f2f0ff;color:#625bf6;font-size:9px;font-style:normal;font-weight:850}.horizon-permissions{display:flex;flex-wrap:wrap;gap:7px;margin-top:15px}.horizon-permissions span{display:flex;align-items:center;gap:6px;padding:7px 9px;border:1px solid #dff1e9;border-radius:30px;background:#f5fbf8;color:#478a73;font-size:9px}.horizon-permissions i{font-style:normal;color:#21a276;font-weight:900}.horizon-status>p{color:#9998aa;font-size:10px}.horizon-update{display:flex;justify-content:space-between;width:100%;margin-top:15px;padding:12px 0 0;border:0;border-top:1px solid #f0eff6;background:none;color:#625bf6;font-size:10px;font-weight:850}.horizon-footer{display:flex;justify-content:space-between;padding:9px 22px 18px;color:#aaa9b9}.horizon-footer b{font-size:9px;letter-spacing:1.5px;color:#7773d8}.horizon-footer span{font-size:9px}
 .horizon-tracking{width:min(760px,100%);min-height:0;flex:1 1 0;overflow-y:auto;overscroll-behavior:contain;margin:0 auto;padding:calc(env(safe-area-inset-top) + 18px) 12px 35px;background:#f1f2f4}.horizon-back{display:flex;align-items:center;justify-content:space-between;padding:0 6px 14px}.horizon-back button{border:0;border-radius:11px;padding:9px 12px;background:#efeeff;color:#5b56df;font-size:10px;font-weight:850}.horizon-back small{color:#aaa9b9;font-size:8px;font-weight:900;letter-spacing:1.3px}
 .horizon-home{width:min(760px,100%);min-height:100vh;margin:0 auto;background:#f1f2f4;overflow:hidden}
 .horizon-home-hero{position:relative;isolation:isolate;overflow:hidden;min-height:355px;padding:calc(env(safe-area-inset-top) + 17px) 22px 48px;border-radius:0 0 34px 34px;background:linear-gradient(155deg,#6d6bf0 0%,#6361e9 48%,#5a56e0 100%);color:#fff;box-shadow:0 13px 36px #5b56df2c}
 .horizon-home-hero .orbit-a{width:290px;height:290px;right:-115px;top:15px}.horizon-home-hero .orbit-b{width:150px;height:150px;right:35px;bottom:-90px}
 .horizon-home-topline{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;min-height:48px;padding-left:58px}
 .horizon-home-topline .horizon-menu-trigger{position:absolute;top:0;left:0;z-index:3;width:46px;height:46px;border:1px solid #ffffff38;background:#ffffff20;box-shadow:none}
 .horizon-home-brand{font-size:10px;font-weight:900;letter-spacing:2px}.horizon-home-brand b{font-weight:500;color:#e5e4ff}
 .horizon-home-secure{display:flex;align-items:center;gap:7px;padding:8px 10px;border:1px solid #ffffff35;border-radius:30px;background:#ffffff18;font-size:8px;font-weight:850;letter-spacing:.7px}
 .horizon-home-secure i,.horizon-live-dot{width:7px;height:7px;border-radius:50%;background:#79edc6;box-shadow:0 0 0 4px #79edc626}
 .horizon-home-intro{position:relative;z-index:1;margin-top:30px}.horizon-home-intro p{margin:0 0 9px;color:#ffffffc9;font-size:13px}
 .horizon-home-intro h1{margin:0;font-size:clamp(38px,9vw,49px);line-height:1.02;letter-spacing:-1.9px;font-weight:850}.horizon-home-intro h1 em{font-style:normal;color:#e4e3ff}
 .horizon-home-date{display:block;margin-top:12px;color:#ffffffc5;font-size:11px;text-transform:capitalize}
 .horizon-home-device{position:relative;z-index:1;display:flex;align-items:center;gap:11px;margin-top:24px;padding:12px 14px;border:1px solid #ffffff32;border-radius:17px;background:#ffffff19;backdrop-filter:blur(12px)}
 .horizon-home-device-icon{width:39px;height:39px;display:grid;place-items:center;border-radius:12px;background:#ffffff20}.horizon-home-device>span:nth-child(2){display:grid;gap:4px;min-width:0}.horizon-home-device b{font-size:11px}.horizon-home-device small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#ffffffb8;font-size:9px}.horizon-home-device>bee-horizon-icon{margin-left:auto;color:#c8f8e7}
 .horizon-home-sheet{position:relative;margin:-24px auto 0;padding:24px 15px 20px;border-radius:30px 30px 0 0;background:#f1f2f4;min-height:calc(100vh - 330px)}
 .horizon-sheet-heading{display:flex;align-items:center;justify-content:space-between;padding:0 4px}.horizon-sheet-heading small{color:#9695b0;font-size:8px;font-weight:900;letter-spacing:1.5px}.horizon-sheet-heading h2{margin:5px 0 0;color:#17172e;font-size:20px;letter-spacing:-.7px}.horizon-sheet-subtitle{margin:8px 4px 14px;color:#9998aa;font-size:10px}
 .horizon-live-dot{background:#7774fa;box-shadow:0 0 0 4px #7774fa1c}
 .horizon-home-sheet .tt-shell{margin:0 auto;padding:16px 13px 18px;border:1px solid #eeedf7;border-radius:22px;background:#fff;box-shadow:0 8px 26px #28244b09}
 .horizon-home-sheet .tt-heading{padding-bottom:13px}.horizon-home-sheet .tt-heading h2{font-size:17px}.horizon-home-sheet .tt-heading p{font-size:10px}
 .horizon-home-sheet .tt-clock{padding:14px 2px 3px}.horizon-home-sheet .tt-action-wrap{min-height:185px}.horizon-home-sheet .tt-action{width:140px;height:140px}.horizon-home-sheet .tt-counter{padding:15px 12px}.horizon-home-sheet .tt-counter strong{font-size:34px}
 .horizon-home-permissions{margin-top:13px;padding:15px;border:1px solid #eae9f5;border-radius:18px;background:#fff}
 .horizon-home-permissions>div:first-child{display:flex;align-items:center;gap:10px;color:#625bf6}.horizon-home-permissions>div:first-child span{display:grid;gap:3px}.horizon-home-permissions>div:first-child b{color:#292744;font-size:10px}.horizon-home-permissions>div:first-child small{color:#9998aa;font-size:9px}
 .horizon-permission-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}.horizon-permission-chips span{display:flex;align-items:center;gap:5px;padding:6px 8px;border:1px solid #e4f1ea;border-radius:20px;background:#f5fbf7;color:#548b73;font-size:8px}.horizon-permission-chips i{font-style:normal;color:#21a276;font-weight:900}
 .horizon-home-permissions>p{margin:10px 0 0;color:#9998aa;font-size:9px}
 .horizon-home-footer{display:flex;justify-content:space-between;padding:20px 4px 5px;color:#aaa9b9}.horizon-home-footer b{font-size:8px;letter-spacing:1.5px;color:#7773d8}.horizon-home-footer span{font-size:9px}
 @media(max-width:430px){.horizon-home-hero{min-height:345px;padding-left:19px;padding-right:19px}.horizon-home-sheet{padding-left:12px;padding-right:12px}.horizon-home-sheet .tt-shell{padding:14px 10px 16px}}
 @keyframes horizon-menu-enter{from{transform:translateX(-105%);clip-path:inset(0 100% 0 0);opacity:.5}to{transform:translateX(0);clip-path:inset(0);opacity:1}}@media(max-width:430px){.horizon-hero{min-height:355px;padding-left:21px;padding-right:21px}.horizon-cards{gap:9px;padding:0 13px}.horizon-card{min-height:184px;padding:14px}.horizon-status{margin:14px 13px}.horizon-section-title{padding-left:19px;padding-right:19px}}@media(prefers-reduced-motion:reduce){.horizon-menu,.horizon-card,.horizon-menu-trigger{animation:none;transition:none}}
 .bee-horizon-layout{width:100%;height:100vh;height:100dvh;min-height:0;margin:0 auto;display:flex;flex-direction:column;overflow:hidden;background:#f3f4f7}
 .bee-app-footer{flex:0 0 30px;min-height:30px;display:flex;align-items:center;justify-content:space-between;padding:0 16px;background:#fff;border-top:1px solid #e8e9ed;color:#858b98;font-size:10px;letter-spacing:.2px}
 .bee-home-reference{width:100%;height:auto;min-height:0;flex:1 1 0;margin:0 auto;display:flex;flex-direction:column;overflow:hidden;background:#f3f4f7;color:#151923;font-family:inherit}
 .bee-home-header{position:relative;z-index:2;flex:0 0 62px;height:62px;padding:0 20px;display:grid;grid-template-columns:48px 1fr 48px;align-items:center;background:#fff;border-bottom:1px solid #e5e6e9}
 .bee-home-header .horizon-menu-trigger{position:relative;top:auto;left:auto;z-index:3;width:42px;height:42px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:4px;border:0;border-radius:0;background:transparent;backdrop-filter:none;box-shadow:none;padding:8px}
 .bee-home-reference .horizon-menu-trigger span{width:23px;height:2.2px;background:#1c2028;border-radius:2px}
 .bee-home-wordmark{display:flex;justify-content:center;align-items:center;gap:7px;color:#161b26;font-size:20px;font-weight:750;letter-spacing:-.65px;white-space:nowrap}
 .bee-home-wordmark svg{width:29px;height:34px;color:#151b27}
 .bee-home-settings{width:44px;height:44px;justify-self:end;display:grid;place-items:center;border-radius:50%;background:#f0effb;color:#625bb1}
 .bee-home-settings svg{width:25px;height:25px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
 .bee-home-intro{flex:0 0 auto;padding:24px 21px 19px;background:#f3f4f7}
 .bee-home-intro h1{margin:0 0 14px;color:#171c27;font-size:clamp(24px,6.8vw,28px);line-height:1.15;font-weight:750;letter-spacing:-.8px}
 .bee-home-status{width:max-content;max-width:100%;display:flex;align-items:center;gap:7px;padding:4px 9px;border-radius:20px;background:#d9f1e5;color:#276b4f;font-size:12px;line-height:1.25;font-weight:500}
 .bee-home-status i{width:8px;height:8px;border-radius:50%;background:#39a879;box-shadow:0 0 0 3px #39a87920}
 .bee-home-intro p{margin:8px 0 0;color:#626875;font-size:13px;line-height:1.35;text-transform:capitalize;font-weight:400}
 .bee-home-main{flex:1 1 0;min-height:0;display:flex;flex-direction:column;align-items:center;margin:0;padding:clamp(18px,3vh,28px) 18px max(12px,env(safe-area-inset-bottom));border-radius:26px 26px 0 0;background:linear-gradient(180deg,#fff 0%,#fff 76%,#f2f3f8 76%,#f2f3f8 100%)}
 .bee-home-emblem{position:relative;width:min(78vw,330px);aspect-ratio:1;display:grid;place-items:center;flex:none;margin:0 auto clamp(24px,5.5vh,44px)}
 .bee-home-ring{position:absolute;left:50%;top:50%;border:2px solid #dcd9f1;border-radius:50%;transform:translate(-50%,-50%)}
 .bee-home-ring.ring-outer{width:94%;height:94%;opacity:.55}.bee-home-ring.ring-middle{width:78%;height:78%;border-color:#d6d1f2;box-shadow:0 0 30px #a59bed35}.bee-home-ring.ring-inner{width:65%;height:65%;border-color:#e4e0f6;box-shadow:0 0 28px #9b91e52b}
 .bee-home-hex{position:relative;width:65%;height:65%;overflow:visible;filter:drop-shadow(0 10px 10px #756cb52b)}
 .bee-home-hex .hex-shadow{fill:#e9e7fa;stroke:#c6c1e9;stroke-width:2}.bee-home-hex .hex-border{fill:#fff;stroke:#c7c2e9;stroke-width:3}.bee-home-hex .hex-inset{fill:#fdfdff;stroke:#d9d5f0;stroke-width:2.5}
 .bee-home-mark{fill:none;stroke:#aaa5d4;stroke-width:4;stroke-linecap:round;stroke-linejoin:round}
 .bee-home-copy{text-align:center;width:100%;max-width:520px}.bee-home-copy h2{margin:0 0 22px;color:#171d29;font-size:clamp(22px,6.1vw,26px);line-height:1.25;font-weight:750;letter-spacing:-.65px}.bee-home-copy p{margin:0 auto;color:#171b24;font-size:clamp(16px,4.7vw,19px);line-height:1.42;font-weight:400}
 .bee-home-lower-space{flex:1 1 auto;width:100%;min-height:clamp(18px,4vh,40px)}.bee-home-support{width:100%;min-height:52px;display:flex;justify-content:flex-end;align-items:center;gap:9px;padding:0 8px;color:#626875;font-size:15px;font-weight:400}.bee-home-help-icon{width:19px;height:19px;display:inline-grid;place-items:center;border:1.7px solid #687080;border-radius:50%;font-size:13px;font-weight:650;line-height:1}
 @media(max-width:430px){.bee-home-header{height:62px;padding:0 15px}.bee-home-wordmark{font-size:19px}.bee-home-intro{padding:24px 21px 18px}.bee-home-main{padding:clamp(16px,3vh,24px) 15px max(10px,env(safe-area-inset-bottom))}.bee-home-emblem{width:min(78vw,320px);margin-bottom:clamp(22px,5vh,40px)}.bee-home-copy p{font-size:clamp(16px,4.7vw,18px)}.bee-home-wide-break{display:none}}
 @media(min-width:700px){.bee-home-reference{max-width:520px;box-shadow:0 0 0 1px #e6e7eb}.bee-home-intro{padding-left:30px}.bee-home-main{padding-top:65px}}
 @media (orientation:landscape){
  .bee-home-reference{width:100%;max-width:none;min-height:0;height:auto;overflow:hidden;flex:1 1 0}
  .bee-home-header{height:60px;padding:0 22px;grid-template-columns:48px 1fr 48px}
  .bee-home-intro{padding:18px 28px 16px}
  .bee-home-main{display:grid;flex:1 0 auto;min-height:0;grid-template-columns:minmax(160px,38vh) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;column-gap:clamp(18px,4vw,48px);align-items:center;padding:18px clamp(22px,5vw,64px) 12px}
  .bee-home-emblem{grid-column:1;grid-row:1;width:min(38vh,280px);margin:0 auto}
  .bee-home-copy{grid-column:2;grid-row:1;text-align:left;max-width:680px}
  .bee-home-copy p{margin-left:0;margin-right:0}
  .bee-home-wide-break{display:none}
  .bee-home-lower-space{display:none}
  .bee-home-support{grid-column:1/-1;grid-row:2;min-height:38px;font-size:13px}
 }
 @media (orientation:landscape) and (max-height:600px){
  .bee-home-header{height:50px;padding:0 16px}
  .bee-home-reference .horizon-menu-trigger{width:40px;height:40px}
  .bee-home-intro{padding:8px 20px 10px}
  .bee-home-intro h1{font-size:clamp(21px,5vh,29px);margin-bottom:4px}
  .bee-home-intro p{margin-top:4px;font-size:clamp(11px,2.8vh,14px)}
  .bee-home-status{font-size:10px;padding:3px 8px}
  .bee-home-main{grid-template-columns:minmax(130px,34vh) minmax(0,1fr);padding:8px 20px 6px;column-gap:clamp(14px,3vw,30px)}
  .bee-home-emblem{width:min(44vh,190px)}
  .bee-home-copy h2{font-size:clamp(18px,4.2vh,23px);margin-bottom:5px}
  .bee-home-copy p{font-size:clamp(12px,2.8vh,15px);line-height:1.35}
  .bee-home-support{min-height:28px;font-size:11px;padding:0 8px}
 }
 @media(prefers-reduced-motion:reduce){.bee-home-reference *{scroll-behavior:auto!important}}

 `]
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
