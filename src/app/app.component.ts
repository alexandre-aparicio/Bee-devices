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
          <div class="linking-illustration"><img src="data:image/jpeg;base64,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" alt="Dispositivo Bee Devices con señal de vinculación" /></div>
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
          <button type="button" class="pairing-close" (click)="closePairing()" aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
          <div class="pairing-dialog-content">
            <div class="pairing-heading">
              <h2 id="pairing-title">Sincronizar Bee Devices</h2>
              <p>Conecta y sincroniza tus dispositivos Bee. Introduce tus datos de acceso y servidor para vincular tu dispositivo de forma segura.</p>
            </div>
            <section class="pairing-form-card">
              <div class="pairing-brand"><span class="pairing-bee-mark"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 8c-5-7-11-2-7 3M16 8c5-7 11-2 7 3M16 9v17M10 13c-5 0-7 7-2 9l8 3 8-3c5-2 3-9-2-9l-6 4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 17h12M11 21h10" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></span><strong>BEE DEVICES</strong></div>
              <label class="pairing-field-label" for="device-name">Usuario</label>
              <span class="pairing-field-hint">Nombre de usuario</span>
              <div class="pairing-input-wrap"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M4 20c0-4 3.2-6 8-6s8 2 8 6"/></svg><input id="device-name" [(ngModel)]="deviceName" maxlength="80" placeholder="ej. usuario@bee.com" autocomplete="username" required></div>
              <label class="pairing-field-label api-label" for="server-url">Servidor API</label>
              <span class="pairing-field-hint">Configuración del servidor API</span>
              <div class="pairing-input-wrap api-input-wrap" [class.api-editing]="apiUrlEditable" (click)="enableApiUrlEdit()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18h11a4 4 0 0 0 .4-8A6.5 6.5 0 0 0 6 9a4.5 4.5 0 0 0 1 9Z"/></svg><input id="server-url" [(ngModel)]="apiUrl" [readonly]="!apiUrlEditable" (blur)="validateApiUrl()" autocomplete="url" spellcheck="false" aria-label="Dirección del servidor API"><span class="https-pill" *ngIf="!apiUrlEditable">HTTPS activo</span><span class="api-edit-hint" *ngIf="apiUrlEditable">Editable</span></div>
              <button type="button" class="pair-scan-button" (click)="scanAndPair()" [disabled]="busy || !deviceName.trim()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8h3v3H8zM15 8h2v2h-2zM8 15h2v2H8zM14 14h3v3h-3z"/></svg><span>{{ busy ? 'Preparando lector…' : 'Escanear código QR' }}</span></button>
              <div class="pairing-divider"><span></span><em>-- o configurar manualmente --</em><span></span></div>
              <button type="button" class="pairing-help-link" (click)="showPairingHelp = !showPairingHelp">¿Dónde encuentro mi código?</button>
              <p class="pairing-help-copy" *ngIf="showPairingHelp">Genera el código QR desde el panel de Bee Core, en la sección de dispositivos conectados.</p>
              <p class="pairing-error" *ngIf="error" role="alert">{{ error }}</p>
            </section>
            <section class="pairing-device-hint"><svg viewBox="0 0 150 82" aria-hidden="true"><rect x="17" y="7" width="38" height="68" rx="7" fill="#eef0ff" stroke="#525c70" stroke-width="3"/><path d="M29 14h14M33 67h6" stroke="#525c70" stroke-width="2" stroke-linecap="round"/><path d="M73 27q13 13 0 26M82 20q20 20 0 40" fill="none" stroke="#8a84e8" stroke-width="3" stroke-linecap="round"/><path d="M119 22c-8-13-18-6-12 2M119 22c8-13 18-6 12 2M119 24v45m-11-35c-9 0-12 12-3 16l14 5 14-5c9-4 6-16-3-16l-11 7z" fill="#dedbff" stroke="#59617a" stroke-width="2.5" stroke-linejoin="round"/><path d="M108 45h22M110 54h18" stroke="#7770dc" stroke-width="2.5"/></svg></section>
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


    /* Pantalla de vinculación: reproducción estricta de la referencia aprobada. */
    .linking-screen{min-height:100svh;background:#f1f2f3;color:#202938;display:flex;flex-direction:column;align-items:center;padding:0 16px 18px}
    .linking-header{width:calc(100% + 32px);height:104px;flex:0 0 104px;padding:24px 27px 15px;display:flex;align-items:center;justify-content:space-between;background:#fff;border-bottom:1px solid #e6e8eb}
    .linking-heading h1{margin:0;color:#182331;font-size:23px;line-height:1.2;font-weight:750;letter-spacing:-.55px}
    .linking-heading p{margin:3px 0 0;color:#6d7480;font-size:16px;line-height:1.25}
    .linking-info{width:27px;height:27px;border:2px solid #515c69;border-radius:50%;background:transparent;color:#515c69;font-family:Georgia,serif;font-size:17px;font-weight:700;line-height:22px;padding:0;text-align:center}
    .linking-card{width:min(100%,520px);margin:20px auto 0;padding:31px 25px 24px;border:1px solid #e7e8eb;border-radius:19px;background:#fff;box-shadow:0 7px 17px #1e293b12;display:flex;flex-direction:column;align-items:stretch}
    .linking-illustration{height:270px;display:flex;align-items:center;justify-content:center;margin:-2px 0 12px}
    .linking-illustration img{width:min(100%,350px);height:100%;object-fit:contain;display:block}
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
  apiUrlEditable = false;
  showPairingHelp = false;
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
