import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Input, Output } from "@angular/core";
import { BeeButtonComponent, BeeCardComponent } from "../shared/ui/bee-ui";

@Component({
  selector: "bee-pending-approval",
  standalone: true,
  imports: [CommonModule, BeeButtonComponent, BeeCardComponent],
  template: `
    <main class="approval-screen">
      <header class="approval-header">
        <button type="button" class="back-button" aria-label="Volver" (click)="back.emit()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"/></svg>
        </button>
        <div class="header-copy"><h1>Bee Devices</h1><p>Vinculación y Acceso</p></div>
        <button type="button" class="help-button" aria-label="Ayuda" (click)="help.emit()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M9.7 9a2.4 2.4 0 1 1 4.1 1.7c-1.1 1-1.8 1.3-1.8 2.8M12 17.1h.01"/></svg>
        </button>
      </header>

      <bee-card hostClass="approval-card">
        <div class="approval-illustration" aria-label="Dispositivo Bee esperando autorización en Bee Core">
          <svg viewBox="0 0 440 210" role="img">
            <defs>
              <linearGradient id="bee-device-top" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#dfe4ec"/></linearGradient>
              <linearGradient id="bee-cloud" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#cfd3ed"/></linearGradient>
              <linearGradient id="bee-shield" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffdfaa"/><stop offset="1" stop-color="#d78b3e"/></linearGradient>
            </defs>
            <path d="M102 91C116 43 154 27 195 36" fill="none" stroke="#c9cbd7" stroke-width="2.5" stroke-dasharray="4 5"/>
            <path d="m187 28 10 8-11 5" fill="none" stroke="#b8bacb" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M278 135c-18 37-48 54-91 57" fill="none" stroke="#a9a0d8" stroke-width="2.5" stroke-dasharray="4 5"/>
            <path d="m193 184-9 9 13 1" fill="none" stroke="#8f86c8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            <g transform="translate(30 82)">
              <path d="m7 39 15-31 80-19 59 34 3 55-16 20-82 18L9 88z" fill="#c6ccd8" stroke="#798397" stroke-width="2"/>
              <path d="m7 39 15-31 80-19 59 34-65 25z" fill="url(#bee-device-top)" stroke="#8791a4" stroke-width="2"/>
              <path d="m96 48 65-25 3 55-16 20-82 18-1-52z" fill="#d9dee8" stroke="#8791a4" stroke-width="2"/>
              <path d="m26 91 14 7 1 8-14-6z" fill="#8993a6"/>
              <g transform="translate(76 48) rotate(-12)" stroke="#657187" stroke-width="2.6" fill="none" stroke-linecap="round">
                <path d="M-5-5-13-14m22 9 8-9"/>
                <ellipse cx="-11" cy="0" rx="13" ry="8" fill="#edf0f5"/>
                <ellipse cx="11" cy="0" rx="13" ry="8" fill="#edf0f5"/>
                <path d="M-7-10c-7 0-9 21 0 22h14c9-1 7-22 0-22z" fill="#b9c1d0"/>
                <path d="M-7-2H7M-7 5H7"/>
              </g>
            </g>
            <g fill="none" stroke="#9c91df" stroke-width="4" stroke-linecap="round">
              <path d="M204 84q15 12 4 28M215 75q22 18 7 42M226 67q27 23 10 53"/>
            </g>
            <g transform="translate(246 15)">
              <path d="M47 24c12-17 37-14 46 3 22-4 38 14 36 34 20 12 17 42-7 49H31C1 108-8 80 10 61c-1-23 20-39 37-37z" fill="url(#bee-cloud)" stroke="#8990b4" stroke-width="2"/>
              <path d="M34 30c12-12 27-9 34 0 13-6 28 1 31 16 15 3 23 21 15 35" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
              <path d="M34 44 61 39 89 51 86 91 60 108 34 91z" fill="url(#bee-shield)" stroke="#b87936" stroke-width="2.5"/>
              <path d="M47 52 73 57 70 82 60 91 49 82z" fill="none" stroke="#fff1d7" stroke-width="3"/>
              <path d="m58 60 8 3-2 10-5 5-4-7z" fill="#fff0d4" stroke="#a86a2f" stroke-width="1.5"/>
              <circle cx="91" cy="94" r="16" fill="#ffedcf" stroke="#bd8445" stroke-width="2.5"/>
              <path d="M91 84v11l6 4" fill="none" stroke="#b87936" stroke-width="2.5" stroke-linecap="round"/>
            </g>
          </svg>
        </div>

        <div class="status-chip"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v3l-2 3 2 3v3H7v-3l2-3-2-3zM7 21h10"/></svg><span>Pendiente de autorización</span></div>

        <h2>Esperando autorización</h2>
        <p class="intro">Tu solicitud de vinculación ha sido enviada con éxito a Bee Core.</p>
        <p class="description">El administrador del sistema debe autorizar este dispositivo antes de que puedas comenzar a fichar y registrar tu jornada. Te notificaremos en cuanto esté aprobado.</p>

        <div class="request-details">
          <div class="detail-status"><span class="orange-dot"></span><span>Estado: <strong>Pendiente de aprobación</strong></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v3l-2 3 2 3v3H7v-3l2-3-2-3zM7 21h10"/></svg></div>
          <div>Dispositivo: <strong>{{ deviceName || 'Bee Device' }}</strong></div>
          <div>Usuario: <strong>{{ userLabel || 'Desconocido' }}</strong></div>
          <div>Correo: <strong>{{ userEmail || 'Desconocido' }}</strong></div>
          <div>Solicitado: <strong>{{ requestedAt || 'Hora no disponible' }}</strong></div>
          <div class="device-id" *ngIf="deviceId">ID de solicitud: {{ deviceId }}</div>
        </div>

        <div class="checking" *ngIf="checking"><span class="spinner"></span><span>Verificando credenciales...</span></div>
        <p class="approval-error" *ngIf="error" role="alert">{{ error }}</p>
        <bee-button className="check-button" [disabled]="checking" (click)="check.emit()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3"/></svg>
          <span>{{ checking ? 'Comprobando…' : 'Comprobar estado' }}</span>
        </bee-button>
        <button class="support-link" type="button" (click)="help.emit()">Contactar con soporte técnico</button>
      </bee-card>
    </main>
  `,
})
export class BeePendingApprovalComponent {
  @Input() deviceName = "";
  @Input() userLabel = "Desconocido";
  @Input() userEmail = "Desconocido";
  @Input() requestedAt = "";
  @Input() deviceId = "";
  @Input() checking = false;
  @Input() error = "";
  @Output() back = new EventEmitter<void>();
  @Output() help = new EventEmitter<void>();
  @Output() check = new EventEmitter<void>();
}
