import { Component } from "@angular/core";
import { ConnectionHeaderComponent } from "../shared/connection-header/connection-header.component";

/** Presentational page shown after the pairing request while Bee Core approval is pending. */
@Component({
  selector: "bee-waiting-confirmation-page",
  standalone: true,
  imports: [ConnectionHeaderComponent],
  templateUrl: "./waiting-confirmation-page.component.html",
  styleUrl: "./waiting-confirmation-page.component.css",
})
export class WaitingConfirmationPageComponent {}
