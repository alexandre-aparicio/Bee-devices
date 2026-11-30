import { CommonModule } from "@angular/common";
import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { BarcodeFormat, BarcodeScanner } from "@capacitor-mlkit/barcode-scanning";
import { App } from "@capacitor/app";
import type { PluginListenerHandle } from "@capacitor/core";
import { ConnectedDevicesClient } from "./connected-devices.client";
import { DeviceTemplateComponent } from "./templates/device-template.component";
import { resolveDeviceTemplate } from "./templates/template.registry";
import { APP_BUILD, APP_VERSION } from "./build-info";
import { BeePairingDialogComponent } from "./pairing/bee-pairing-dialog.component";
import { BeePendingApprovalComponent } from "./pairing/bee-pending-approval.component";

@Component({
  selector: "bee-root",
  standalone: true,
  imports: [CommonModule, FormsModule, DeviceTemplateComponent, BeePairingDialogComponent, BeePendingApprovalComponent],
  template: `
    <div class="app-shell" [attr.data-template]="activeTemplate.id" [ngClass]="'template-' + activeTemplate.id">
      <header class="topbar" *ngIf="client.status === 'active' && activeTemplate.id !== 'bee-horizon'">
        <div class="brand"><div class="brand-mark"><span></span><span></span><span></span></div><div class="brand-copy"><span>BEE PROJECTS</span><strong>Devices</strong></div></div>
        <div class="connection-state connected"><i></i> SINCRONIZADO</div>
      </header>

      <main class="linking-screen" *ngIf="client.status === 'unpaired'">
        <header class="linking-header">
          <div class="linking-heading"><h1>Bee Device</h1><p>Vinculación</p></div>
          <button class="linking-info" type="button" aria-label="Información" title="Información sobre la vinculación">i</button>
        </header>
        <section class="linking-card">
          <div class="linking-illustration" role="img" aria-label="Dispositivo Bee buscando una conexión">
            <svg class="pairing-device-svg" viewBox="0 0 240 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <g class="device-group">
                <path fill="#E9ECEF" stroke="#8D99AE" stroke-width="2.5" stroke-linejoin="round" d="M22 102v32c0 5 3 9 8 12l48 28c6 3 14 3 20 0l50-29c5-3 8-7 8-12v-32z"/>
                <path fill="#F8F9FA" stroke="#8D99AE" stroke-width="2.5" stroke-linejoin="round" d="m88 62 60 34c6 3 6 11 0 14l-50 29c-6 3-14 3-20 0l-50-29c-6-3-6-11 0-14l50-34c3-2 7-2 10 0z"/>
                <path fill="#ADB5BD" stroke="#6C757D" stroke-width="1.5" d="m36 126 18 10c3 2 3 7 0 9l-18-10c-3-2-3-7 0-9z"/>
                <path fill="#CED4DA" d="M56 112a4 2.5 0 1 1 8 0 4 2.5 0 1 1-8 0z"/>
                <path fill="#8D99AE" d="M82 92c5-3 12-1 14 3s-2 9-8 11l-8 3-4-3 6-4c-4-3-4-8 0-10z"/>
                <path fill="none" stroke="#8D99AE" stroke-width="2" d="M85 91c-4-9-15-11-17-5s6 9 14 8m9 0c7-7 17-4 16 2s-10 5-15 2"/>
              </g>
              <path class="link-line" fill="none" stroke="#6C757D" stroke-width="2" stroke-dasharray="5 5" d="m132 86 54-40"/>
              <g class="wave-inner"><path fill="none" stroke="#CED4DA" stroke-width="2" stroke-linecap="round" d="M112 62c20-14 46-10 60 10"/></g>
              <g class="wave-outer"><path fill="none" stroke="#DEE2E6" stroke-width="2" stroke-linecap="round" d="M98 46c30-20 70-14 90 16"/></g>
              <g class="sparks-group" fill="none" stroke="#ADB5BD" stroke-width="2" stroke-linecap="round"><path d="m142 64-4-6m14 3 1-7m6 13 6-3m-25 7-7 1m13 6-3 6"/></g>
              <g class="badge-group">
                <path fill="#F9E8B2" d="M178 36a20 20 0 1 1 40 0 20 20 0 1 1-40 0z"/>
                <g fill="none" stroke="#C99A2E" stroke-width="2.5" stroke-linecap="round"><path d="m192 41-3 3c-2 2-5 2-7 0s-2-5 0-7l4-4c2-2 5-2 7 0m11-2 3-3c2-2 5-2 7 0s2 5 0 7l-4 4c-2 2-5 2-7 0m-14-12 18 18"/></g>
              </g>
            </svg>
          </div>
          <h2>Dispositivo no vinculado</h2>
          <p class="linking-copy">Este dispositivo aún no está conectado a Bee Core. Vincula tu dispositivo para comenzar a registrar tus horas de trabajo en tiempo real.</p>
          <p class="linking-instructions">Enciende el dispositivo Bee Devices y pulsa el botón de abajo para buscar y sincronizar vía Bluetooth.</p>
          <div class="linking-status"><span></span><span>Estado: <strong>Desconectado</strong></span></div>
          <button type="button" class="linking-sync" (click)="openPairing()" [disabled]="busy"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3"/></svg><span>Sincronizar</span></button>
          
        </section>
      </main>

      <bee-pairing-dialog
        *ngIf="pairingOpen && client.status === 'unpaired'"
        [deviceName]="deviceName"
        [apiUrl]="apiUrl"
        [busy]="busy"
        [error]="error"
        (deviceNameChange)="deviceName = $event"
        (apiUrlChange)="apiUrl = $event"
        (apiUrlCommit)="validateApiUrl()"
        (scan)="scanAndPair()"
        (close)="closePairing()">
      </bee-pairing-dialog>

      <bee-pending-approval
        *ngIf="client.status === 'pending'"
        [deviceName]="deviceName"
        [userLabel]="pendingUserLabel"
        [userEmail]="pendingUserEmail"
        [requestedAt]="pendingRequestedAt"
        [deviceId]="client.pendingDeviceId"
        [checking]="checkingApproval"
        [error]="error"
        (check)="checkPendingApproval()"
        (help)="showSupportInformation()"
        (back)="checkPendingApproval()">
      </bee-pending-approval>

      <bee-device-template
        *ngIf="client.status === 'active'"
        [templateId]="activeTemplate.id"
        [client]="client"
        [busy]="busy"
        [deviceName]="deviceName"
        [activeSection]="activeSection"
        [timeTrackingView]="timeTrackingView"
        [menuOpen]="menuOpen"
        (activeSectionChange)="activeSection = $event"
        (timeTrackingViewChange)="timeTrackingView = $event"
        (menuOpenChange)="menuOpen = $event"
        (refreshRequested)="refresh()"
        (supportRequested)="showSupportInformation()"
      ></bee-device-template>
      <footer class="app-version-footer"><span>Bee Devices</span><span>v{{ appVersion }}</span></footer>
    </div>
`,
  styles: [`
    :host { display:block; min-height:100vh; }
    .app-shell { min-height:100vh; }
    .app-shell:has(.bee-horizon-layout), .app-shell:has(.linking-screen) { height:100vh; height:100dvh; min-height:0; overflow:hidden; display:flex; flex-direction:column; }
    .template-bee-horizon .app-version-footer { display:none; }
    .topbar { height:78px; padding:0 clamp(22px,6vw,92px); display:flex; align-items:center; justify-content:space-between; background:#11142b; color:#fff; }
    .brand { display:flex; align-items:center; gap:12px; }
    .brand-mark { width:34px; height:34px; border-radius:11px; background:linear-gradient(145deg,#8b83ff,#5149e8); display:flex; align-items:center; justify-content:center; gap:2px; transform:rotate(-8deg); }
    .brand-mark span { width:4px; height:13px; border-radius:5px; background:#fff; display:block; }
    .brand-mark span:nth-child(2) { height:19px; }.brand-mark span:nth-child(3) { height:10px; }
    .brand-copy { display:flex; flex-direction:column; gap:1px; }.brand-copy span { font-size:9px; letter-spacing:2px; color:#9da1bd; font-weight:800; }.brand-copy strong { font-size:18px; letter-spacing:-.4px; }
    .connection-state { display:flex; align-items:center; gap:9px; border:1px solid #343853; border-radius:30px; padding:9px 14px; color:#c2c5d6; font-size:12px; font-weight:650; }
    .connection-state i { width:7px; height:7px; border-radius:50%; background:#969bb1; }
    .connection-state.connected i { background:#35d8b8; box-shadow:0 0 0 4px #35d8b822; }.connection-state.waiting i { background:#f4bd58; }
    .content { width:min(1120px, calc(100% - 44px)); margin:0 auto; }
    .welcome { margin:40px 0 26px; min-height:340px; border-radius:25px; padding:44px 54px; overflow:hidden; position:relative; background:linear-gradient(115deg,#22264b 0%,#292d59 53%,#514be0 100%); color:#fff; display:flex; align-items:center; }
    .welcome-copy { position:relative; z-index:2; width:60%; max-width:620px; }.eyebrow,.step-label { font-size:10px; letter-spacing:1.9px; font-weight:850; color:#aeb0ff; }.eyebrow { display:flex; align-items:center; gap:9px; }.eyebrow-line { display:inline-block; width:24px; height:2px; background:#42ddc7; }
    h1 { margin:19px 0 14px; font-size:clamp(34px,4.2vw,53px); line-height:1.08; letter-spacing:-2.3px; font-weight:780; }h1 em { font-style:normal; color:#8ee9dc; }
    .welcome-copy>p { max-width:480px; color:#c5c8df; font-size:14px; line-height:1.75; margin:0 0 23px; }
    .primary-button { height:51px; padding:0 18px; border:0; border-radius:13px; background:#fff; color:#292d63; font-weight:800; display:inline-flex; align-items:center; gap:12px; cursor:pointer; box-shadow:0 8px 22px #11142b33; transition:transform .18s,box-shadow .18s; }.primary-button:hover:not(:disabled) { transform:translateY(-2px); box-shadow:0 12px 25px #11142b44; }.primary-button:disabled { opacity:.55; cursor:not-allowed; }.button-icon { font-size:24px; line-height:0; color:#625bf6; }.button-arrow { font-size:18px; margin-left:7px; color:#625bf6; }
    .secure-note { margin-top:17px; color:#aeb3d0; font-size:10px; letter-spacing:.2px; }.lock-icon { color:#5ce0cb; margin-right:6px; font-size:15px; }
    .hero-art { position:absolute; width:390px; height:330px; right:22px; top:4px; }.orbit { position:absolute; border:1px solid #ffffff20; border-radius:50%; transform:rotate(-25deg); }.orbit-one { width:310px; height:180px; top:70px; left:45px; }.orbit-two { width:390px; height:240px; top:38px; left:6px; }
    .device-card { position:absolute; width:137px; height:248px; top:43px; left:142px; padding:8px; border-radius:24px; background:linear-gradient(130deg,#d9d9e7,#777b9e 30%,#222642 55%,#aeb1c8); transform:rotate(9deg); box-shadow:0 28px 50px #10132f80; }.device-top { height:13px; display:flex; justify-content:center; align-items:center; gap:6px; }.device-speaker { width:23px; height:3px; background:#272a42; border-radius:5px; }.device-camera { width:4px; height:4px; background:#292d4b; border-radius:50%; }.device-screen { height:207px; border-radius:16px; background:linear-gradient(160deg,#171a35,#252b55); padding:15px 10px; text-align:center; color:#fff; }.screen-logo { font-size:14px; font-weight:800; letter-spacing:.5px; }.mini-bee { color:#4ce0ca; margin-right:4px; }.screen-status { margin-top:15px; font-size:6px; letter-spacing:1px; color:#8de5d9; }.screen-status span { display:inline-block; width:4px; height:4px; border-radius:50%; background:#42d7bb; margin:0 4px 1px 0; }.screen-qr { margin:13px auto 10px; width:66px; height:66px; padding:7px; background:#fff; display:grid; grid-template-columns:repeat(3,1fr); gap:3px; border-radius:5px; }.screen-qr b { background:#282d51; border-radius:1px; }.screen-qr b:nth-child(2n),.screen-qr b:nth-child(5) { background:#fff; border:2px solid #282d51; }.screen-caption { font-size:8px; line-height:1.45; color:#b9c0df; }.device-bottom { height:5px; width:35px; margin:5px auto 0; background:#333750; border-radius:8px; }
    .floating-dot { position:absolute; border-radius:50%; background:#4be0c9; box-shadow:0 0 20px #4be0c955; }.dot-a { width:10px; height:10px; top:64px; right:68px; }.dot-b { width:6px; height:6px; bottom:54px; left:64px; background:#aaa4ff; }.floating-label { position:absolute; right:4px; bottom:47px; background:#fff; color:#3b3e72; border-radius:10px; padding:10px 13px; font-size:10px; font-weight:800; box-shadow:0 9px 25px #10132f44; }.floating-label span { color:#625bf6; margin-right:5px; }
    .workspace-grid { display:grid; grid-template-columns:1fr 1fr; gap:22px; }.panel { background:#fff; border:1px solid #eceef5; border-radius:19px; padding:25px 27px; box-shadow:0 5px 20px #25294b06; }.panel-heading { display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:22px; }.step-label { color:#8a8fa8; font-size:9px; }.panel h2 { margin:7px 0 0; font-size:19px; letter-spacing:-.55px; color:#252943; }.panel-icon { width:35px; height:35px; border-radius:11px; background:#f0efff; color:#625bf6; display:grid; place-items:center; font-size:18px; }.field-label { display:block; font-size:11px; font-weight:800; color:#535a75; margin:0 0 8px; }.text-field { width:100%; height:45px; border:1px solid #e4e6f0; border-radius:10px; outline:none; padding:0 13px; color:#252943; background:#fbfbfe; font-size:13px; transition:border .15s,box-shadow .15s; }.text-field:focus { border-color:#7770fa; box-shadow:0 0 0 3px #625bf618; }.text-field::placeholder { color:#a5a9ba; }.field-help { margin-top:7px; color:#9398ad; font-size:10px; line-height:1.5; }.settings-toggle { margin-top:19px; width:100%; border:0; border-top:1px solid #eff0f5; padding:14px 0 8px; display:flex; justify-content:space-between; color:#515772; font-size:11px; font-weight:750; background:none; cursor:pointer; }.settings-toggle span:last-child { color:#625bf6; font-size:17px; }.server-settings { padding-top:10px; }.server-indicator { display:flex; align-items:center; gap:8px; margin-top:15px; color:#7e849d; font-size:10px; }.server-dot { width:6px; height:6px; border-radius:50%; background:#35c9a9; }
    .status-content { display:flex; gap:15px; align-items:center; min-height:116px; }.status-illustration { width:58px; height:58px; flex:0 0 58px; border-radius:17px; display:grid; place-items:center; font-size:27px; }.status-illustration.idle { color:#7770ed; background:#f0efff; }.status-illustration.pending { color:#c58b2a; background:#fff6e6; }.status-illustration.active { color:#1eaa8e; background:#e9fbf6; }.status-content strong { display:block; color:#303550; font-size:13px; }.status-content p { margin:6px 0 0; color:#858ba1; font-size:11px; line-height:1.6; }.status-actions { display:flex; align-items:center; gap:14px; border-top:1px solid #eff0f5; padding-top:15px; }.secondary-button { background:#f0efff; border:0; color:#5c55e9; padding:10px 13px; border-radius:9px; font-size:10px; font-weight:800; cursor:pointer; }.secondary-button:disabled,.text-button:disabled { opacity:.5; cursor:not-allowed; }.text-button { border:0; background:none; font-size:10px; font-weight:800; cursor:pointer; }.danger { color:#d35e70; }
    .capabilities-panel { margin-top:22px; }.capabilities-panel .panel-heading { margin-bottom:9px; }.permission-count { border-radius:20px; background:#eafaf6; color:#1c9b82; padding:7px 11px; font-size:10px; font-weight:850; }.section-description { color:#8389a0; font-size:11px; line-height:1.65; margin:0 0 17px; }.capability-list { display:flex; flex-wrap:wrap; gap:9px; }.capability-badge { display:inline-flex; align-items:center; gap:7px; border:1px solid #ccefe5; background:#effbf7; color:#237e6d; border-radius:999px; padding:9px 13px; font-size:11px; font-weight:800; }.capability-badge span { width:17px; height:17px; border-radius:50%; display:grid; place-items:center; background:#d6f5e9; color:#169a7e; font-size:10px; }.empty-capabilities { display:flex; align-items:center; gap:14px; padding:18px; border-radius:12px; background:#f8f8fc; }.empty-capabilities>span { width:38px; height:38px; flex:0 0 38px; display:grid; place-items:center; border-radius:12px; color:#7770ed; background:#eeedff; font-size:21px; }.empty-capabilities strong { color:#434963; font-size:11px; }.empty-capabilities p { margin:5px 0 0; color:#8b90a5; font-size:10px; line-height:1.5; }.device-meta { border-top:1px solid #eff0f5; padding-top:13px; margin-top:18px; display:flex; gap:22px; flex-wrap:wrap; color:#8c91a6; font-size:10px; }.device-meta code { color:#656b85; }.device-meta strong { color:#555b75; }
    .feedback { margin-top:17px; padding:13px 15px; border-radius:12px; display:flex; align-items:flex-start; gap:11px; }.feedback>span { width:21px; height:21px; flex:0 0 21px; display:grid; place-items:center; border-radius:50%; font-weight:900; font-size:12px; }.feedback>div { flex:1; }.feedback strong { font-size:11px; }.feedback p { margin:3px 0 0; font-size:11px; line-height:1.5; }.feedback button { border:0; background:none; font-size:19px; cursor:pointer; }.error-feedback { background:#fff0f1; color:#a93e50; }.error-feedback>span { background:#fbdde1; }.success-feedback { background:#eafaf5; color:#218b76; }.success-feedback>span { background:#d2f5e9; }.success-feedback p { flex:1; }
    .footer { margin:29px 0 20px; padding:18px 2px; border-top:1px solid #e7e9f1; display:flex; justify-content:space-between; gap:10px; color:#969bb0; font-size:10px; }.footer-brand { color:#626984; letter-spacing:1.5px; font-size:9px; font-weight:900; }.footer-bee { color:#625bf6; font-size:15px; margin-right:5px; }.footer b { color:#7b8199; font-weight:700; }
      .menu-trigger{width:42px;height:42px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:5px;border:1px solid #3b405e;border-radius:12px;background:#1b1f3b;color:#fff;cursor:pointer;flex:0 0 42px}.menu-trigger span{display:block;width:17px;height:2px;border-radius:3px;background:#fff}.topbar{gap:14px}.menu-backdrop{position:fixed;inset:0;z-index:900;background:#10132f80;display:flex;align-items:flex-end;justify-content:center;backdrop-filter:blur(3px)}.app-menu{width:min(100%,560px);max-height:78vh;overflow:auto;padding:20px 20px max(24px,env(safe-area-inset-bottom));background:#fff;border-radius:24px 24px 0 0;box-shadow:0 -18px 55px #10132f30;animation:menu-rise .28s cubic-bezier(.2,.8,.2,1) both}.menu-heading{display:flex;align-items:center;justify-content:space-between;margin-bottom:15px;color:#9297aa;font-size:10px;font-weight:900;letter-spacing:1.8px}.menu-heading button{width:34px;height:34px;border:0;border-radius:10px;background:#f1f2f8;color:#626984;font-size:22px;cursor:pointer}.menu-item,.menu-group-title{width:100%;display:flex;align-items:center;gap:12px;min-height:50px;padding:0 13px;border:0;border-radius:12px;background:transparent;color:#343954;text-align:left;font-size:13px;font-weight:800}.menu-item{cursor:pointer}.menu-item.selected,.menu-subitem.selected{background:#f0efff;color:#514bd4}.menu-item-icon{width:30px;height:30px;display:grid;place-items:center;border-radius:9px;background:#eeedff;color:#625bf6;font-size:17px}.menu-group{margin-top:10px;padding-top:12px;border-top:1px solid #eceef5}.menu-group-title{color:#343954}.menu-subitem{width:calc(100% - 42px);margin:3px 0 3px 42px;min-height:43px;display:flex;align-items:center;justify-content:space-between;padding:0 13px;border:0;border-radius:10px;background:transparent;color:#747b94;text-align:left;font-size:12px;font-weight:750;cursor:pointer}.menu-subitem:hover{background:#f7f7fc;color:#514bd4}.menu-subitem span{font-size:19px}@keyframes menu-rise{from{transform:translateY(100%);opacity:.55}to{transform:translateY(0);opacity:1}}.time-tracking-page{padding-top:18px}.time-tracking-page bee-time-tracking{display:block}
    @media (max-width:760px) { .time-tracking-page{padding-top:4px}  .topbar { height:68px; padding:0 14px; }.content { width:calc(100% - 28px); }.welcome { margin:17px 0 15px; min-height:0; padding:30px 24px 32px; border-radius:19px; }.welcome-copy { width:100%; }.welcome-copy>p { max-width:95%; font-size:12px; }.hero-art { opacity:.18; right:-142px; top:18px; transform:scale(.88); transform-origin:top right; }.welcome h1 { font-size:37px; }.secure-note { font-size:9px; }.workspace-grid { grid-template-columns:1fr; gap:13px; }.panel { padding:21px 20px; }.panel h2 { font-size:17px; }.capabilities-panel { margin-top:14px; }.capability-list { grid-template-columns:1fr; }.footer { margin-top:22px; flex-direction:column; }.connection-state { padding:8px 10px; font-size:10px; } }
    @media (prefers-reduced-motion: reduce) { *,*::before,*::after { scroll-behavior:auto!important; transition:none!important; animation:none!important; } }
  `, `
    /* Sistema de plantillas empaquetadas */
    .onboarding-screen,.pending-screen{min-height:100vh;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:34px 24px;background:radial-gradient(circle at 75% 15%,#343a72 0,transparent 35%),linear-gradient(145deg,#11142b,#24294d 62%,#383e79);color:#fff;position:relative;overflow:hidden}
    .onboarding-brand{position:absolute;top:30px;left:clamp(24px,7vw,90px);display:flex;align-items:center;gap:12px;font-size:10px;font-weight:900;letter-spacing:2px;color:#c5c9e6}
    .onboarding-content{width:min(540px,100%);text-align:center;position:relative;z-index:1;padding:30px 0}
    .onboarding-symbol{width:82px;height:82px;border:1px solid #ffffff35;border-radius:26px;margin:0 auto 26px;display:flex;align-items:center;justify-content:center;gap:5px;transform:rotate(-8deg);background:#ffffff0b;box-shadow:0 18px 50px #090b1e55}
    .onboarding-symbol span{width:7px;height:26px;border-radius:8px;background:#45ddc8}.onboarding-symbol span:nth-child(2){height:39px;background:#8b86ff}.onboarding-symbol span:nth-child(3){height:19px}
    .onboarding-kicker{font-size:9px;letter-spacing:2.4px;font-weight:900;color:#8ee9dc;margin:0 0 13px}
    .onboarding-content h1,.device-welcome h1{font-size:clamp(34px,7vw,53px);line-height:1.08;letter-spacing:-2px;margin:0 0 18px;font-weight:800}.onboarding-content h1 em,.device-welcome h1 em{font-style:normal;color:#8ee9dc}
    .onboarding-description{max-width:430px;margin:0 auto 28px;color:#c2c7df;font-size:14px;line-height:1.8}
    .sync-button{min-width:205px;justify-content:center}.onboarding-security{margin:19px 0 0;color:#9da5c8;font-size:10px}
    .onboarding-footer{position:absolute;bottom:25px;font-size:9px;letter-spacing:2px;color:#8990b4;font-weight:850}.onboarding-footer span{color:#4dddc9;margin:0 7px}
    .pairing-backdrop{position:fixed;inset:0;z-index:1200;background:#e9ebefcc;display:flex;align-items:center;justify-content:center;padding:12px;backdrop-filter:blur(3px);animation:pair-fade .18s ease both}
    .pairing-dialog{position:relative;width:min(576px,100%);height:min(100%,calc(100dvh - 24px));max-height:900px;overflow:auto;background:#f2f3f5;border:6px solid #bfc3cc;border-radius:36px;padding:82px 22px 24px;box-shadow:0 18px 55px #22263818;animation:pair-diagonal .48s cubic-bezier(.18,.78,.22,1) both}
    .pairing-close{position:absolute;top:22px;left:22px;width:56px;height:56px;border:0;border-radius:50%;background:#fff;color:#343b4b;box-shadow:0 2px 7px #20283a20;display:grid;place-items:center;cursor:pointer;z-index:2}
    .pairing-close svg{width:25px;height:25px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}
    .pairing-dialog-content{text-align:left;padding-top:0}.pairing-heading h2{margin:0 0 13px;color:#171f30;font-size:clamp(23px,5vw,32px);font-weight:750;letter-spacing:-.8px}.pairing-heading p{margin:0 0 34px;color:#303746;font-size:clamp(15px,3.8vw,22px);line-height:1.48}
    .pairing-form-card,.pairing-device-hint{background:#fff;border:1px solid #e6e7eb;border-radius:24px;box-shadow:0 3px 8px #1c243010;padding:22px 21px}
    .pairing-brand{display:inline-flex;align-items:center;gap:9px;padding:8px 13px;border:1px solid #d9dce3;border-radius:12px;background:#fafbfc;color:#555d6d;font-size:17px;letter-spacing:.2px;margin-bottom:25px}
    .pairing-bee-mark{display:grid;place-items:center;color:#7068d8}.pairing-bee-mark svg{width:27px;height:27px}
    .pairing-field-label{display:block;color:#111827;font-size:19px;font-weight:650;margin:0 0 8px}.pairing-field-hint{display:block;color:#4f5664;font-size:17px;margin-bottom:12px}
    .pairing-input-wrap{height:66px;border:1.5px solid #b9bdc4;border-radius:13px;display:flex;align-items:center;gap:12px;padding:0 15px;background:#fff;color:#667080}
    .pairing-input-wrap svg{width:25px;height:25px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .pairing-input-wrap input{min-width:0;width:100%;border:0;outline:0;background:transparent;color:#4d5564;font:inherit;font-size:17px}
    .pairing-input-wrap input::placeholder{color:#737b88}.api-label{margin-top:25px}.api-input-wrap{cursor:pointer}.api-input-wrap input[readonly]{cursor:pointer}.api-input-wrap.api-editing{border-color:#6862df;box-shadow:0 0 0 2px #6862df18}
    .https-pill,.api-edit-hint{flex:none;padding:7px 10px;border-radius:9px;background:#f0f1f3;color:#4c5360;font-size:12px;white-space:nowrap}
    .pair-scan-button{width:100%;height:67px;margin-top:32px;border:0;border-radius:13px;background:linear-gradient(105deg,#6862e8,#5c56df);color:#fff;display:flex;align-items:center;justify-content:center;gap:12px;font-size:19px;font-weight:700;cursor:pointer;box-shadow:none}
    .pair-scan-button svg{width:27px;height:27px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .pair-scan-button:disabled{opacity:.48;cursor:not-allowed}
    .pairing-divider{display:flex;align-items:center;gap:10px;margin:23px 0 22px;color:#777e8a}.pairing-divider span{height:1px;background:#d7d9de;flex:1}.pairing-divider em{font-size:16px;font-style:normal;white-space:nowrap}
    .pairing-help-link{display:block;margin:0 auto 17px;border:0;background:transparent;color:#6660b9;font-size:17px;cursor:pointer;padding:5px}
    .pairing-help-copy{font-size:13px;line-height:1.5;color:#687080;text-align:center;margin:0 0 12px}
    .pairing-error{color:#c94c60;font-size:13px;line-height:1.5;margin:12px 0 0}
    .pairing-device-hint{margin-top:25px;min-height:110px;display:grid;place-items:center;padding:12px}.pairing-device-hint svg{width:150px;height:82px}
    @media(max-width:420px){.pairing-dialog{padding:82px 16px 20px;border-width:5px;border-radius:32px}.pairing-form-card{padding:18px 16px}.pairing-heading p{margin-bottom:26px}.pairing-field-label{font-size:17px}.pairing-field-hint{font-size:15px}.pairing-input-wrap{height:60px}.pairing-input-wrap input{font-size:15px}.pair-scan-button{height:60px;font-size:17px}.pairing-divider em{font-size:13px}.pairing-help-link{font-size:15px}}
    @media(max-height:700px){.pairing-dialog{padding-top:72px}.pairing-heading p{margin-bottom:18px}.pairing-form-card{padding:16px}.pairing-brand{margin-bottom:15px}.pairing-input-wrap{height:54px}.pairing-device-hint{min-height:80px;margin-top:14px}}
    .pending-screen{background:radial-gradient(circle at 50% 30%,#30365f 0,transparent 42%),#141832}.pending-card{width:min(440px,100%);text-align:center;padding:35px 25px}.pending-orbit{width:92px;height:92px;border:1px solid #ffffff2c;border-radius:50%;margin:0 auto 28px;display:grid;place-items:center;position:relative}.pending-orbit:before,.pending-orbit:after{content:"";position:absolute;inset:10px;border:1px solid #ffffff26;border-radius:50%}.pending-orbit span{width:16px;height:16px;border-radius:50%;background:#f1bd61;box-shadow:0 0 0 10px #f1bd6120,0 0 30px #f1bd6180;animation:pending-pulse 1.8s ease-in-out infinite}
    .pending-card h1{font-size:30px;letter-spacing:-1px;margin:0 0 10px}.pending-card>p:not(.onboarding-kicker){color:#b9bfd8;font-size:12px;line-height:1.7}.pending-status{display:inline-flex;align-items:center;gap:9px;padding:12px 16px;margin:18px 0 4px;border:1px solid #f1bd6144;background:#f1bd6110;border-radius:30px;color:#f5d18d;font-size:11px}.pending-pulse{width:7px;height:7px;border-radius:50%;background:#f1bd61;box-shadow:0 0 0 4px #f1bd6120}.pending-help{max-width:350px;margin:12px auto 22px}.pending-server{display:flex;align-items:center;justify-content:center;gap:8px;color:#9098ba;font-size:10px}
    .topbar{position:relative}.template-bee-horizon .topbar{justify-content:flex-start}.template-bee-horizon .connection-state{margin-left:auto}
    .menu-backdrop{position:fixed;inset:0;z-index:900;background:#10132fbb;display:flex;backdrop-filter:blur(7px)}
    .bee-horizon-backdrop{align-items:stretch;justify-content:stretch}.bee-horizon-panel{position:relative;width:100%;height:100%;max-height:none;overflow:auto;border-radius:0;padding:100px clamp(28px,9vw,120px) 50px;background:linear-gradient(135deg,#151932 0%,#24294d 55%,#4545a0 100%);color:#fff;box-shadow:none;animation:menu-diagonal .42s cubic-bezier(.2,.8,.2,1) both}
    .menu-close{position:absolute;width:43px;height:43px;border:1px solid #ffffff30;border-radius:13px;background:#ffffff12;color:#fff;font-size:29px;line-height:1;cursor:pointer}
    .top-close{top:26px;left:26px}.bee-horizon-brand{display:flex;align-items:center;gap:12px;color:#c5c9e6;font-size:10px;font-weight:900;letter-spacing:2px;margin-bottom:65px}
    .menu-eyebrow,.menu-group-title{font-size:9px;letter-spacing:2px;font-weight:900;color:#8ee9dc;margin:0 0 14px}
    .bee-horizon-panel .menu-item{max-width:680px;min-height:68px;margin:5px 0;padding:0 17px;border-radius:15px;color:#fff;font-size:17px;border:1px solid transparent}
    .bee-horizon-panel .menu-item.selected,.bee-horizon-panel .menu-item:hover{background:#ffffff12;border-color:#ffffff20;color:#fff}
    .bee-horizon-panel .menu-item-icon{width:40px;height:40px;background:#ffffff16;color:#8ee9dc;font-size:21px}.menu-chevron{margin-left:auto;color:#8ee9dc;font-size:18px}
    .bee-horizon-panel .menu-group{max-width:680px;margin-top:28px;padding-top:25px;border-color:#ffffff20}.bee-horizon-panel .menu-group-title{padding-left:4px}
    .bee-compact-caption{margin-top:50px;color:#8e96b8;font-size:9px;letter-spacing:1.5px;font-weight:850}.bee-compact-caption span{color:#50ddc9}
    .bee-compact-backdrop{align-items:flex-end;justify-content:flex-start;background:#11142b80}.bee-compact-panel{position:relative;width:min(88%,440px);height:min(54vh,520px);min-height:340px;max-height:70vh;overflow:auto;margin:0 0 max(18px,env(safe-area-inset-bottom)) 16px;padding:58px 22px 24px;border-radius:24px;background:#fff;box-shadow:0 20px 70px #080a1f55;animation:menu-half-rise .34s cubic-bezier(.2,.8,.2,1) both}
    .bottom-close{top:14px;right:14px;background:#f0efff;color:#5b55e8;border:0}.bee-compact-panel .menu-eyebrow{color:#9297aa;margin-bottom:20px}
    .bee-compact-panel .menu-item{min-height:52px;margin:4px 0;border-radius:13px;color:#303550;font-size:13px}.bee-compact-panel .menu-item.selected{background:#f0efff;color:#514bd4}
    .bee-compact-panel .menu-item-icon{width:34px;height:34px;background:#efefff;color:#625bf6}.bee-compact-panel .menu-chevron{color:#625bf6}
    .bee-compact-panel .menu-group{margin-top:12px;padding-top:18px;border-color:#eceef5}.bee-compact-panel .menu-group-title{color:#9297aa;padding-left:13px}
    .bottom-menu-trigger{position:fixed;z-index:800;left:18px;bottom:max(18px,env(safe-area-inset-bottom));width:58px;height:58px;border:0;border-radius:19px;background:linear-gradient(145deg,#7069ff,#514bd4);box-shadow:0 12px 30px #312c9c55;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;cursor:pointer}
    .bottom-menu-trigger span{width:19px;height:2px;border-radius:3px;background:#fff}
    .device-home,.device-page{width:min(850px,calc(100% - 32px));margin:0 auto;padding:34px 0 100px}.device-welcome{position:relative;overflow:hidden;padding:38px 34px;border-radius:25px;background:linear-gradient(120deg,#20264a,#3f43a0);color:#fff}
    .device-welcome:after{content:"";position:absolute;width:220px;height:220px;border:1px solid #ffffff20;border-radius:50%;right:-65px;top:-85px;box-shadow:0 0 0 24px #ffffff08,0 0 0 50px #ffffff06}
    .device-welcome h1{font-size:clamp(29px,5vw,43px);position:relative;z-index:1}.device-welcome>p:not(.onboarding-kicker){color:#c2c8e2;font-size:13px;line-height:1.6;margin:0 0 19px}
    .device-connected-pill{display:inline-flex;align-items:center;gap:8px;padding:8px 11px;border:1px solid #ffffff30;border-radius:30px;color:#b8f5e9;font-size:9px;font-weight:900;letter-spacing:1px}.device-connected-pill span{width:6px;height:6px;border-radius:50%;background:#48e0c3}
    .device-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:20px}.device-action-card{min-height:105px;padding:19px;border:1px solid #e8eaf2;border-radius:17px;background:#fff;display:flex;align-items:center;gap:13px;text-align:left;color:#292e4b;box-shadow:0 8px 24px #1c203808;cursor:pointer;transition:transform .18s,box-shadow .18s}
    .device-action-card:hover{transform:translateY(-2px);box-shadow:0 13px 30px #1c203812}.device-action-icon{width:43px;height:43px;flex:0 0 43px;border-radius:13px;background:#efefff;color:#625bf6;display:grid;place-items:center;font-size:21px}
    .device-action-card>span:nth-child(2){display:grid;gap:5px;min-width:0}.device-action-card strong{font-size:12px}.device-action-card small{font-size:10px;color:#8b90a5}.device-action-card>b{margin-left:auto;color:#625bf6}
    .device-no-actions{grid-column:1/-1;display:flex;align-items:center;gap:14px;padding:20px;border-radius:15px;background:#fff;border:1px solid #e8eaf2;color:#333954}.device-no-actions>span{width:38px;height:38px;border-radius:12px;background:#e8faf5;color:#1c9b82;display:grid;place-items:center}.device-no-actions strong{font-size:12px}.device-no-actions p{margin:5px 0 0;color:#858ba1;font-size:11px}
    .device-permissions{margin-top:20px;padding:23px;border:1px solid #e8eaf2;border-radius:18px;background:#fff;display:flex;align-items:center;flex-wrap:wrap;gap:13px}.device-permissions>div:first-child{margin-right:auto}.device-permissions h2{font-size:18px;margin:5px 0 0;color:#292e4b}.device-permissions .onboarding-kicker{color:#8c91a6;font-size:8px}.permission-count{border-radius:20px;background:#eafaf6;color:#1c9b82;padding:7px 11px;font-size:10px;font-weight:850}.capability-list{display:flex;flex-wrap:wrap;gap:8px;width:100%}.capability-badge{display:inline-flex;align-items:center;gap:7px;border:1px solid #ccefe5;background:#effbf7;color:#237e6d;border-radius:999px;padding:8px 12px;font-size:10px;font-weight:800}.capability-badge span{width:16px;height:16px;border-radius:50%;display:grid;place-items:center;background:#d6f5e9;color:#169a7e}
    .empty-permissions{width:100%;color:#858ba1;font-size:11px}.device-management{width:100%;display:flex;gap:10px;padding-top:12px;border-top:1px solid #eff0f5}.device-management button,.back-home{border:0;border-radius:9px;padding:10px 13px;background:#f0efff;color:#5b55e8;font-size:10px;font-weight:850;cursor:pointer}.device-management .unlink-action{background:#fff1f3;color:#ca5368}
    .back-home{margin:0 0 15px}.device-page bee-time-tracking{display:block}.template-bee-horizon .device-home{padding-top:38px}
    @keyframes pair-fade{from{opacity:0}to{opacity:1}}@keyframes pair-rise{from{transform:translateY(22px) scale(.98);opacity:0}to{transform:translateY(0) scale(1);opacity:1}}@keyframes pair-diagonal{from{transform:translate(-85vw,-85vh) scale(.94);opacity:.25}to{transform:translate(0,0) scale(1);opacity:1}}
    @keyframes pending-pulse{50%{transform:scale(.75);box-shadow:0 0 0 15px #f1bd6110,0 0 40px #f1bd61aa}}
    @keyframes menu-diagonal{from{clip-path:polygon(100% 0,100% 0,100% 0,100% 0);opacity:.5}to{clip-path:polygon(100% 0,100% 100%,0 100%,0 0);opacity:1}}
    @keyframes menu-half-rise{from{transform:translate(-12px,100%);opacity:.3}to{transform:translate(0,0);opacity:1}}
    /* Segunda plantilla: composición de inicio compacta y clara, no solo otro menú. */
    .template-bee-compact{background:#f1f3f9;color:#252943}
    .template-bee-compact .device-home{width:min(690px,calc(100% - 32px));padding-top:25px}
    .template-bee-compact .device-welcome{padding:25px 25px 22px;background:#fff;color:#252943;border:1px solid #e6e9f2;border-radius:20px;box-shadow:0 10px 28px #2529430a}
    .template-bee-compact .device-welcome:after{width:125px;height:125px;right:-42px;top:-50px;border-color:#625bf626;box-shadow:0 0 0 18px #625bf60a,0 0 0 38px #625bf606}
    .template-bee-compact .device-welcome .onboarding-kicker{color:#7d83a0}
    .template-bee-compact .device-welcome h1{font-size:clamp(27px,4.8vw,36px);color:#252943;letter-spacing:-1.3px}
    .template-bee-compact .device-welcome h1 em{color:#625bf6}
    .template-bee-compact .device-welcome>p:not(.onboarding-kicker){color:#858ba1;max-width:390px}
    .template-bee-compact .device-connected-pill{background:#eafaf6;border-color:#d4f1e8;color:#208a76}
    .template-bee-compact .device-connected-pill span{background:#28b99b}
    .template-bee-compact .device-actions{grid-template-columns:1fr;gap:10px;margin-top:14px}
    .template-bee-compact .device-action-card{min-height:76px;padding:13px 16px;border-radius:14px;box-shadow:none}
    .template-bee-compact .device-action-icon{width:39px;height:39px;flex-basis:39px;border-radius:12px}
    .template-bee-compact .device-permissions{margin-top:14px;border-radius:15px;box-shadow:none;padding:18px}
    .template-bee-compact .device-permissions h2{font-size:16px}
    @media(max-width:600px){.pairing-dialog{padding:32px 22px 24px}.device-home,.device-page{width:calc(100% - 28px);padding-top:18px}.device-welcome{padding:30px 23px;border-radius:20px}.device-actions{grid-template-columns:1fr}.bee-horizon-panel{padding:90px 25px 35px}.bee-horizon-brand{margin-bottom:45px}.bee-horizon-panel .menu-item{font-size:15px}.bee-compact-panel{width:calc(100% - 24px);margin-left:12px;height:54vh}.device-permissions{padding:18px}.onboarding-content h1{font-size:36px}}
    .app-version-footer{padding:10px 16px 14px;text-align:center;color:#969bb1;font-size:9px;letter-spacing:.5px;font-weight:700;opacity:.8}
    .template-bee-compact .app-version-footer{color:#858ba1}
    @media(prefers-reduced-motion:reduce){.pairing-backdrop,.pairing-dialog,.pending-orbit span,.bee-horizon-panel,.bee-compact-panel{animation:none!important;transition:none!important}}

    /* Bee Horizon onboarding + pairing: violet fintech visual system */
    .template-bee-horizon{background:#f1f2f4;color:#111827}
    .template-bee-horizon .topbar{background:linear-gradient(115deg,#6d6bf0,#5a56e0);height:68px;padding:0 18px}
    .template-bee-horizon .topbar .brand{margin-left:58px}
    .template-bee-horizon .brand-mark{background:#ffffff24;border:1px solid #ffffff35;transform:none;border-radius:13px}
    .template-bee-horizon .brand-copy span{color:#ffffffa8}
    .template-bee-horizon .connection-state{border-color:#ffffff35;background:#ffffff18;color:#fff;font-size:9px}
    .template-bee-horizon .connection-state.connected i{background:#a5f3d0;box-shadow:0 0 0 4px #a5f3d022}
    .template-bee-horizon .onboarding-screen,.template-bee-horizon .pending-screen{background:radial-gradient(circle at 85% 12%,#aaa8ff55 0,transparent 30%),linear-gradient(155deg,#6d6bf0,#625ee9 48%,#5a56e0);color:#fff}
    .template-bee-horizon .onboarding-brand{color:#ffffffd8}
    .template-bee-horizon .onboarding-brand .brand-mark{background:#ffffff20;border:1px solid #ffffff35}
    .template-bee-horizon .onboarding-symbol{width:94px;height:94px;border:1px solid #ffffff55;border-radius:29px;background:#ffffff18;box-shadow:0 18px 50px #3732a855;transform:none}
    .template-bee-horizon .onboarding-symbol span{background:#fff;box-shadow:0 0 18px #ffffff55}
    .template-bee-horizon .onboarding-symbol span:nth-child(2){background:#d9d7ff}
    .template-bee-horizon .onboarding-kicker{color:#e5e4ff}
    .template-bee-horizon .onboarding-content h1{color:#fff}
    .template-bee-horizon .onboarding-content h1 em{color:#e1e0ff}
    .template-bee-horizon .onboarding-description{color:#ffffffc9}
    .template-bee-horizon .sync-button{width:min(100%,360px);height:58px;justify-content:center;border-radius:18px;background:linear-gradient(110deg,#fff,#f0efff);color:#514bd4;box-shadow:0 12px 30px #29248d55}
    .template-bee-horizon .sync-button .button-icon,.template-bee-horizon .sync-button .button-arrow{color:#5b56df}
    .template-bee-horizon .onboarding-security,.template-bee-horizon .onboarding-footer{color:#ffffffa8}
    .template-bee-horizon .pairing-backdrop{background:#201b5b88;backdrop-filter:blur(8px)}
    .template-bee-horizon .pairing-dialog{border:1px solid #eeedff;border-radius:28px;box-shadow:0 25px 80px #29248d55}
    .template-bee-horizon .pairing-close{top:16px;left:16px;right:auto;width:38px;height:38px;border-radius:13px;background:#f0efff;color:#5b56df}
    .template-bee-horizon .pairing-mark{background:linear-gradient(145deg,#7774fa,#514bd4);color:#fff;border-radius:16px}
    .template-bee-horizon .pairing-dialog h2{color:#17172e;letter-spacing:-.7px}
    .template-bee-horizon .pairing-intro,.template-bee-horizon .field-help,.template-bee-horizon .pairing-note{color:#9291a7}
    .template-bee-horizon .text-field{height:49px;border-radius:14px;background:#f7f7f9;border-color:#ecebf5}
    .template-bee-horizon .text-field:focus{border-color:#7774fa;box-shadow:0 0 0 4px #625bf61a}
    .template-bee-horizon .settings-toggle{color:#514bd4}
    .template-bee-horizon .pair-scan-button{min-height:54px;border-radius:16px;background:linear-gradient(110deg,#7774fa,#514bd4);box-shadow:0 9px 22px #5b56df42}
    .template-bee-horizon .pending-card{border:1px solid #eeedff;border-radius:27px;background:#fff;color:#17172e;box-shadow:0 20px 60px #29248d35}
    .template-bee-horizon .pending-card h1{color:#17172e}
    .template-bee-horizon .pending-card>p{color:#85849e}
    .template-bee-horizon .pending-status{background:#f0efff;color:#514bd4;border-radius:14px}
    .template-bee-horizon .pending-help{color:#85849e}
    .template-bee-horizon .app-version-footer{color:#ffffff99}
    @media(max-width:600px){.template-bee-horizon .pairing-dialog{border-radius:25px 25px 0 0;align-self:end;max-height:92vh;overflow:auto}.template-bee-horizon .pairing-backdrop{align-items:end;padding:0}}


    /* Pantalla previa al emparejamiento: reproducción de docs/fix_principal.png. */
    .linking-screen{height:calc(100% - 30px);min-height:0;flex:1;overflow:hidden;background:#f1f2f3;color:#202938;display:flex;flex-direction:column;align-items:stretch;padding:0 10px 12px}
    .linking-header{width:calc(100% + 20px);height:62px;min-height:62px;flex:0 0 62px;padding:0 22px;display:flex;align-items:center;justify-content:space-between;background:#fff;border-bottom:1px solid #e6e8eb}
    .linking-heading h1{margin:0;color:#182331;font-size:21px;line-height:1.15;font-weight:750;letter-spacing:-.55px}
    .linking-heading p{margin:3px 0 0;color:#6d7480;font-size:15px;line-height:1.2}
    .linking-info{width:27px;height:27px;border:2px solid #515c69;border-radius:50%;background:transparent;color:#515c69;font-family:Georgia,serif;font-size:17px;font-weight:700;line-height:22px;padding:0;text-align:center}
    .linking-card{width:100%;max-width:520px;min-height:0;flex:1;margin:16px auto 0;padding:clamp(12px,2.4vh,24px) 17px 17px;border:1px solid #e7e8eb;border-radius:19px;background:#fff;box-shadow:0 7px 17px #1e293b12;display:flex;flex-direction:column;align-items:stretch;overflow:hidden}
    .linking-illustration{height:clamp(150px,27vh,220px);min-height:0;flex:0 1 220px;display:flex;align-items:center;justify-content:center;margin:0 0 8px}
    .pairing-device-svg{width:min(100%,270px);height:100%;overflow:visible}
    .wave-inner{transform-origin:132px 86px;animation:pairing-wave 2.1s ease-in-out infinite}
    .wave-outer{transform-origin:132px 86px;animation:pairing-wave 2.1s .45s ease-in-out infinite}
    .sparks-group{transform-origin:148px 74px;animation:pairing-spark 2.8s ease-in-out infinite}
    .badge-group{transform-origin:198px 36px;animation:pairing-badge 2.4s ease-in-out infinite}
    .link-line{animation:pairing-link 1.8s ease-in-out infinite}
    @keyframes pairing-wave{0%,100%{opacity:.35;transform:scale(.94)}50%{opacity:1;transform:scale(1.05)}}
    @keyframes pairing-spark{0%,100%{opacity:.45;transform:rotate(-5deg) scale(.92)}50%{opacity:1;transform:rotate(5deg) scale(1.08)}}
    @keyframes pairing-badge{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
    @keyframes pairing-link{0%,100%{opacity:.45}50%{opacity:1}}
    .linking-card h2{margin:0 0 16px;text-align:center;color:#182331;font-size:clamp(23px,6vw,29px);line-height:1.2;font-weight:780;letter-spacing:-.8px}
    .linking-copy,.linking-instructions{margin:0;color:#303743;text-align:center;font-size:clamp(15px,4vw,18px);line-height:1.43;font-weight:400}
    .linking-instructions{margin-top:16px}
    .linking-status{min-height:58px;flex:0 0 58px;margin:auto 0 24px;padding:0 17px;display:flex;align-items:center;gap:14px;border:1px solid #d9dce1;border-radius:13px;background:#fafbfc;color:#414957;font-size:16px}
    .linking-status>span:first-child{width:15px;height:15px;border-radius:50%;background:#aeb5bf;flex:0 0 15px}
    .linking-status strong{color:#202938;font-weight:750}
    .linking-sync{height:58px;min-height:58px;flex:0 0 58px;width:100%;display:flex;align-items:center;justify-content:center;gap:12px;border:0;border-radius:13px;background:linear-gradient(105deg,#7770ee 0%,#574bd8 100%);box-shadow:0 6px 12px #5d50d638;color:#fff;font-size:19px;font-weight:750}
    .linking-sync svg{width:25px;height:25px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
    .linking-sync:disabled{opacity:.55}
    @media(max-width:600px){
      .linking-screen{padding:0 10px 10px}
      .linking-header{height:62px;min-height:62px;flex-basis:62px;padding:0 22px}
      .linking-card{margin-top:16px;padding:clamp(12px,2vh,20px) 17px 17px;border-radius:18px}
      .linking-illustration{height:clamp(145px,26vh,205px);flex-basis:clamp(145px,26vh,205px);margin-bottom:8px}
      .linking-card h2{font-size:clamp(23px,6vw,28px);margin-bottom:14px}
      .linking-copy,.linking-instructions{font-size:clamp(14px,3.8vw,17px);line-height:1.42}
      .linking-instructions{margin-top:14px}
      .linking-status{min-height:54px;flex-basis:54px;margin-bottom:20px;font-size:15px}
      .linking-sync{height:56px;min-height:56px;flex-basis:56px;font-size:18px}
    }
    @media(max-height:700px){
      .linking-illustration{height:clamp(110px,21vh,155px);flex-basis:clamp(110px,21vh,155px)}
      .linking-card{padding-top:10px}
      .linking-card h2{margin-bottom:10px}
      .linking-copy,.linking-instructions{font-size:14px;line-height:1.35}
      .linking-instructions{margin-top:10px}
      .linking-status{margin-bottom:12px}
    }
    @media(prefers-reduced-motion:reduce){.wave-inner,.wave-outer,.sparks-group,.badge-group,.link-line{animation:none}}

`]
})
export class AppComponent implements OnInit, OnDestroy {
  apiUrl = "";
  deviceName = "";
  activeSection: "home" | "time-tracking" = "home";
  timeTrackingView: "clock" | "history" = "clock";
  menuOpen = false;
  pairingOpen = false;
  busy = false;
  error = "";
  message = "";
  showSettings = false;
  apiUrlEditable = false;
  showPairingHelp = false;
  private appStateListener?: PluginListenerHandle;
  private destroyed = false;
  private approvalPolling = false;
  checkingApproval = false;


