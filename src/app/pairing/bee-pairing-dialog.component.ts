import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Input, Output, ViewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { BeeConnectionHeaderComponent } from "../connection-header.component";
import { BeeButtonComponent, BeeCardComponent, BeeFieldComponent } from "../shared/ui/bee-ui";

@Component({
  selector: "bee-pairing-dialog",
  standalone: true,
  imports: [CommonModule, FormsModule, BeeConnectionHeaderComponent, BeeButtonComponent, BeeCardComponent, BeeFieldComponent],
  template: `
    <main class="connection-screen" aria-label="Sincronización Bee Device">
      <bee-connection-header title="Bee Device" subtitle="Sincronización" action="close"
        [disabled]="busy" (actionClick)="requestClose()"></bee-connection-header>

      <bee-card hostClass="connection-card connection-card--main connection-card--centered">
        <p class="connection-intro">Introduce tus datos de acceso y servidor para vincular tu dispositivo de forma segura</p>

        <div class="connection-form">
          <div class="connection-field">
            <label class="connection-label" for="pairing-user">Usuario</label>
            <span class="connection-caption">Nombre de usuario</span>
            <bee-field className="connection-input" id="pairing-user" type="text"
              [value]="deviceName" (valueChange)="deviceNameChange.emit($event)"
              [maxLength]="80" placeholder="ej. usuario@bee.com"
              autocomplete="username" [required]="true">
              <svg beeFieldPrefix viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3-6 8-6s8 2 8 6z"/></svg>
            </bee-field>
          </div>

          <div class="connection-field">
            <label class="connection-label" for="pairing-api">Servidor API</label>
            <span class="connection-caption">Configuración del servidor API</span>
            <bee-field #apiField className="connection-input connection-input--action"
              id="pairing-api" type="url" [value]="apiUrl"
              (valueChange)="apiUrlChange.emit($event)" [readonly]="!apiEditing"
              (blur)="commitApiUrl()" autocomplete="url">
              <svg beeFieldPrefix viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18h12a4 4 0 0 0 .4-8A6.5 6.5 0 0 0 6 9a4.5 4.5 0 0 0 0 9z"/></svg>
              <span beeFieldSuffix class="connection-pill" *ngIf="!apiEditing">HTTPS activo</span>
            </bee-field>
          </div>
        </div>

        <p class="connection-error" *ngIf="error" role="alert">{{ error }}</p>

        <bee-button className="connection-button connection-button--spaced"
          [disabled]="busy || !deviceName.trim()" (click)="scan.emit()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8h3v3H8zM15 8h2v2h-2zM8 15h2v2H8zM14 14h3v3h-3z"/></svg>
          <span>{{ busy ? 'Preparando lector…' : 'Escanear código QR' }}</span>
        </bee-button>

        <div class="connection-divider"><span></span><em>-- o configurar manualmente --</em><span></span></div>
        <p class="connection-help">¿Dónde encuentro mi código?</p>
      </bee-card>

      <bee-card hostClass="connection-card connection-card--media" aria-hidden="true">
        <img class="connection-image" src="assets/phone-bee-signal.webp" alt="">
      </bee-card>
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
  @ViewChild("apiField") private apiField?: BeeFieldComponent;

  enableApiEditing(): void {
    if (this.apiEditing) return;
    this.apiEditing = true;
    this.apiField?.focus();
  }

  commitApiUrl(): void {
    if (!this.apiEditing) return;
    this.apiEditing = false;
    this.apiUrlCommit.emit();
  }

  requestClose(): void { if (!this.busy) this.close.emit(); }
}
