import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Input, Output } from "@angular/core";

@Component({
  selector: "bee-pending-approval",
  standalone: true,
  imports: [CommonModule],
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

      <section class="approval-card">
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
        <button class="check-button" type="button" [disabled]="checking" (click)="check.emit()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3"/></svg>
          <span>{{ checking ? 'Comprobando…' : 'Comprobar estado' }}</span>
        </button>
        <button class="support-link" type="button" (click)="help.emit()">Contactar con soporte técnico</button>
      </section>
    </main>
  `,
  styles: [`
    :host{display:block;min-height:100dvh;background:#f1f3f5;color:#171f30;font-family:inherit}
    .approval-screen{min-height:100dvh;box-sizing:border-box;background:#f1f3f5;padding-bottom:24px}
    .approval-header{height:82px;box-sizing:border-box;display:flex;align-items:center;gap:22px;padding:0 24px;background:#fff;border-bottom:1px solid #dfe2e6}
    .back-button,.help-button{flex:none;display:grid;place-items:center;padding:0;border:0;background:transparent;color:#414b5b;cursor:pointer}
    .back-button{width:42px;height:42px}
    .back-button svg{width:27px;height:27px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
    .header-copy{flex:1;min-width:0}
    .header-copy h1{margin:0;color:#171f30;font-size:25px;line-height:1.2;font-weight:700;letter-spacing:-.4px}
    .header-copy p{margin:4px 0 0;color:#586171;font-size:18px;line-height:1.2}
    .help-button{width:34px;height:34px}
    .help-button svg{width:29px;height:29px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .approval-card{width:min(100% - 40px,520px);box-sizing:border-box;margin:22px auto 0;padding:24px 24px 18px;border-radius:20px;background:#fff;box-shadow:0 3px 14px #18203312;text-align:center}
    .approval-illustration{width:100%;height:218px;display:grid;place-items:center;margin:0 auto 2px}
    .approval-illustration svg{width:100%;height:100%;max-width:440px}
    .status-chip{display:inline-flex;align-items:center;gap:7px;padding:7px 14px;margin:2px auto 28px;border-radius:30px;background:#fff0df;color:#c57b2f;font-size:16px;font-weight:600}
    .status-chip svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
    .approval-card h2{margin:0 0 22px;color:#151c2a;font-size:30px;line-height:1.2;font-weight:750;letter-spacing:-.7px}
    .intro,.description{margin:0 auto;color:#252d3b;font-size:19px;line-height:1.48}
    .intro{max-width:440px;margin-bottom:10px}
    .description{max-width:455px;margin-bottom:26px}
    .request-details{padding:14px 17px;border:1.5px solid #d9dce2;border-radius:13px;background:#fafbfc;text-align:left;color:#596171;font-size:18px;line-height:1.65}
    .request-details>div+div{margin-top:5px}
    .request-details strong{color:#171f30;font-weight:650}
    .detail-status{display:flex;align-items:center;gap:9px;color:#596171}
    .detail-status strong{color:#c57b2f}
    .orange-dot{width:11px;height:11px;flex:none;border-radius:50%;background:#e58a37;box-shadow:0 0 0 5px #fbe9d8}
    .detail-status>svg{width:24px;height:24px;margin-left:auto;fill:none;stroke:#cb853d;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
    .device-id{font-size:12px;color:#8a909b;overflow-wrap:anywhere}
    .checking{display:flex;align-items:center;justify-content:center;gap:12px;margin:27px 0 25px;color:#626a78;font-size:18px}
    .spinner{width:21px;height:21px;border:3px dotted #aab0bc;border-radius:50%;animation:spin 1.2s linear infinite}
    .approval-error{margin:10px 0;color:#c94c60;font-size:14px}
    .check-button{width:100%;height:62px;display:flex;align-items:center;justify-content:center;gap:12px;border:1.5px solid #625ce5;border-radius:12px;background:#fff;color:#5e59bd;font-size:20px;font-weight:650;cursor:pointer}
    .check-button svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
    .check-button:disabled{opacity:.55;cursor:wait}
    .support-link{margin:18px auto 0;padding:5px 8px;border:0;background:transparent;color:#606978;font-size:17px;font-weight:600;cursor:pointer}
    @keyframes spin{to{transform:rotate(360deg)}}
    @media(max-width:600px){
      .approval-header{height:82px;padding:0 18px;gap:15px}
      .header-copy h1{font-size:24px}.header-copy p{font-size:17px}
      .approval-card{width:calc(100% - 40px);margin-top:22px;padding:20px 20px 16px}
      .approval-illustration{height:218px}
      .status-chip{margin-bottom:27px;font-size:15px}
      .approval-card h2{font-size:29px;margin-bottom:22px}
      .intro,.description{font-size:18px}
      .description{margin-bottom:25px}
      .request-details{padding:13px 15px;font-size:17px}
      .checking{font-size:17px;margin:26px 0 24px}
      .check-button{height:62px;font-size:19px}
      .support-link{font-size:17px}
    }
    @media(max-height:760px) and (max-width:600px){
      .approval-card{margin-top:12px;padding:15px}
      .approval-illustration{height:165px}
      .status-chip{margin-bottom:17px}
      .approval-card h2{font-size:24px;margin-bottom:12px}
      .intro,.description{font-size:15px}
      .description{margin-bottom:15px}
      .request-details{font-size:14px;padding:10px 12px}
      .checking{margin:15px 0;font-size:14px}
      .check-button{height:50px;font-size:16px}
      .support-link{margin-top:10px;font-size:14px}
    }
    @media(prefers-reduced-motion:reduce){.spinner{animation:none}}
  `]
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
