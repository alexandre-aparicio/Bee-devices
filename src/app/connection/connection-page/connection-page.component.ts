import { Component } from "@angular/core";
import { ConnectionHeaderComponent } from "../shared/connection-header/connection-header.component";

/** Presentational page for an unpaired device. Core/API logic stays outside this component. */
@Component({
  selector: "bee-connection-page",
  standalone: true,
  imports: [ConnectionHeaderComponent],
  templateUrl: "./connection-page.component.html",
  styleUrl: "./connection-page.component.css",
})
export class ConnectionPageComponent {}
