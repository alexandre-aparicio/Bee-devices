import { CommonModule } from "@angular/common";
import { Component, ViewEncapsulation } from "@angular/core";
import { TimeTrackingComponent } from "../../time-tracking.component";
import { BeeHorizonIconComponent } from "./bee-horizon-icon.component";
import { DeviceTemplateBase } from "../device-template-base";

@Component({
 selector: "bee-horizon-template", standalone: true, imports: [CommonModule, TimeTrackingComponent, BeeHorizonIconComponent], encapsulation: ViewEncapsulation.None,
 template: `
 <ng-container *ngIf="client.status === 'active'">
  <div class="horizon-backdrop" *ngIf="menuOpen" (click)="menuOpenChange.emit(false)">
   <nav class="horizon-menu" aria-label="Menú principal" (click)="$event.stopPropagation()">
    <div class="horizon-menu-head"><div class="horizon-brand"><span class="horizon-logo"><svg viewBox="0 0 32 32"><path d="M16 3 27 9.5v13L16 29 5 22.5v-13L16 3Z"/><path d="m11 12 5-3 5 3v8l-5 3-5-3v-8Z"/></svg></span><span><b>BEE</b><small>DEVICES</small></span></div><button class="horizon-close" type="button" (click)="menuOpenChange.emit(false)" aria-label="Cerrar">×</button></div>
    <div class="horizon-user"><span class="horizon-avatar">{{initials}}</span><span><b>{{client.device?.name || deviceName}}</b><small>Dispositivo sincronizado</small></span><i></i></div>
    <p class="horizon-label">ESPACIO DE TRABAJO</p>
    <button class="horizon-menu-item" [class.selected]="activeSection === 'home'" type="button" (click)="selectHome()"><span class="horizon-icon"><bee-horizon-icon name="home" [size]="19"/></span>Inicio <b>›</b></button>
    <div class="horizon-group" *ngIf="canShowTimeTracking"><p class="horizon-label">CONTROL HORARIO</p>
     <button class="horizon-menu-item" *ngIf="canClockIn || canClockOut" type="button" [class.selected]="activeSection === 'time-tracking' && timeTrackingView === 'clock'" (click)="openTimeTracking('clock')"><span class="horizon-icon"><bee-horizon-icon name="clock" [size]="19"/></span>Entrada / Salida <b>›</b></button>
     <button class="horizon-menu-item" *ngIf="canRead" type="button" [class.selected]="activeSection === 'time-tracking' && timeTrackingView === 'history'" (click)="openTimeTracking('history')"><span class="horizon-icon"><bee-horizon-icon name="history" [size]="19"/></span>Jornadas <b>›</b></button>
    </div>
    <div class="horizon-menu-bottom"><div class="horizon-connected"><i></i><span><b>Conectado a Bee Core</b><small>{{client.capabilities.length}} permisos disponibles</small></span></div><button class="horizon-refresh" type="button" (click)="requestRefresh()" [disabled]="busy"><svg viewBox="0 0 24 24"><path d="M20 7v5h-5M4 17v-5h5M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3"/></svg>Actualizar dispositivo</button></div>
   </nav>
  </div>

  <main class="bee-home-reference" *ngIf="activeSection === 'home'">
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
   <section class="bee-home-intro">
    <h1>¡Hola, {{client.ownerSummary?.name?.trim() || 'Desconocido'}}!</h1>
    <div class="bee-home-status"><i></i>Dispositivo vinculado con Bee Core</div>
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
    <div class="bee-home-copy"><h2>Todo listo para comenzar</h2><p>Tu dispositivo está sincronizado y configurado<br class="bee-home-wide-break"/> correctamente. Cuando comience tu turno, pulsa el<br class="bee-home-wide-break"/> botón de abajo para registrar tu entrada.</p></div>
    <div class="bee-home-lower-space" aria-hidden="true"></div>
    <footer class="bee-home-support"><span class="bee-home-help-icon">?</span><span>Ayuda y soporte</span></footer>
   </section>
  </main>
  <main class="horizon-tracking" *ngIf="activeSection === 'time-tracking' && canShowTimeTracking"><div class="horizon-back"><button type="button" (click)="selectHome()">← Inicio</button><small>{{timeTrackingView === 'history' ? 'HISTORIAL' : 'CONTROL HORARIO'}}</small></div><bee-time-tracking [initialView]="timeTrackingView"></bee-time-tracking></main>
 </ng-container>`,
 styles:[`
 .horizon-menu-trigger{position:fixed;z-index:850;top:max(17px,env(safe-area-inset-top));left:17px;width:46px;height:46px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:5px;border:1px solid #ffffff38;border-radius:15px;background:#ffffff20;backdrop-filter:blur(14px);box-shadow:0 6px 20px #2c287b25;cursor:pointer}.horizon-menu-trigger span{width:18px;height:2px;border-radius:4px;background:#fff}
 .horizon-backdrop{position:fixed;inset:0;z-index:900;background:#17133d66;backdrop-filter:blur(5px);display:flex}.horizon-menu{width:min(88vw,390px);height:100%;overflow:auto;display:flex;flex-direction:column;padding:calc(env(safe-area-inset-top) + 22px) 22px calc(env(safe-area-inset-bottom) + 20px);background:linear-gradient(160deg,#fff,#fbfaff 65%,#f0efff);border-radius:0 28px 28px 0;box-shadow:20px 0 70px #17133d35;animation:horizon-menu-enter .42s cubic-bezier(.18,.82,.22,1) both}
 .horizon-menu-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:25px}.horizon-brand{display:flex;align-items:center;gap:10px;color:#242342}.horizon-brand>span:last-child{display:grid;gap:1px}.horizon-brand b{font-size:14px;letter-spacing:2px}.horizon-brand small{font-size:9px;letter-spacing:2px;color:#9292ac}.horizon-logo{width:42px;height:42px;display:grid;place-items:center;border-radius:14px;background:linear-gradient(145deg,#7774fa,#514bd4);box-shadow:0 7px 18px #5b56df40}.horizon-logo svg{width:29px;height:29px;fill:none;stroke:#fff;stroke-width:1.6;stroke-linejoin:round}.horizon-close{width:39px;height:39px;border:0;border-radius:13px;background:#f0efff;color:#5b56df;font-size:26px}
 .horizon-user{display:flex;align-items:center;gap:12px;padding:14px;border:1px solid #eae8fa;border-radius:17px;background:#fff}.horizon-avatar{width:43px;height:43px;display:grid;place-items:center;border-radius:14px;background:linear-gradient(145deg,#7774fa,#514bd4);color:#fff;font-size:13px;font-weight:850}.horizon-user>span:nth-child(2){display:grid;gap:4px}.horizon-user b{color:#242342;font-size:13px}.horizon-user small{color:#9898ad;font-size:10px}.horizon-user>i,.horizon-connected>i{width:8px;height:8px;margin-left:auto;border-radius:50%;background:#28b98e;box-shadow:0 0 0 4px #28b98e1c}.horizon-label{margin:27px 0 9px 5px;color:#aaa9bf;font-size:9px;font-weight:900;letter-spacing:1.6px}.horizon-menu-item{width:100%;min-height:54px;display:flex;align-items:center;gap:13px;padding:0 12px;border:1px solid transparent;border-radius:14px;background:transparent;color:#4b4a68;text-align:left;font-size:12px;font-weight:750}.horizon-menu-item.selected{background:#efeeff;border-color:#e5e3ff;color:#514bd4}.horizon-menu-item>b{margin-left:auto;color:#aaa8c2;font-size:20px;font-weight:400}.horizon-icon{width:34px;height:34px;display:grid;place-items:center;border-radius:11px;background:#f0efff;color:#625bf6}.horizon-icon svg,.horizon-device-icon svg,.horizon-shield svg,.horizon-card-icon svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.horizon-group{margin-top:7px;padding-top:4px;border-top:1px solid #efedf7}.horizon-menu-bottom{margin-top:auto;padding-top:22px}.horizon-connected{display:flex;align-items:center;gap:10px;padding:13px;border-radius:14px;background:#edfaf5}.horizon-connected>span{display:grid;gap:4px}.horizon-connected b{font-size:11px;color:#287b68}.horizon-connected small{font-size:9px;color:#77a99c}.horizon-refresh{width:100%;display:flex;align-items:center;gap:10px;margin-top:10px;padding:12px;border:1px solid #e9e7f8;border-radius:13px;background:#fff;color:#5b56df;font-size:11px;font-weight:800}.horizon-refresh svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8}.horizon-refresh:disabled{opacity:.5}
 .horizon-shell{width:min(760px,100%);min-height:100vh;margin:0 auto;padding:0 0 30px;background:#f1f2f4}.horizon-hero{position:relative;isolation:isolate;overflow:hidden;min-height:360px;padding:calc(env(safe-area-inset-top) + 82px) 24px 25px;border-radius:0 0 32px 32px;background:linear-gradient(155deg,#6d6bf0,#625ee9 48%,#5a56e0);color:#fff;box-shadow:0 12px 35px #5b56e02b}.horizon-orbit{position:absolute;z-index:-1;border:1px solid #ffffff20;border-radius:50%;pointer-events:none}.orbit-a{width:280px;height:280px;right:-110px;top:15px;box-shadow:0 0 0 25px #ffffff08,0 0 0 52px #ffffff05}.orbit-b{width:130px;height:130px;right:35px;bottom:-75px;background:#ffffff09}.horizon-hero-meta{display:flex;align-items:center;justify-content:space-between;gap:9px}.horizon-hero-meta>span{font-size:8px;letter-spacing:1.3px;font-weight:850;color:#ffffffb8}.horizon-hero-meta>span i{display:inline-block;width:3px;height:3px;margin:0 4px 2px;border-radius:50%;background:#fff}.horizon-hero-meta>b{display:flex;align-items:center;gap:6px;padding:7px 9px;border:1px solid #ffffff35;border-radius:30px;background:#ffffff17;font-size:8px}.horizon-hero-meta>b i{width:6px;height:6px;border-radius:50%;background:#82f2d0}.horizon-hero>p{margin:31px 0 8px;color:#ffffffbd;font-size:13px}.horizon-hero h1{margin:0;font-size:clamp(35px,8vw,48px);line-height:1.02;letter-spacing:-1.8px;font-weight:800}.horizon-hero h1 em{font-style:normal;color:#e3e2ff}.horizon-hero>small{display:block;margin:13px 0 24px;color:#ffffffc9;font-size:12px}.horizon-device{display:flex;align-items:center;gap:12px;padding:13px;border:1px solid #ffffff2b;border-radius:17px;background:#ffffff18;backdrop-filter:blur(12px)}.horizon-device-icon{width:43px;height:43px;display:grid;place-items:center;border-radius:13px;background:#ffffff20}.horizon-device-icon svg{width:31px;height:31px;stroke:#fff}.horizon-device>span:nth-child(2){display:grid;gap:4px}.horizon-device b{font-size:11px}.horizon-device small{font-size:9px;color:#ffffffb8}.horizon-device strong{margin-left:auto}
 .horizon-section-title{display:flex;align-items:end;justify-content:space-between;padding:27px 23px 13px}.horizon-section-title small{color:#9695b0;font-size:8px;font-weight:900;letter-spacing:1.5px}.horizon-section-title h2{margin:6px 0 0;color:#17172e;font-size:19px;letter-spacing:-.6px}.horizon-section-title>i{width:7px;height:7px;margin-bottom:5px;border-radius:50%;background:#6b67ec;box-shadow:0 0 0 5px #6b67ec17}
 .horizon-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;padding:0 16px}.horizon-card{position:relative;min-height:185px;display:flex;flex-direction:column;align-items:flex-start;padding:16px;border:1px solid #ebeaf5;border-radius:21px;background:#fff;text-align:left;box-shadow:0 5px 18px #28244b08;cursor:pointer;transition:transform .18s,box-shadow .18s}.horizon-card:hover{transform:translateY(-3px);box-shadow:0 12px 26px #28244b12}.horizon-card-icon{width:43px;height:43px;display:grid;place-items:center;border-radius:14px;background:#efeeff;color:#5b56df}.horizon-card-arrow{position:absolute;right:17px;top:20px;color:#b0aec8}.horizon-card>b{margin-top:16px;color:#242342;font-size:13px}.horizon-card>small{margin-top:7px;color:#9695a9;font-size:10px;line-height:1.5}.horizon-card>strong{display:flex;gap:8px;margin-top:auto;padding-top:12px;color:#5b56df;font-size:9px}.horizon-card>strong i{font-style:normal;font-size:14px}.horizon-card.history .horizon-card-icon{background:#f4eaff;color:#9b56d9}.horizon-empty{grid-column:1/-1;display:grid;gap:9px;padding:23px;border:1px dashed #d9d7f0;border-radius:18px;background:#fff}.horizon-empty b{color:#272644;font-size:13px}.horizon-empty small{color:#9291a7;font-size:11px;line-height:1.5}
 .horizon-status{margin:16px;padding:18px;border:1px solid #ebeaf5;border-radius:21px;background:#fff;box-shadow:0 5px 18px #28244b07}.horizon-status-head{display:flex;align-items:center;gap:11px}.horizon-shield{width:40px;height:40px;display:grid;place-items:center;border-radius:13px;background:#eaf8f1;color:#21966f}.horizon-status-head>span:nth-child(2){display:grid;gap:4px}.horizon-status-head small{color:#a09fb1;font-size:8px;letter-spacing:1px;font-weight:900}.horizon-status-head b{color:#292744;font-size:12px}.horizon-status-head em{margin-left:auto;padding:7px 9px;border-radius:20px;background:#f2f0ff;color:#625bf6;font-size:9px;font-style:normal;font-weight:850}.horizon-permissions{display:flex;flex-wrap:wrap;gap:7px;margin-top:15px}.horizon-permissions span{display:flex;align-items:center;gap:6px;padding:7px 9px;border:1px solid #dff1e9;border-radius:30px;background:#f5fbf8;color:#478a73;font-size:9px}.horizon-permissions i{font-style:normal;color:#21a276;font-weight:900}.horizon-status>p{color:#9998aa;font-size:10px}.horizon-update{display:flex;justify-content:space-between;width:100%;margin-top:15px;padding:12px 0 0;border:0;border-top:1px solid #f0eff6;background:none;color:#625bf6;font-size:10px;font-weight:850}.horizon-footer{display:flex;justify-content:space-between;padding:9px 22px 18px;color:#aaa9b9}.horizon-footer b{font-size:9px;letter-spacing:1.5px;color:#7773d8}.horizon-footer span{font-size:9px}
 .horizon-tracking{width:min(760px,100%);min-height:100vh;margin:0 auto;padding:calc(env(safe-area-inset-top) + 18px) 12px 35px;background:#f1f2f4}.horizon-back{display:flex;align-items:center;justify-content:space-between;padding:0 6px 14px}.horizon-back button{border:0;border-radius:11px;padding:9px 12px;background:#efeeff;color:#5b56df;font-size:10px;font-weight:850}.horizon-back small{color:#aaa9b9;font-size:8px;font-weight:900;letter-spacing:1.3px}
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
 .bee-home-reference{width:100%;min-height:100vh;min-height:100dvh;margin:0 auto;display:flex;flex-direction:column;overflow:hidden;background:#f3f4f7;color:#151923;font-family:inherit}
 .bee-home-header{position:relative;z-index:2;flex:0 0 auto;height:72px;padding:0 20px;display:grid;grid-template-columns:48px 1fr 48px;align-items:center;background:#fff;border-bottom:1px solid #e5e6e9}
 .bee-home-reference .horizon-menu-trigger{position:relative;top:auto;left:auto;z-index:3;width:42px;height:42px;display:flex;gap:4px;border:0;border-radius:0;background:transparent;backdrop-filter:none;box-shadow:none;padding:8px;align-items:flex-start}
 .bee-home-reference .horizon-menu-trigger span{width:23px;height:2.2px;background:#1c2028;border-radius:2px}
 .bee-home-wordmark{display:flex;justify-content:center;align-items:center;gap:7px;color:#161b26;font-size:21px;font-weight:750;letter-spacing:-.7px;white-space:nowrap}
 .bee-home-wordmark svg{width:29px;height:34px;color:#151b27}
 .bee-home-settings{width:44px;height:44px;justify-self:end;display:grid;place-items:center;border-radius:50%;background:#f0effb;color:#625bb1}
 .bee-home-settings svg{width:25px;height:25px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
 .bee-home-intro{flex:0 0 auto;padding:28px 25px 26px;background:#f3f4f7}
 .bee-home-intro h1{margin:0 0 8px;color:#171c27;font-size:clamp(29px,7vw,37px);line-height:1.14;font-weight:760;letter-spacing:-1.1px}
 .bee-home-status{width:max-content;max-width:100%;display:flex;align-items:center;gap:7px;padding:5px 10px;border-radius:20px;background:#d9f1e5;color:#276b4f;font-size:13px;line-height:1.25}
 .bee-home-status i{width:8px;height:8px;border-radius:50%;background:#39a879;box-shadow:0 0 0 3px #39a87920}
 .bee-home-intro p{margin:10px 0 0;color:#626875;font-size:18px;line-height:1.35;text-transform:capitalize}
 .bee-home-main{flex:1 0 auto;min-height:calc(100dvh - 230px);display:flex;flex-direction:column;align-items:center;margin:0;padding:62px 18px 22px;border-radius:26px 26px 0 0;background:linear-gradient(180deg,#fff 0%,#fff 72%,#f2f3f8 72%,#f2f3f8 100%)}
 .bee-home-emblem{position:relative;width:min(78vw,330px);aspect-ratio:1;display:grid;place-items:center;flex:none;margin:0 auto 34px}
 .bee-home-ring{position:absolute;left:50%;top:50%;border:2px solid #dcd9f1;border-radius:50%;transform:translate(-50%,-50%)}
 .bee-home-ring.ring-outer{width:94%;height:94%;opacity:.55}.bee-home-ring.ring-middle{width:78%;height:78%;border-color:#d6d1f2;box-shadow:0 0 30px #a59bed35}.bee-home-ring.ring-inner{width:65%;height:65%;border-color:#e4e0f6;box-shadow:0 0 28px #9b91e52b}
 .bee-home-hex{position:relative;width:65%;height:65%;overflow:visible;filter:drop-shadow(0 10px 10px #756cb52b)}
 .bee-home-hex .hex-shadow{fill:#e9e7fa;stroke:#c6c1e9;stroke-width:2}.bee-home-hex .hex-border{fill:#fff;stroke:#c7c2e9;stroke-width:3}.bee-home-hex .hex-inset{fill:#fdfdff;stroke:#d9d5f0;stroke-width:2.5}
 .bee-home-mark{fill:none;stroke:#aaa5d4;stroke-width:4;stroke-linecap:round;stroke-linejoin:round}
 .bee-home-copy{text-align:center;width:100%;max-width:520px}.bee-home-copy h2{margin:0 0 12px;color:#171d29;font-size:clamp(22px,5.3vw,27px);line-height:1.25;font-weight:680;letter-spacing:-.55px}.bee-home-copy p{margin:0 auto;color:#222833;font-size:clamp(15px,3.8vw,19px);line-height:1.48;font-weight:400}
 .bee-home-lower-space{flex:1 0 75px;width:100%;min-height:75px}.bee-home-support{width:100%;min-height:52px;display:flex;justify-content:flex-end;align-items:center;gap:9px;padding:0 8px;color:#626875;font-size:15px}.bee-home-help-icon{width:19px;height:19px;display:inline-grid;place-items:center;border:1.7px solid #687080;border-radius:50%;font-size:13px;font-weight:650;line-height:1}
 @media(max-width:430px){.bee-home-header{height:68px;padding:0 15px}.bee-home-wordmark{font-size:19px}.bee-home-intro{padding:27px 24px 25px}.bee-home-main{padding:55px 15px 20px}.bee-home-emblem{width:min(82vw,320px);margin-bottom:30px}.bee-home-copy p{font-size:16px}.bee-home-wide-break{display:none}}
 @media(min-width:700px){.bee-home-reference{max-width:520px;box-shadow:0 0 0 1px #e6e7eb}.bee-home-intro{padding-left:30px}.bee-home-main{padding-top:65px}}
 @media (orientation:landscape){
  .bee-home-reference{width:100%;max-width:none;min-height:100dvh;height:auto;overflow:visible}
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
 get todayLabel(): string { return new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()); }
 get initials(): string { const name=this.client.device?.name || this.deviceName || "Bee"; return name.trim().split(/\\s+/).slice(0,2).map(part=>part.charAt(0).toUpperCase()).join("") || "B"; }
}
