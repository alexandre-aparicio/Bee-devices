import { CommonModule } from "@angular/common";
import { Component, Input } from "@angular/core";
import { MatCardModule } from "@angular/material/card";

@Component({
  selector: "bee-card",
  standalone: true,
  imports: [CommonModule, MatCardModule],
  styleUrl: "./bee-card.component.css",
  template: `
    <mat-card
      class="bee-ui-card"
      [ngClass]="hostClass"
      [class.bee-ui-card--outlined]="outlined"
      [class.bee-ui-card--flat]="flat"
      [class.bee-ui-card--vertical]="layout === 'vertical'"
      [class.bee-ui-card--fill]="fill">
      <ng-content select="[bee-card-media]"></ng-content>
      <ng-content select="[bee-card-content]"></ng-content>
      <ng-content select="[bee-card-actions]"></ng-content>
      <ng-content></ng-content>
    </mat-card>
  `
})
export class BeeCardComponent {
  @Input() hostClass = "";
  @Input() outlined = false;
  @Input() flat = false;
  @Input() layout: "default" | "vertical" = "default";
  @Input() fill = false;
}