  constructor(
    readonly client: ConnectedDevicesClient,
    private readonly zone: NgZone,
    private readonly changeDetector: ChangeDetectorRef
  ) {
    this.apiUrl = client.getBaseUrl();
  }

  private updateView(update: () => void): void {
    if (this.destroyed) return;
    this.zone.run(() => {
      update();
      this.changeDetector.detectChanges();
    });
  }

  readonly appVersion = APP_VERSION;
  readonly appBuild = APP_BUILD;

  get activeTemplate() { return resolveDeviceTemplate(this.client.templateId); }

  openPairing(): void { this.error = ""; this.message = ""; this.apiUrlEditable = false; this.showPairingHelp = false; this.pairingOpen = true; }
  closePairing(): void { if (!this.busy) this.pairingOpen = false; }
  enableApiUrlEdit(): void { this.apiUrlEditable = true; }
  validateApiUrl(): void {
    try { this.client.setBaseUrl(this.apiUrl); this.apiUrl = this.client.getBaseUrl(); }
    catch (error) { this.error = error instanceof Error ? error.message : "La dirección API no es válida."; this.apiUrl = this.client.getBaseUrl(); }
  }

  get canShowTimeTracking(): boolean {
    return this.client.capabilities.some(permission => [
      "time-tracking-connected.clock-in",
      "time-tracking-connected.clock-out",
      "time-tracking-connected.records.read"
    ].includes(permission));
  }

