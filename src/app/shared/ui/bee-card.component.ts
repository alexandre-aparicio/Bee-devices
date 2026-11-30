import { Component, Input } from "@angular/core";
import { MatCardModule } from "@angular/material/card";

@Component({
  selector: "bee-card",
  standalone: true,
  imports: [MatCardModule],
  template: `
    <mat-card
      class="bee-ui-card"
      [class.bee-ui-card--outlined]="outlined"
      [class.bee-ui-card--flat]="flat">
      <ng-content></ng-content>
    </mat-card>
  `
})
export class BeeCardComponent {
  @Input() outlined = false;
  @Input() flat = false;
}
