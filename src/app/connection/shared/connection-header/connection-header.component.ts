import { Component, Input } from "@angular/core";
import { BeeHeaderBaseComponent } from "../../../shared/layout/header-base/header-base.component";

/** Header variant shared by Connection, Synchronization and Waiting Confirmation. */
@Component({
  selector: "bee-connection-header",
  standalone: true,
  imports: [BeeHeaderBaseComponent],
  templateUrl: "./connection-header.component.html",
  styleUrl: "./connection-header.component.css",
})
export class ConnectionHeaderComponent {
  @Input() title = "Bee Device";
  @Input() subtitle = "";
}
