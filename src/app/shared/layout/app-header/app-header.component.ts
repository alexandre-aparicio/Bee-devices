import { Component, EventEmitter, Input, Output } from "@angular/core";
import { BeeHeaderBaseComponent } from "../header-base/header-base.component";

/** Application header variant. It shares dimensions, not content, with ConnectionHeader. */
@Component({
  selector: "bee-app-header",
  standalone: true,
  imports: [BeeHeaderBaseComponent],
  templateUrl: "./app-header.component.html",
  styleUrl: "./app-header.component.css",
})
export class AppHeaderComponent {
  @Input() title = "";
  @Input() brand = "BEE PROJECTS";
  @Output() menuRequested = new EventEmitter<void>();
  @Output() profileRequested = new EventEmitter<void>();
}
