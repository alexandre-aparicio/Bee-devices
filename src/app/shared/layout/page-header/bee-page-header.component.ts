import { Component, EventEmitter, Input, Output, ViewEncapsulation } from "@angular/core";
import { BeeHeaderBaseComponent } from "../header-base/header-base.component";

/** Shared page header used by the active Bee Devices screens. */
@Component({
  selector: "bee-page-header",
  standalone: true,
  imports: [BeeHeaderBaseComponent],
  encapsulation: ViewEncapsulation.None,
  templateUrl: "./bee-page-header.component.html",
  styleUrl: "./bee-page-header.component.css",
})
export class BeePageHeaderComponent {
  @Input() menuOpen = false;
  @Output() menuToggle = new EventEmitter<void>();
}
