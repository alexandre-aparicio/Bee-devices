import { Component, EventEmitter, Input, Output } from "@angular/core";
import { BeeConnectionHeaderComponent } from "./connection-header.component";
type ConnectionScreenLayout = "linking" | "pairing";
type ConnectionScreenAction = "info" | "close";
@Component({ selector: "bee-connection-screen", standalone: true, imports: [BeeConnectionHeaderComponent], template: `
  <main class="connection-screen" [class.connection-screen--linking]="layout === 'linking'" [class.connection-screen--pairing]="layout === 'pairing'" [attr.aria-label]="subtitle + ' Bee Device'">
    <bee-connection-header title="Bee Device" [subtitle]="subtitle" [action]="action" [disabled]="disabled" (actionClick)="actionClick.emit()"></bee-connection-header>
    <div class="connection-screen__content"><ng-content></ng-content></div>
  </main>
` })
export class BeeConnectionScreenComponent {
  @Input() subtitle = "";
  @Input() action: ConnectionScreenAction = "info";
  @Input() layout: ConnectionScreenLayout = "linking";
  @Input() disabled = false;
  @Output() actionClick = new EventEmitter<void>();
}