  get canClockIn(): boolean { return this.client.capabilities.includes("time-tracking-connected.clock-in"); }
  get canClockOut(): boolean { return this.client.capabilities.includes("time-tracking-connected.clock-out"); }
  get canRead(): boolean { return this.client.capabilities.includes("time-tracking-connected.records.read"); }

  openTimeTracking(view: "clock" | "history"): void {
    if (view === "clock" && !this.canClockIn && !this.canClockOut) return;
    if (view === "history" && !this.canRead) return;
    this.timeTrackingView = view;
    this.activeSection = "time-tracking";
    this.menuOpen = false;
  }

  get statusLabel(): string {
    if (this.client.status === "active") return "EMPAREJADO";
    if (this.client.status === "pending") return "Pendiente";
    return "Sin vincular";
  }

  get pendingUserLabel(): string {
    return this.client.ownerSummary?.name || "Desconocido";
  }

  get pendingUserEmail(): string {
    return this.client.ownerSummary?.email || "Desconocido";
  }

  get pendingRequestedAt(): string {
    if (!this.client.pendingSince) return "";
    const date = new Date(this.client.pendingSince);
    if (Number.isNaN(date.getTime())) return "";
    const today = new Date();
    const sameDay = date.toDateString() === today.toDateString();
    return (sameDay ? "Hoy, " : date.toLocaleDateString("es-ES") + ", ") + date.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  }

