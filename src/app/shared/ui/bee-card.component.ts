import { CommonModule } from "@angular/common";
import { Component, Input } from "@angular/core";
import { MatCardModule } from "@angular/material/card";

@Component({
  selector: "bee-card",
  standalone: true,
  imports: [CommonModule, MatCardModule],
  template: `
    <mat-card
      class="bee-ui-card"
      [ngClass]="hostClass"
      [class.bee-ui-card--outlined]="outlined"
      [class.bee-ui-card--flat]="flat">
      <ng-content></ng-content>
    </mat-card>
  `
})
export class BeeCardComponent {
  @Input() hostClass = "";
  @Input() outlined = false;
  @Input() flat = false;
}
