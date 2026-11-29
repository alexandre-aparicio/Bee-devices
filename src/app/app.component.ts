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

@Component({
  selector: "bee-root",
  standalone: true,
  imports: [CommonModule, FormsModule, DeviceTemplateComponent],
  template: `
    <div class="app-shell" [attr.data-template]="activeTemplate.id" [ngClass]="'template-' + activeTemplate.id">
      <header class="topbar" *ngIf="client.status === 'active'">
        <button *ngIf="activeTemplate.id === 'bee-horizon'" type="button" class="menu-trigger" (click)="menuOpen = true" aria-label="Abrir menú"><span></span><span></span><span></span></button>
        <div class="brand"><div class="brand-mark"><span></span><span></span><span></span></div><div class="brand-copy"><span>BEE PROJECTS</span><strong>Devices</strong></div></div>
        <div class="connection-state connected"><i></i> SINCRONIZADO</div>
      </header>

      <main class="linking-screen" *ngIf="client.status === 'unpaired'">
        <header class="linking-header">
          <div class="linking-heading"><h1>Bee Device</h1><p>Vinculación</p></div>
          <button class="linking-info" type="button" aria-label="Información" title="Información sobre la vinculación">i</button>
        </header>
        <section class="linking-card">
          <div class="linking-illustration" aria-hidden="true">
            <svg viewBox="0 0 360 260" role="img">
              <ellipse cx="153" cy="204" rx="91" ry="17" fill="#dfe2e8" opacity=".58"/>
              <path d="M75 102c28-42 91-59 142-32M99 100c26-30 70-41 107-24" fill="none" stroke="#e8eaed" stroke-width="2.4" stroke-linecap="round"/>
              <path d="M227 95c35 28 38 79 9 111M245 120c18 26 15 58-5 80" fill="none" stroke="#e8eaed" stroke-width="2.4" stroke-linecap="round"/>
              <path d="M160 130 260 70" stroke="#969dab" stroke-width="2.5" stroke-dasharray="6 7" fill="none"/>
              <circle cx="266" cy="68" r="27" fill="#fff0d4"/><path d="m254 56 24 24m-3-26-23 23" stroke="#c58b3b" stroke-width="3" stroke-linecap="round"/><path d="M258 55c-5 5-5 11 0 15m12-1c5-5 5-11 0-15" fill="none" stroke="#c58b3b" stroke-width="2.5" stroke-linecap="round"/>
              <path d="m194 91-4-10m16 7 3-10m-23 23-10-4m31 1 9-5" stroke="#c7cbd3" stroke-width="2" stroke-linecap="round"/>
              <g transform="translate(52 94)">
                <path d="M20 53 89 30c12-4 23-4 34 1l61 28c10 5 15 15 12 26l-12 44c-3 11-11 19-22 23l-67 23c-12 4-25 3-36-3L9 144c-8-5-12-15-9-24l8-47c1-9 5-15 12-20Z" fill="#cbd0da" stroke="#858d9d" stroke-width="2.5"/>
                <path d="m19 53 69-22c12-4 23-3 34 2l60 28c9 4 12 12 9 21l-10 34c-3 9-10 16-20 19l-66 22c-11 4-22 3-32-2L13 129c-8-4-11-12-9-21l7-39c1-8 3-13 8-16Z" fill="#eef0f4" stroke="#858d9d" stroke-width="2.2"/>
                <path d="m35 58 51-16c9-3 17-2 26 2l44 21c7 3 9 8 7 15l-7 24c-2 7-8 12-15 15l-49 16c-9 3-17 2-25-2L28 113c-6-3-8-9-7-15l5-27c1-6 4-10 9-13Z" fill="#f8f9fb" stroke="#b6bdc9" stroke-width="1.8"/>
                <path d="m28 143 15 8c5 3 10 4 15 4" fill="none" stroke="#b2b9c5" stroke-width="2"/>
                <rect x="26" y="146" width="21" height="10" rx="5" fill="#7e8797" transform="rotate(18 26 146)"/>
                <g transform="translate(86 84)" stroke="#8e97a7" stroke-width="2.5" fill="none" stroke-linecap="round">
                  <ellipse cx="0" cy="0" rx="17" ry="9" transform="rotate(-27)"/><ellipse cx="20" cy="1" rx="14" ry="8" transform="rotate(35 20 1)"/>
                  <path d="M1 0 24 8m-23-8 18 15m-4-21 7 6m-2-10 4-6"/>
                  <path d="M-3-2c7-6 17-5 22 2-4 8-14 11-22 5Z" fill="#b9c0cc"/>
                  <path d="m9-7 2-10m0 0-5-4m5 4 6-2" />
                </g>
                <circle cx="46" cy="113" r="4" fill="#d3d7df"/>
              </g>
            </svg>
          </div>
          <h2>Dispositivo no vinculado</h2>
          <p class="linking-copy">Este dispositivo aún no está conectado a Bee Core. Vincula tu dispositivo para comenzar a registrar tus horas de trabajo en tiempo real.</p>
          <p class="linking-instructions">Enciende el dispositivo Bee Devices y pulsa el botón de abajo para buscar y sincronizar vía Bluetooth.</p>
          <div class="linking-status"><span></span><span>Estado: <strong>Desconectado</strong></span></div>
          <button type="button" class="linking-sync" (click)="openPairing()" [disabled]="busy"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3"/></svg><span>Sincronizar</span></button>
          <button type="button" class="linking-text-action" (click)="openPairing()">Buscar ayuda o manual de usuario</button>
          <button type="button" class="linking-text-action linking-later" (click)="closePairing()">Vincular más tarde</button>
        </section>
      </main>

      <div class="pairing-backdrop" *ngIf="pairingOpen && client.status === 'unpaired'" (click)="closePairing()">
        <section class="pairing-dialog" role="dialog" aria-modal="true" aria-labelledby="pairing-title" (click)="$event.stopPropagation()">
          <button type="button" class="pairing-close" (click)="closePairing()" aria-label="Cerrar">×</button>
          <div class="pairing-dialog-content">
            <div class="pairing-mark">⌁</div>
            <p class="onboarding-kicker">CONFIGURACIÓN DEL DISPOSITIVO</p>
            <h2 id="pairing-title">Sincroniza tu dispositivo</h2>
            <p class="pairing-intro">Introduce un nombre para identificar este dispositivo en Bee Core.</p>
            <label class="field-label" for="device-name">Nombre de usuario <span>*</span></label>
            <input id="device-name" class="text-field pairing-name" [(ngModel)]="deviceName" maxlength="80" placeholder="Introduce un nombre" autocomplete="name" required>
            <p class="field-help">Este nombre será visible para los administradores de tu empresa.</p>
            <button class="settings-toggle" type="button" (click)="showSettings = !showSettings" [attr.aria-expanded]="showSettings"><span>Servidor Bee Core</span><span>{{ showSettings ? '−' : '+' }}</span></button>
            <div class="server-settings" *ngIf="showSettings">
              <label class="field-label" for="server-url">Dirección API</label>
              <input id="server-url" class="text-field" [(ngModel)]="apiUrl" (change)="saveServer()" autocomplete="url" spellcheck="false">
              <div class="field-help">Servidor predeterminado: beecore.beeprojects.net</div>
            </div>
            <div class="server-indicator"><span class="server-dot"></span><span>{{ serverLabel }}</span></div>
            <button type="button" class="pair-scan-button" (click)="scanAndPair()" [disabled]="busy || !deviceName.trim()">
              <span class="scan-icon">▦</span><span>{{ busy ? 'Preparando lector…' : 'Emparejar dispositivo' }}</span><span class="button-arrow">↗</span>
            </button>
            <p class="pairing-error" *ngIf="error" role="alert">{{ error }}</p>
            <p class="pairing-note">El código QR se genera desde el panel de Bee Core.</p>
          </div>
        </section>
      </div>

      <main class="pending-screen" *ngIf="client.status === 'pending'">
        <div class="pending-card">
          <div class="pending-orbit"><span></span></div>
          <p class="onboarding-kicker">BEE DEVICES</p>
          <h1>Emparejando dispositivo</h1>
          <p>La solicitud se ha enviado correctamente.</p>
          <div class="pending-status"><span class="pending-pulse"></span><strong>Pendiente de aceptación</strong></div>
          <p class="pending-help">Un administrador debe aceptar el dispositivo desde Bee Core. Esta pantalla se actualizará automáticamente.</p>
          <div class="pending-server"><span class="server-dot"></span>{{ serverLabel }}</div>
          <div class="feedback error-feedback" *ngIf="error" role="alert">{{ error }}</div>
        </div>
      </main>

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
      ></bee-device-template>
      <footer class="app-version-footer">Bee Devices v{{ appVersion }} · build {{ appBuild }}</footer>
    </div>
`,
  styles: [`
    :host { display:block; min-height:100vh; }
    .app-shell { min-height:100vh; }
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
    .pairing-backdrop{position:fixed;inset:0;z-index:1200;background:#090c20b8;display:flex;align-items:center;justify-content:center;padding:18px;backdrop-filter:blur(8px);animation:pair-fade .2s ease both}
    .pairing-dialog{position:relative;width:min(470px,100%);max-height:min(90vh,780px);overflow:auto;background:#fff;border-radius:25px;padding:34px 30px 29px;box-shadow:0 30px 90px #07091c80;animation:pair-rise .28s cubic-bezier(.2,.8,.2,1) both}
    .pairing-close{position:absolute;top:15px;left:15px;width:36px;height:36px;border:0;border-radius:11px;background:#f1f2f8;color:#4b506b;font-size:25px;line-height:1;cursor:pointer}
    .pairing-dialog-content{text-align:center;padding-top:16px}.pairing-mark{width:53px;height:53px;margin:0 auto 18px;border-radius:17px;background:#eeedff;color:#625bf6;display:grid;place-items:center;font-size:30px}
    .pairing-dialog h2{margin:0 0 9px;color:#222642;font-size:25px;letter-spacing:-.8px}.pairing-intro{margin:0 auto 23px;color:#858ba1;font-size:12px;line-height:1.65;max-width:330px}
    .pairing-dialog .field-label{text-align:left}.pairing-dialog .field-label span{color:#dc6476}.pairing-name{text-align:left}.pairing-dialog .field-help{text-align:left}
    .pairing-dialog .settings-toggle{text-align:left}.pairing-dialog .server-indicator{justify-content:center}
    .pair-scan-button{width:100%;height:55px;margin-top:24px;border:0;border-radius:14px;background:linear-gradient(120deg,#625bf6,#4942d4);color:#fff;display:flex;align-items:center;justify-content:center;gap:12px;font-size:12px;font-weight:850;cursor:pointer;box-shadow:0 12px 25px #514bd433}
    .pair-scan-button:disabled{opacity:.42;cursor:not-allowed;box-shadow:none}.pair-scan-button .button-arrow{color:#fff;margin-left:auto}.scan-icon{font-size:24px}.pairing-note{margin:14px 0 0;color:#a0a4b5;font-size:10px}.pairing-error{color:#c94c60;font-size:11px;line-height:1.5}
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
    @keyframes pair-fade{from{opacity:0}to{opacity:1}}@keyframes pair-rise{from{transform:translateY(22px) scale(.98);opacity:0}to{transform:translateY(0) scale(1);opacity:1}}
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


    /* Pantalla de vinculación: reproducción estricta de la referencia aprobada. */
    .linking-screen{min-height:100svh;background:#f1f2f3;color:#202938;display:flex;flex-direction:column;align-items:center;padding:0 16px 18px}
    .linking-header{width:calc(100% + 32px);height:104px;flex:0 0 104px;padding:24px 27px 15px;display:flex;align-items:center;justify-content:space-between;background:#fff;border-bottom:1px solid #e6e8eb}
    .linking-heading h1{margin:0;color:#182331;font-size:23px;line-height:1.2;font-weight:750;letter-spacing:-.55px}
    .linking-heading p{margin:3px 0 0;color:#6d7480;font-size:16px;line-height:1.25}
    .linking-info{width:27px;height:27px;border:2px solid #515c69;border-radius:50%;background:transparent;color:#515c69;font-family:Georgia,serif;font-size:17px;font-weight:700;line-height:22px;padding:0;text-align:center}
    .linking-card{width:min(100%,520px);margin:20px auto 0;padding:31px 25px 24px;border:1px solid #e7e8eb;border-radius:19px;background:#fff;box-shadow:0 7px 17px #1e293b12;display:flex;flex-direction:column;align-items:stretch}
    .linking-illustration{height:270px;display:flex;align-items:center;justify-content:center;margin:-2px 0 12px}
    .linking-illustration svg{width:min(100%,350px);height:100%;overflow:visible}
    .linking-card h2{margin:0 0 20px;text-align:center;color:#182331;font-size:30px;line-height:1.2;font-weight:780;letter-spacing:-.8px}
    .linking-copy,.linking-instructions{margin:0;color:#303743;text-align:center;font-size:19px;line-height:1.47;font-weight:400}
    .linking-instructions{margin-top:20px}
    .linking-status{min-height:64px;margin:29px 0 30px;padding:0 19px;display:flex;align-items:center;gap:15px;border:1px solid #d9dce1;border-radius:13px;background:#fafbfc;color:#414957;font-size:18px}
    .linking-status>span:first-child{width:15px;height:15px;border-radius:50%;background:#aeb5bf;flex:0 0 15px}
    .linking-status strong{color:#202938;font-weight:750}
    .linking-sync{height:60px;width:100%;display:flex;align-items:center;justify-content:center;gap:12px;border:0;border-radius:13px;background:linear-gradient(105deg,#7770ee 0%,#574bd8 100%);box-shadow:0 6px 12px #5d50d638;color:#fff;font-size:20px;font-weight:750}
    .linking-sync svg{width:25px;height:25px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
    .linking-sync:disabled{opacity:.55}
    .linking-text-action{min-height:51px;border:0;background:transparent;color:#6e7480;font-size:17px;font-weight:650;text-align:center}
    .linking-later{margin-top:0}
    .app-shell:has(.linking-screen)>.app-version-footer{display:none}
    @media(max-width:600px){
      .linking-screen{padding:0 10px 12px}
      .linking-header{width:calc(100% + 20px);height:94px;flex-basis:94px;padding:20px 22px 13px}
      .linking-heading h1{font-size:21px}.linking-heading p{font-size:15px}
      .linking-card{margin-top:16px;padding:23px 17px 17px;border-radius:18px}
      .linking-illustration{height:clamp(205px,31vh,250px);margin-bottom:8px}
      .linking-card h2{font-size:clamp(24px,6.1vw,29px);margin-bottom:18px}
      .linking-copy,.linking-instructions{font-size:clamp(15px,4vw,18px);line-height:1.48}
      .linking-instructions{margin-top:18px}
      .linking-status{min-height:58px;margin:26px 0 27px;font-size:16px}
      .linking-sync{height:58px;font-size:18px}
      .linking-text-action{min-height:48px;font-size:15px}
    }
    @media(max-height:760px) and (max-width:600px){.linking-card{padding-top:13px}.linking-illustration{height:170px}.linking-card h2{margin-bottom:12px}.linking-copy,.linking-instructions{font-size:14px}.linking-instructions{margin-top:12px}.linking-status{margin:17px 0 18px;min-height:50px}.linking-sync{height:52px}}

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
  private appStateListener?: PluginListenerHandle;
  private destroyed = false;
  private approvalPolling = false;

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

  openPairing(): void { this.error = ""; this.message = ""; this.pairingOpen = true; }
  closePairing(): void { if (!this.busy) this.pairingOpen = false; }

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