  showSupportInformation(): void {
    this.error = "Para recibir asistencia, contacta con el administrador de tu organización.";
  }

  async checkPendingApproval(): Promise<void> {
    if (this.checkingApproval || this.client.status !== "pending") return;
    this.checkingApproval = true;
    this.error = "";
    try {
      const status = await this.client.checkApprovalStatus();
      if (status === "pending") this.message = "La solicitud continúa pendiente de autorización en Bee Core.";
      else this.message = "Dispositivo autorizado. Cargando configuración…";
    } catch (error) {
      this.error = error instanceof Error ? error.message : "No se pudo comprobar el estado de autorización.";
    } finally {
      this.checkingApproval = false;
      this.updateView(() => undefined);
    }
  }

  get serverLabel(): string {
    try { return new URL(this.client.getBaseUrl()).host; }
    catch { return "Servidor no válido"; }
  }

  ngOnInit(): void {
    void this.restoreDeviceSession();
    void App.addListener("appStateChange", ({ isActive }) => {
      this.debugScan("APP STATE CHANGE", {
        isActive,
        busy: this.busy,
        status: this.client.status
      });
      if (isActive) void this.restoreDeviceSession();
    }).then(listener => {
      if (this.destroyed) void listener.remove();
      else this.appStateListener = listener;
    }).catch(() => undefined);
  }

