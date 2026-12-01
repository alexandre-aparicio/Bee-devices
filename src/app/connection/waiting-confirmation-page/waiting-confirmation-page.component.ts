import { CommonModule } from "@angular/common";
import { Component, Input } from "@angular/core";
import { ConnectionHeaderComponent } from "../shared/connection-header/connection-header.component";
import { BeeCardComponent } from "../../shared/ui/bee-ui";

/** Página visual de espera mientras Bee Core autoriza el dispositivo. */
@Component({
  selector: "bee-waiting-confirmation-page",
  standalone: true,
  imports: [CommonModule, ConnectionHeaderComponent, BeeCardComponent],
  templateUrl: "./waiting-confirmation-page.component.html",
  styleUrl: "./waiting-confirmation-page.component.css",
})
export class WaitingConfirmationPageComponent {
  @Input() deviceName = "";
  @Input() requestedAt = "";
  @Input() checking = false;
  @Input() error = "";
}
