import { Component, EventEmitter, Input, Output } from "@angular/core";
import { BeeConnectionHeaderComponent } from "../connection-header.component";

@Component({
  selector: "bee-connection-screen",
  standalone: true,
  imports: [BeeConnectionHeaderComponent],
  template: `
    <main class="connection-screen" aria-label="Vinculación Bee Device">
      <bee-connection-header
        title="Bee Device"
        subtitle="Vinculación"
        action="info"
        (actionClick)="supportRequested.emit()">
      </bee-connection-header>

      <section class="connection-card">
        <div class="connection-illustration" role="img" aria-label="Dispositivo Bee buscando una conexión">
          <img class="connection-image" src="assets/bee-hub-disconnected.webp" alt="Bee Hub desconectado">
        </div>
        <h2 class="connection-title">Dispositivo no vinculado</h2>
        <p class="connection-copy">Este dispositivo aún no está conectado a Bee Core. Vincula tu dispositivo para comenzar a registrar tus horas de trabajo en tiempo real.</p>
        <p class="connection-copy connection-copy--spaced">Enciende el dispositivo Bee Devices y pulsa el botón de abajo para buscar y sincronizar vía Bluetooth.</p>

        <div class="connection-status"><span></span><span>Estado: <strong>Desconectado</strong></span></div>
        <button type="button" class="connection-button" (click)="pairingRequested.emit()" [disabled]="busy">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3"/></svg>
          <span>Sincronizar</span>
        </button>
      </section>
    </main>
  `
})
export class BeeConnectionScreenComponent {
  @Input() busy = false;
  @Output() pairingRequested = new EventEmitter<void>();
  @Output() supportRequested = new EventEmitter<void>();
}
