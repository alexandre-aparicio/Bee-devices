import { Component, EventEmitter, Input, Output } from "@angular/core";
import { CommonModule } from "@angular/common";

type ConnectionHeaderAction = "info" | "close";

@Component({
  selector: "bee-connection-header",
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="connection-header">
      <div class="connection-header__copy">
        <h1 class="connection-header__title">{{ title }}</h1>
        <p class="connection-header__subtitle">{{ subtitle }}</p>
      </div>
      <button
        class="connection-header__action"
        [class.connection-header__action--info]="action === 'info'"
        [class.connection-header__action--close]="action === 'close'"
        type="button"
        [attr.aria-label]="action === 'info' ? 'Información' : 'Cerrar'"
        [attr.title]="action === 'info' ? 'Información sobre la vinculación' : null"
        [disabled]="disabled"
        (click)="actionClick.emit()">
        <ng-container *ngIf="action === 'info'; else closeIcon">i</ng-container>
        <ng-template #closeIcon>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </ng-template>
      </button>
    </header>
  `
})
export class BeeConnectionHeaderComponent {
  @Input() title = "Bee Device";
  @Input() subtitle = "";
  @Input() action: ConnectionHeaderAction = "info";
  @Input() disabled = false;
  @Output() actionClick = new EventEmitter<void>();
}
