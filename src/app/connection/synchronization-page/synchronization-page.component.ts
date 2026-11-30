import { Component } from "@angular/core";
import { ConnectionHeaderComponent } from "../shared/connection-header/connection-header.component";

/** Presentational synchronization page. Inputs, QR and API actions are supplied by its host. */
@Component({
  selector: "bee-synchronization-page",
  standalone: true,
  imports: [ConnectionHeaderComponent],
  templateUrl: "./synchronization-page.component.html",
  styleUrl: "./synchronization-page.component.css",
})
export class SynchronizationPageComponent {}
