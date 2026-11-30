import { CommonModule } from "@angular/common";
import { Component, Input } from "@angular/core";
import { MatButtonModule } from "@angular/material/button";

@Component({
  selector: "bee-button",
  standalone: true,
  imports: [CommonModule, MatButtonModule],
  template: `
    <button
      matButton="filled"
      class="bee-ui-button"
      [ngClass]="className"
      [class.bee-ui-button--secondary]="variant === 'secondary'"
      [class.bee-ui-button--text]="variant === 'text'"
      [type]="type"
      [disabled]="disabled || loading"
      [attr.aria-busy]="loading ? 'true' : null">
      <ng-content></ng-content>
    </button>
  `
})
export class BeeButtonComponent {
  @Input() variant: "primary" | "secondary" | "text" = "primary";
  @Input() type: "button" | "submit" | "reset" = "button";
  @Input() className = "";
  @Input() disabled = false;
  @Input() loading = false;
}
