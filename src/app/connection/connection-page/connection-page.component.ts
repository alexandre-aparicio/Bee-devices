import { Component, EventEmitter, Input, Output } from "@angular/core";
import { BeeConnectionScreenComponent } from "../../connection-screen.component";
import { BeeButtonComponent, BeeCardComponent } from "../../shared/ui/bee-ui";

/**
 * Página de dispositivo sin vincular.
 * Emite las acciones al template anfitrión; no contiene lógica de API ni de sesión.
 */
@Component({
  selector: "bee-connection-page",
  standalone: true,
  imports: [BeeConnectionScreenComponent, BeeCardComponent, BeeButtonComponent],
  templateUrl: "./connection-page.component.html",
  styleUrl: "./connection-page.component.css",
})
export class ConnectionPageComponent {
  @Input() busy = false;

  @Output() pairingRequested = new EventEmitter<void>();
  @Output() supportRequested = new EventEmitter<void>();
}
