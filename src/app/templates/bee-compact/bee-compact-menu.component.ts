import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Input, Output, ViewEncapsulation } from "@angular/core";

@Component({
  selector: "bee-compact-menu",
  standalone: true,
  imports: [CommonModule],
  encapsulation: ViewEncapsulation.None,
  styleUrl: "./bee-compact-menu.component.css",
  templateUrl: "./bee-compact-menu.component.html"
})
export class BeeCompactMenuComponent {
  @Input() menuOpen = false;
  @Input() activeSection: "home" | "time-tracking" = "home";
  @Input() canShowTimeTracking = false;
  @Input() canClockIn = false;
  @Input() canClockOut = false;
  @Input() canRead = false;

  timeTrackingExpanded = false;

  @Output() menuOpenChange = new EventEmitter<boolean>();
  @Output() homeSelected = new EventEmitter<void>();
  @Output() timeTrackingSelected = new EventEmitter<"clock" | "history">();

  toggleTimeTracking(): void {
    this.timeTrackingExpanded = !this.timeTrackingExpanded;
  }
}
