import { CommonModule } from "@angular/common";
import { Component, Input, ViewEncapsulation } from "@angular/core";

/** Central Bee Horizon SVG icon catalogue. Replace a glyph here without editing its screens. */
@Component({
  selector: "bee-horizon-icon",
  standalone: true,
  imports: [CommonModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <svg class="bee-horizon-svg-icon" [attr.width]="size" [attr.height]="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" [attr.stroke-width]="weight" stroke-linecap="round" stroke-linejoin="round" role="img" [attr.aria-label]="label || name">
      <ng-container [ngSwitch]="name">
        <ng-container *ngSwitchCase="'home'"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10Z"/></ng-container>
        <ng-container *ngSwitchCase="'clock'"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></ng-container>
        <ng-container *ngSwitchCase="'history'"><path d="M4 19V5m0 14h16M8 15l3-4 3 2 5-7"/></ng-container>
        <ng-container *ngSwitchCase="'calendar'"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></ng-container>
        <ng-container *ngSwitchCase="'device'"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4"/></ng-container>
        <ng-container *ngSwitchCase="'sync'"><path d="M20 7v5h-5M4 17v-5h5M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3"/></ng-container>
        <ng-container *ngSwitchCase="'shield'"><path d="M12 3 20 6v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6l8-3Z"/><path d="m8 12 2.5 2.5L16 9"/></ng-container>
        <ng-container *ngSwitchCase="'scan'"><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M7 12h10M9 9v6m6-6v6"/></ng-container>
        <ng-container *ngSwitchCase="'pause'"><path d="M9 5v14M15 5v14"/></ng-container>
        <ng-container *ngSwitchCase="'play'"><path d="m8 5 11 7-11 7V5Z"/></ng-container>
        <ng-container *ngSwitchCase="'logout'"><path d="M10 17l5-5-5-5M15 12H3M12 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-6"/></ng-container>
        <ng-container *ngSwitchCase="'plus'"><path d="M12 5v14M5 12h14"/></ng-container>
        <ng-container *ngSwitchCase="'back'"><path d="m15 18-6-6 6-6M9 12h12"/></ng-container>
        <ng-container *ngSwitchCase="'close'"><path d="m6 6 12 12M18 6 6 18"/></ng-container>
        <ng-container *ngSwitchDefault><circle cx="12" cy="12" r="9"/><path d="M12 8v4m0 4h.01"/></ng-container>
      </ng-container>
    </svg>
  `,
  styles: [`.bee-horizon-svg-icon{display:inline-block;flex:none;vertical-align:middle;overflow:visible}`]
})
export class BeeHorizonIconComponent {
  @Input() name = "info";
  @Input() label = "";
  @Input() size = 22;
  @Input() weight = 1.8;
}
