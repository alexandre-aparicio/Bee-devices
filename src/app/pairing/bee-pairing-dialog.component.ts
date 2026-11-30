import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Input, Output } from "@angular/core";
import { FormsModule } from "@angular/forms";

/**
 * Independent pairing dialog.
 * Its visual system is intentionally isolated from the app shell and device templates.
 */
@Component({
  selector: "bee-pairing-dialog",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="pairing-overlay" (click)="requestClose()">
      <section class="pairing-window" role="dialog" aria-modal="true"
        aria-labelledby="pairing-window-title"
        (click)="$event.stopPropagation()">
        <button class="pairing-window-close" type="button" aria-label="Cerrar"
          [disabled]="busy" (click)="requestClose()">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18"/>
          </svg>
        </button>

        <header class="pairing-window-heading">
          <span class="pairing-window-eyebrow">BEE DEVICES</span>
          <h2 id="pairing-window-title">Sincronizar Bee Devices</h2>
          <p>Conecta tu dispositivo a Bee Core para comenzar la sincronización.</p>
        </header>

        <div class="pairing-window-content">
          <label class="pairing-window-label" for="pairing-user">Usuario <span>*</span></label>
          <input id="pairing-user" class="pairing-window-input" type="text"
            [ngModel]="deviceName" (ngModelChange)="deviceNameChange.emit($event)"
            maxlength="80" placeholder="Introduce tu nombre de usuario"
            autocomplete="username" required>

          <label class="pairing-window-label pairing-api-label" for="pairing-api">Configuración del servidor API</label>
          <div class="pairing-api-control" [class.is-editing]="apiEditing"
            (click)="enableApiEditing()">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7.5h16M4 12h16M4 16.5h10"/>
            </svg>
            <input id="pairing-api" type="url" [ngModel]="apiUrl"
              (ngModelChange)="apiUrlChange.emit($event)"
              [readOnly]="!apiEditing" (blur)="commitApiUrl()"
              autocomplete="url" spellcheck="false"
              aria-label="Dirección del servidor API">
            <span class="pairing-api-state" *ngIf="!apiEditing">Tocar para editar</span>
            <span class="pairing-api-state editing" *ngIf="apiEditing">Editable</span>
          </div>
          <p class="pairing-window-hint">Servidor predeterminado de Bee Projects.</p>

          <p class="pairing-window-error" *ngIf="error" role="alert">{{ error }}</p>

          <button class="pairing-window-scan" type="button"
            [disabled]="busy || !deviceName.trim()" (click)="scan.emit()">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8h3v3H8zM15 8h2v2h-2zM8 15h2v2H8zM14 14h3v3h-3z"/>
            </svg>
            <span>{{ busy ? 'Preparando lector…' : 'Escanear código QR' }}</span>
          </button>
        </div>
      </section>
    </div>
  `,
  styles: [`
    :host{position:fixed;inset:0;z-index:1300;display:block;font-family:inherit;color:#202938}
    .pairing-overlay{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(31,39,55,.24);backdrop-filter:blur(2px)}
    .pairing-window{position:relative;width:min(100%,520px);max-height:calc(100dvh - 36px);overflow:auto;box-sizing:border-box;padding:78px 30px 30px;border:1px solid #e4e6ea;border-radius:20px;background:#fff;box-shadow:0 16px 42px rgba(27,36,52,.16);animation:pairing-window-enter .48s cubic-bezier(.2,.78,.22,1) both}
    .pairing-window-close{position:absolute;top:20px;right:20px;width:40px;height:40px;display:grid;place-items:center;padding:0;border:1px solid #dfe2e7;border-radius:50%;background:#fff;color:#515c69;cursor:pointer}
    .pairing-window-close svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
    .pairing-window-close:disabled{opacity:.45;cursor:default}
    .pairing-window-heading{margin:0 0 27px}
    .pairing-window-eyebrow{display:block;margin-bottom:10px;color:#7770e9;font-size:11px;font-weight:750;letter-spacing:1.5px}
    .pairing-window-heading h2{margin:0 0 9px;color:#182331;font-size:26px;line-height:1.2;font-weight:750;letter-spacing:-.6px}
    .pairing-window-heading p{margin:0;color:#6d7480;font-size:15px;line-height:1.5}
    .pairing-window-content{display:flex;flex-direction:column;align-items:stretch}
    .pairing-window-label{display:block;margin:0 0 9px;color:#303743;font-size:14px;font-weight:700}
    .pairing-window-label span{color:#665de0}
    .pairing-window-input,.pairing-api-control{width:100%;height:54px;box-sizing:border-box;border:1px solid #d9dce2;border-radius:11px;background:#fafbfc}
    .pairing-window-input{padding:0 15px;color:#202938;font:inherit;font-size:15px;outline:none}
    .pairing-window-input:focus,.pairing-api-control:focus-within{border-color:#7770ee;box-shadow:0 0 0 3px rgba(105,96,226,.12)}
    .pairing-window-input::placeholder{color:#969ca6}
    .pairing-api-label{margin-top:22px}
    .pairing-api-control{display:flex;align-items:center;gap:11px;padding:0 13px;cursor:pointer}
    .pairing-api-control>svg{width:19px;height:19px;flex:none;fill:none;stroke:#747c89;stroke-width:1.7;stroke-linecap:round}
    .pairing-api-control input{min-width:0;flex:1;border:0;outline:0;background:transparent;color:#414957;font:inherit;font-size:14px}
    .pairing-api-control input[readonly]{cursor:pointer}
    .pairing-api-state{flex:none;padding:5px 8px;border-radius:20px;background:#f0efff;color:#5b54d7;font-size:10px;font-weight:700;white-space:nowrap}
    .pairing-api-state.editing{background:#fff3df;color:#9a6419}
    .pairing-api-control.is-editing{border-color:#7770ee;background:#fff}
    .pairing-window-hint{margin:8px 0 0;color:#8a909a;font-size:12px;line-height:1.4}
    .pairing-window-error{margin:13px 0 0;color:#b42318;font-size:13px;line-height:1.4}
    .pairing-window-scan{height:56px;width:100%;margin-top:25px;display:flex;align-items:center;justify-content:center;gap:11px;border:0;border-radius:12px;background:linear-gradient(105deg,#7770ee 0%,#574bd8 100%);box-shadow:0 6px 12px rgba(93,80,214,.22);color:#fff;font-size:16px;font-weight:750;cursor:pointer}
    .pairing-window-scan svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .pairing-window-scan:disabled{opacity:.55;cursor:default}
    @keyframes pairing-window-enter{from{opacity:0;transform:translate(-28px,-28px) scale(.965)}to{opacity:1;transform:translate(0,0) scale(1)}}
    @media(max-width:600px){.pairing-overlay{padding:12px}.pairing-window{max-height:calc(100dvh - 24px);padding:70px 20px 22px;border-radius:18px}.pairing-window-heading h2{font-size:23px}.pairing-window-close{top:16px;right:16px;width:38px;height:38px}.pairing-window-scan{height:54px}}
    @media(prefers-reduced-motion:reduce){.pairing-window{animation:none}}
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
  @Output() close = new EventEmitter<void>();
  apiEditing = false;

  enableApiEditing(): void {
    this.apiEditing = true;
  }

  commitApiUrl(): void {
    if (!this.apiEditing) return;
    this.apiEditing = false;
    this.apiUrlCommit.emit();
  }

  requestClose(): void {
    if (!this.busy) this.close.emit();
  }
}
