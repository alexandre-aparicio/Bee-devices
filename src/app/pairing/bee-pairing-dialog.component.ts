import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Input, Output } from "@angular/core";
import { FormsModule } from "@angular/forms";

@Component({
  selector: "bee-pairing-dialog",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="pairing-screen">
      <button class="pairing-close" type="button" aria-label="Cerrar"
        [disabled]="busy" (click)="requestClose()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>

      <header class="pairing-heading">
        <h1>Sincronizar Bee Devices</h1>
        <p>Conecta y sincroniza tus dispositivos Bee. Introduce tus datos de acceso y servidor para vincular tu dispositivo de forma segura.</p>
      </header>

      <section class="pairing-form-card">
        <div class="pairing-brand">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <g fill="none" stroke="#7166d9" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <path d="M13 8 9 4m10 4 4-4M11 13C6 8 2 13 5 17c2 3 5 2 7 0m8-4c5-5 9 0 6 4-2 3-5 2-7 0"/>
              <path d="M11 12c0-4 10-4 10 0v9c0 4-10 4-10 0zM11 16h10M11 20h10"/>
              <path d="m13 24-2 3m8-3 2 3"/>
            </g>
            <circle cx="14" cy="12" r="1" fill="#7166d9"/><circle cx="18" cy="12" r="1" fill="#7166d9"/>
          </svg>
          <span>BEE DEVICES</span>
        </div>

        <label class="field-label" for="pairing-user">Usuario</label>
        <span class="field-caption">Nombre de usuario</span>
        <div class="input-wrap">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3-6 8-6s8 2 8 6z"/></svg>
          <input id="pairing-user" type="text" [ngModel]="deviceName"
            (ngModelChange)="deviceNameChange.emit($event)" maxlength="80"
            placeholder="ej. usuario@bee.com" autocomplete="username" required>
        </div>

        <label class="field-label api-field-label" for="pairing-api">Servidor API</label>
        <span class="field-caption">Configuración del servidor API</span>
        <div class="input-wrap api-wrap" [class.api-editing]="apiEditing" (click)="enableApiEditing(apiInput)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18h12a4 4 0 0 0 .4-8A6.5 6.5 0 0 0 6 9a4.5 4.5 0 0 0 0 9z"/></svg>
          <input #apiInput id="pairing-api" type="url" [ngModel]="apiUrl"
            (ngModelChange)="apiUrlChange.emit($event)" [readOnly]="!apiEditing"
            (blur)="commitApiUrl()" autocomplete="url" spellcheck="false">
          <span class="https-pill" *ngIf="!apiEditing">HTTPS activo</span>
        </div>

        <p class="pairing-error" *ngIf="error" role="alert">{{ error }}</p>

        <button class="scan-button" type="button"
          [disabled]="busy || !deviceName.trim()" (click)="scan.emit()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8h3v3H8zM15 8h2v2h-2zM8 15h2v2H8zM14 14h3v3h-3z"/></svg>
          <span>{{ busy ? 'Preparando lector…' : 'Escanear código QR' }}</span>
        </button>

        <div class="manual-divider"><span></span><em>-- o configurar manualmente --</em><span></span></div>
        <button class="help-link" type="button" (click)="help.emit()">¿Dónde encuentro mi código?</button>
      </section>

      <section class="device-illustration" aria-label="Ilustración de conexión Bee Devices">
        <svg viewBox="0 0 260 112" role="img" aria-hidden="true">
          <g stroke="#515b70" stroke-width="3" stroke-linejoin="round">
            <rect x="34" y="12" width="43" height="88" rx="8" fill="#eef0ff"/>
            <rect x="49" y="18" width="13" height="3" rx="1.5" fill="#515b70" stroke="none"/>
            <circle cx="55.5" cy="90" r="3" fill="#515b70" stroke="none"/>
          </g>
          <g fill="none" stroke="#8278df" stroke-width="3" stroke-linecap="round">
            <path d="M91 43q12 13 0 26M101 35q19 21 0 42M111 29q25 27 0 54"/>
          </g>
          <g transform="translate(155 17)" stroke="#515b70" stroke-width="3" stroke-linejoin="round">
            <path d="M23 15 16 3m23 12 7-12" fill="none" stroke-linecap="round"/>
            <path d="M21 17C2 4-5 29 10 40c7 5 13 1 17-5M37 17C56 4 63 29 48 40c-7 5-13 1-17-5" fill="#e8e7ff"/>
            <path d="M19 18c0-12 20-12 20 0v43c0 10-20 10-20 0z" fill="#c8c4ff"/>
            <path d="M19 34h20M19 48h20" fill="none"/>
            <path d="m24 63-4 10m14-10 4 10" fill="none" stroke-linecap="round"/>
            <circle cx="25" cy="19" r="1.5" fill="#515b70" stroke="none"/><circle cx="33" cy="19" r="1.5" fill="#515b70" stroke="none"/>
          </g>
        </svg>
      </section>
    </div>
  `,
  styles: [`
    :host{position:fixed;inset:0;z-index:1300;display:block;font-family:inherit;color:#171f30}
    .pairing-screen{position:absolute;inset:0;box-sizing:border-box;overflow-y:auto;padding:clamp(92px,17vh,174px) 28px 30px;background:#f1f2f4;animation:pairing-enter .48s cubic-bezier(.18,.78,.22,1) both}
    .pairing-close{position:absolute;top:clamp(24px,7vh,94px);left:30px;width:58px;height:58px;display:grid;place-items:center;padding:0;border:0;border-radius:50%;background:#fff;color:#3e4758;box-shadow:0 2px 8px #20283a20;cursor:pointer}
    .pairing-close svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}
    .pairing-close:disabled{opacity:.5}
    .pairing-heading{width:min(100%,520px);margin:0 auto 34px}
    .pairing-heading h1{margin:0 0 13px;color:#171f30;font-size:clamp(25px,5.4vw,34px);line-height:1.16;font-weight:750;letter-spacing:-.8px}
    .pairing-heading p{margin:0;color:#303746;font-size:clamp(16px,3.8vw,22px);line-height:1.48}
    .pairing-form-card{width:min(100%,520px);box-sizing:border-box;margin:0 auto;padding:22px 22px 20px;border:1px solid #e6e7eb;border-radius:23px;background:#fff;box-shadow:0 3px 8px #1c243010}
    .pairing-brand{width:max-content;display:flex;align-items:center;gap:9px;padding:8px 13px;margin:0 0 24px;border:1px solid #d9dce3;border-radius:12px;background:#fafbfc;color:#555d6d;font-size:20px;letter-spacing:.2px}
    .pairing-brand svg{width:29px;height:29px}
    .field-label{display:block;margin:0 0 8px;color:#111827;font-size:21px;font-weight:650}
    .field-caption{display:block;margin:0 0 12px;color:#4f5664;font-size:19px}
    .input-wrap{height:66px;box-sizing:border-box;display:flex;align-items:center;gap:13px;padding:0 16px;border:1.5px solid #b9bdc4;border-radius:13px;background:#fff;color:#667080}
    .input-wrap>svg{width:25px;height:25px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .input-wrap input{min-width:0;width:100%;border:0;outline:0;background:transparent;color:#4d5564;font:inherit;font-size:19px}
    .input-wrap input::placeholder{color:#737b88;opacity:1}
    .api-field-label{margin-top:25px}
    .api-wrap{cursor:pointer}
    .api-wrap input[readonly]{cursor:pointer}
    .api-wrap.api-editing{border-color:#6862df;box-shadow:0 0 0 2px #6862df18}
    .https-pill{flex:none;padding:7px 10px;border-radius:9px;background:#f0f1f3;color:#4c5360;font-size:14px;white-space:nowrap}
    .scan-button{width:100%;height:66px;margin-top:33px;border:0;border-radius:13px;background:linear-gradient(105deg,#6862e8,#5c56df);color:#fff;display:flex;align-items:center;justify-content:center;gap:12px;font-size:21px;font-weight:700;cursor:pointer;box-shadow:none}
    .scan-button svg{width:27px;height:27px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .scan-button:disabled{opacity:.48;cursor:not-allowed}
    .pairing-error{color:#c94c60;font-size:13px;line-height:1.5;margin:12px 0 0}
    .manual-divider{display:flex;align-items:center;gap:11px;margin:22px 0 18px;color:#777e8a}
    .manual-divider span{height:1px;background:#d7d9de;flex:1}
    .manual-divider em{font-size:17px;font-style:normal;white-space:nowrap}
    .help-link{display:block;width:100%;min-height:44px;margin:0 auto;border:0;background:transparent;color:#6660b9;font-size:19px;cursor:pointer;padding:5px}
    .device-illustration{width:min(100%,520px);height:145px;box-sizing:border-box;display:grid;place-items:center;margin:32px auto 0;padding:12px;border:1px solid #e6e7eb;border-radius:23px;background:#fff;box-shadow:0 3px 8px #1c243010}
    .device-illustration svg{width:100%;height:100%;max-width:260px}
    @keyframes pairing-enter{from{opacity:0;transform:translate(-28px,-28px)}to{opacity:1;transform:translate(0,0)}}
    @media(max-width:600px){
      .pairing-screen{padding:clamp(90px,16.8vh,174px) 20px 24px}
      .pairing-close{left:20px;width:56px;height:56px}
      .pairing-heading{margin-bottom:32px}
      .pairing-heading h1{font-size:clamp(25px,5.4vw,34px)}
      .pairing-form-card{padding:22px 21px 17px;border-radius:22px}
      .pairing-brand{font-size:19px;margin-bottom:24px}
      .field-label{font-size:20px}.field-caption{font-size:18px}
      .input-wrap{height:65px}.input-wrap input{font-size:18px}
      .scan-button{height:66px;font-size:20px}
      .manual-divider em{font-size:16px}
      .help-link{font-size:18px}
      .device-illustration{height:135px;margin-top:31px}
    }
    @media(max-height:760px) and (max-width:600px){
      .pairing-screen{padding-top:112px}
      .pairing-heading{margin-bottom:20px}
      .pairing-heading p{font-size:16px}
      .pairing-form-card{padding:16px}
      .pairing-brand{margin-bottom:14px}
      .field-label{font-size:17px}.field-caption{font-size:15px;margin-bottom:8px}
      .input-wrap{height:54px}.input-wrap input{font-size:15px}
      .api-field-label{margin-top:16px}
      .scan-button{height:54px;margin-top:20px;font-size:17px}
      .manual-divider{margin:14px 0 10px}.manual-divider em{font-size:13px}
      .help-link{font-size:15px;min-height:36px}
      .device-illustration{height:105px;margin-top:18px}
    }
    @media(prefers-reduced-motion:reduce){.pairing-screen{animation:none}}
  `]
})
export class BeePairingDialogComponent {
  @Input() deviceName = "";
  @Input() apiUrl = "https://api.beeprojects.com";
  @Input() busy = false;
  @Input() error = "";
  @Output() deviceNameChange = new EventEmitter<string>();
  @Output() apiUrlChange = new EventEmitter<string>();
  @Output() apiUrlCommit = new EventEmitter<void>();
  @Output() scan = new EventEmitter<void>();
  @Output() help = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();
  apiEditing = false;

  enableApiEditing(input: HTMLInputElement): void {
    if (this.apiEditing) return;
    this.apiEditing = true;
    input.focus();
  }

  commitApiUrl(): void {
    if (!this.apiEditing) return;
    this.apiEditing = false;
    this.apiUrlCommit.emit();
  }

  requestClose(): void { if (!this.busy) this.close.emit(); }
}
