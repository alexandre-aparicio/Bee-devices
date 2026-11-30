import { Component } from "@angular/core";
import { CommonModule } from "@angular/common";

/**
 * Shared geometric frame for application headers.
 * Concrete headers provide their own content through projection slots.
 */
@Component({
  selector: "bee-header-base",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./header-base.component.html",
  styleUrl: "./header-base.component.css",
})
export class BeeHeaderBaseComponent {}
