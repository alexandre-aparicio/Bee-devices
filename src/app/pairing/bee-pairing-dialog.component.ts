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

      <section class="pairing-card connection-card">
        <p class="pairing-intro">Introduce tus datos de acceso y servidor para vincular tu dispositivo de forma segura</p>

        <div class="pairing-fields">
          <div class="pairing-field">
            <label class="field-label" for="pairing-user">Usuario</label>
            <span class="field-caption">Nombre de usuario</span>
            <div class="input-wrap">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3-6 8-6s8 2 8 6z"/></svg>
            <input id="pairing-user" type="text" [ngModel]="deviceName"
              (ngModelChange)="deviceNameChange.emit($event)" maxlength="80"
              placeholder="ej. usuario@bee.com" autocomplete="username" required>
            </div>
          </div>

          <div class="pairing-field">
          <label class="field-label" for="pairing-api">Servidor API</label>
          <span class="field-caption">Configuración del servidor API</span>
          <div class="input-wrap api-wrap" [class.api-editing]="apiEditing" (click)="enableApiEditing(apiInput)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18h12a4 4 0 0 0 .4-8A6.5 6.5 0 0 0 6 9a4.5 4.5 0 0 0 0 9z"/></svg>
            <input #apiInput id="pairing-api" type="url" [ngModel]="apiUrl"
              (ngModelChange)="apiUrlChange.emit($event)" [readOnly]="!apiEditing"
              (blur)="commitApiUrl()" autocomplete="url" spellcheck="false">
            <span class="https-pill" *ngIf="!apiEditing">HTTPS activo</span>
          </div>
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

      <div class="pairing-decoration connection-card" aria-hidden="true">
        <img src="assets/phone-bee-signal.webp" alt="">
      </div>
    </main>
  `,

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
