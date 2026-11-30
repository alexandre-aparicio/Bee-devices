import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Input, Output } from "@angular/core";
import { FormsModule } from "@angular/forms";

@Component({
  selector: "bee-pairing-dialog",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <main class="pairing-screen" aria-label="Sincronización Bee Device">
      <header class="pairing-header">
        <button class="pairing-close" type="button" aria-label="Cerrar"
          [disabled]="busy" (click)="requestClose()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
        <div class="pairing-heading">
          <h1>Bee Device</h1>
          <p>Sincronización</p>
        </div>
      </header>

      <section class="pairing-card">
        <p class="pairing-intro">Introduce tus datos de acceso y servidor para vincular tu dispositivo de forma segura</p>

        <div class="pairing-fields">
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
        </div>

        <p class="pairing-error" *ngIf="error" role="alert">{{ error }}</p>

        <button type="button" class="linking-sync pairing-scan"
          [disabled]="busy || !deviceName.trim()" (click)="scan.emit()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8h3v3H8zM15 8h2v2h-2zM8 15h2v2H8zM14 14h3v3h-3z"/></svg>
          <span>{{ busy ? 'Preparando lector…' : 'Escanear código QR' }}</span>
        </button>

        <div class="manual-divider"><span></span><em>-- o configurar manualmente --</em><span></span></div>
        <p class="help-text">¿Dónde encuentro mi código?</p>
      </section>

      <div class="pairing-decoration" aria-hidden="true">
        <img src="assets/phone-bee-signal.webp" alt="">
      </div>
    </main>
  `,
  styles: [`
    :host{position:fixed;inset:0;z-index:1300;display:block;font-family:inherit;color:#171f30}
    .pairing-screen{position:absolute;inset:0;width:100%;height:100%;height:100dvh;box-sizing:border-box;overflow:hidden;display:flex;flex-direction:column;align-items:center;padding:calc(env(safe-area-inset-top) + 14px) 20px calc(env(safe-area-inset-bottom) + 8px);background:#f1f2f4}
    .pairing-header{position:relative;width:min(100%,520px);min-height:54px;display:flex;align-items:center;justify-content:center;flex:none}
    .pairing-close{position:absolute;left:0;top:50%;transform:translateY(-50%);width:40px;height:40px;display:grid;place-items:center;padding:0;border:0;border-radius:50%;background:#fff;color:#3e4758;box-shadow:0 2px 8px #20283a20;cursor:pointer}
    .pairing-close svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}
    .pairing-close:disabled{opacity:.5}
    .pairing-heading{text-align:center}
    .pairing-heading h1{margin:0;color:#171c27;font-size:clamp(24px,6.8vw,28px);line-height:1.15;font-weight:750;letter-spacing:-.8px}
    .pairing-heading p{margin:4px 0 0;color:#626875;font-size:13px;line-height:1.35;font-weight:400}
    .pairing-card{width:min(100%,460px);box-sizing:border-box;margin:clamp(8px,2vh,18px) auto 0;padding:clamp(15px,2.4vh,22px) clamp(16px,4.5vw,22px);border:1px solid #e6e7eb;border-radius:22px;background:#fff;box-shadow:0 3px 8px #1c243010;flex:none}
    .pairing-intro{margin:0 0 clamp(12px,2vh,18px);color:#4f5664;font-size:13px;line-height:1.45;text-align:center}
    .field-label{display:block;margin:0 0 5px;color:#171c27;font-size:14px;font-weight:650}
    .field-caption{display:block;margin:0 0 7px;color:#626875;font-size:12px}
    .input-wrap{height:48px;box-sizing:border-box;display:flex;align-items:center;gap:11px;padding:0 12px;border:1.5px solid #b9bdc4;border-radius:11px;background:#fff;color:#667080}
    .input-wrap>svg{width:21px;height:21px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .input-wrap input{min-width:0;width:100%;border:0;outline:0;background:transparent;color:#4d5564;font:inherit;font-size:14px}
    .input-wrap input::placeholder{color:#737b88;opacity:1}
    .api-field-label{margin-top:16px}
    .api-wrap{cursor:pointer}
    .api-wrap input[readonly]{cursor:pointer}
    .api-wrap.api-editing{border-color:#6862df;box-shadow:0 0 0 2px #6862df18}
    .https-pill{flex:none;padding:6px 8px;border-radius:8px;background:#f0f1f3;color:#4c5360;font-size:10px;white-space:nowrap}
    .pairing-error{color:#c94c60;font-size:12px;line-height:1.4;margin:8px 0 0}
    .linking-sync.pairing-scan{width:100%;height:48px;min-height:48px;margin:16px 0 0;border:0;border-radius:11px;background:#625bf6;color:#fff;display:flex;align-items:center;justify-content:center;gap:10px;font-size:14px;font-weight:750;cursor:pointer;box-shadow:none}
    .linking-sync.pairing-scan svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .linking-sync.pairing-scan:disabled{opacity:.48;cursor:not-allowed}
    .manual-divider{display:flex;align-items:center;gap:9px;margin:14px 0 7px;color:#777e8a}
    .manual-divider span{height:1px;background:#d7d9de;flex:1}
    .manual-divider em{font-size:11px;font-style:normal;white-space:nowrap}
    .help-text{margin:0;text-align:center;color:#6660b9;font-size:12px;line-height:1.4}
    .pairing-decoration{width:min(100%,460px);min-height:0;flex:1 1 auto;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:5px 0 0}
    .pairing-decoration img{display:block;width:min(100%,360px);height:100%;max-height:100%;object-fit:contain;object-position:center}
    @media(max-height:700px){
      .pairing-screen{padding-top:calc(env(safe-area-inset-top) + 7px);padding-bottom:calc(env(safe-area-inset-bottom) + 4px)}
      .pairing-header{min-height:48px}
      .pairing-close{width:36px;height:36px}
      .pairing-card{margin-top:6px;padding:12px 15px}
      .pairing-intro{font-size:12px;margin-bottom:9px}
      .field-label{font-size:13px}.field-caption{font-size:11px;margin-bottom:5px}
      .input-wrap{height:42px}.input-wrap input{font-size:13px}
      .api-field-label{margin-top:10px}
      .linking-sync.pairing-scan{height:43px;min-height:43px;margin-top:10px;font-size:13px}
      .manual-divider{margin:9px 0 4px}.manual-divider em,.help-text{font-size:10px}
      .pairing-decoration{padding-top:2px}
    }
    @media(prefers-reduced-motion:reduce){.pairing-decoration img{animation:none}}
  `]
})
export class BeePairingDialogComponent {
  @Input() deviceName = "";
  @Input() apiUrl = "https://beecore.beeprojects.net/api";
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