  private async restoreDeviceSession(): Promise<void> {
    try {
      const status = await this.client.restoreSession();
      this.updateView(() => this.debugScan("SESSION RESTORED", { status }));
      if (status === "pending" && !this.busy) void this.resumeApprovalPolling();
      if (status === "active") {
        await this.client.heartbeat();
        this.updateView(() => {
          this.message = "Dispositivo emparejado. Estado y permisos recuperados desde Bee Core.";
        });
      }
    } catch (error) {
      this.updateView(() => {
        this.debugScan("SESSION RESTORE ERROR", this.safeError(error));
        this.error = error instanceof Error ? error.message : "No se pudo recuperar la sesión del dispositivo.";
      });
    }
  }

  private async resumeApprovalPolling(): Promise<void> {
    if (this.approvalPolling || this.client.status !== "pending") return;
    this.approvalPolling = true;
    try {
      await this.client.waitForApproval(status => {
        this.updateView(() => {
          this.debugScan("RESTORED APPROVAL STATUS", status);
          this.message = status === "active"
            ? "Dispositivo emparejado. Permisos autorizados recibidos."
            : "Solicitud pendiente de autorización en Bee Core.";
        });
      });
      this.updateView(() => undefined);
    } catch (error) {
      this.updateView(() => {
        this.error = error instanceof Error ? error.message : "No se pudo confirmar la autorización del dispositivo.";
      });
    } finally {
      this.approvalPolling = false;
      this.updateView(() => undefined);
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    void this.appStateListener?.remove();
  }

  saveServer(): void {
    try {
      this.client.setBaseUrl(this.apiUrl);
      this.apiUrl = this.client.getBaseUrl();
      this.error = "";
      this.message = "Servidor actualizado.";
    } catch (error) {
      this.error = error instanceof Error ? error.message : "La dirección del servidor no es válida.";
    }
  }

  private safeError(error: unknown): Record<string, unknown> {
    if (error instanceof Error) {
      return {
        name: error.name,
        message: error.message,
        status: (error as Error & { status?: number }).status
      };
    }
    return { value: String(error) };
  }

  private debugScan(stage: string, detail?: unknown): void {
    console.info("[BEE-PAIR]", new Date().toISOString(), stage, detail ?? "");
  }

  async scanAndPair(): Promise<void> {
    if (!this.deviceName.trim()) { this.error = "Introduce un nombre para continuar."; return; }
    this.deviceName = this.deviceName.trim();
    this.busy = true;
    this.error = "";
    this.message = "";
    this.debugScan("01 scanAndPair ENTER", {
      baseUrl: this.apiUrl,
      deviceName: this.deviceName,
      status: this.client.status
    });

    try {
      this.client.setBaseUrl(this.apiUrl);
      this.debugScan("02 baseUrl configured", this.client.getBaseUrl());

      this.message = "Comprobando e iniciando el lector QR…";
      this.debugScan("03 isSupported START");
      const support = await BarcodeScanner.isSupported();
      this.debugScan("04 isSupported RESULT", support);
      if (!support.supported) throw new Error("Este dispositivo no dispone de un escáner compatible.");

      this.debugScan("05 moduleAvailable START");
      const module = await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable();
      this.debugScan("06 moduleAvailable RESULT", module);
      if (!module.available) {
        this.message = "El lector QR de Google no está instalado. Estamos solicitando su instalación…";
        this.debugScan("07 installModule START");
        await BarcodeScanner.installGoogleBarcodeScannerModule();
        this.debugScan("08 installModule RESOLVED");
        this.message = "Instalación del lector solicitada. Espera a que Google Play Services termine y vuelve a pulsar «Escanear código QR».";
        return;
      }

      this.message = "Abriendo la cámara…";
      this.debugScan("09 scan START");
      const scan = await BarcodeScanner.scan({ formats: [BarcodeFormat.QrCode] });
      this.debugScan("10 scan RESULT", {
        barcodeCount: scan.barcodes?.length ?? 0,
        hasRawValue: !!scan.barcodes?.[0]?.rawValue,
        rawValueLength: scan.barcodes?.[0]?.rawValue?.length ?? 0
      });

      const qr = scan.barcodes[0]?.rawValue;
      if (!qr) throw new Error("No se ha leído ningún código QR.");

      this.debugScan("11 pair START", { qrLength: qr.length, deviceName: this.deviceName });
      await this.client.pair(qr, this.deviceName);
      this.debugScan("12 pair RESOLVED", { status: this.client.status });

      this.pairingOpen = false;
      this.message = "Solicitud enviada. Confirma la autorización desde Bee Core.";
      this.debugScan("13 approval polling DETACHED", { status: this.client.status });
      void this.resumeApprovalPolling();
    } catch (error) {
      this.updateView(() => {
        this.debugScan("ERROR scanAndPair", this.safeError(error));
        this.error = error instanceof Error ? error.message : "No se pudo completar el emparejamiento.";
      });
    } finally {
      this.updateView(() => {
        this.debugScan("16 FINALLY", { busyBeforeReset: this.busy, status: this.client.status });
        this.busy = false;
      });
    }
  }

  async refresh(): Promise<void> {
    this.busy = true;
    this.error = "";
    try {
      await this.client.refreshDevice();
      await this.client.heartbeat();
      this.message = "Estado y permisos actualizados desde Bee Core.";
    } catch (error) {
      this.updateView(() => {
        this.error = error instanceof Error ? error.message : "No se pudo actualizar el dispositivo.";
      });
    } finally {
      this.updateView(() => { this.busy = false; });
    }
  }


  capabilityLabel(id: string): string { return this.client.permissionLabel(id); }
}
