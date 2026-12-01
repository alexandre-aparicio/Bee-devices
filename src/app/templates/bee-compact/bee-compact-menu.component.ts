import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Input, Output, ViewEncapsulation } from "@angular/core";

@Component({
  selector: "bee-compact-menu",
  standalone: true,
  imports: [CommonModule],
  encapsulation: ViewEncapsulation.None,
  styleUrl: "./bee-compact-menu.component.css",
  template: `
    <button class="compact-menu-trigger" type="button" (click)="menuOpenChange.emit(true)" aria-label="Abrir menú"><span></span><span></span><span></span></button>
    <div class="compact-menu-backdrop" *ngIf="menuOpen" (click)="menuOpenChange.emit(false)">
      <nav class="compact-menu-panel" aria-label="Menú principal" (click)="$event.stopPropagation()">
        <button class="compact-close" type="button" (click)="menuOpenChange.emit(false)" aria-label="Cerrar menú">×</button>
        <p class="compact-eyebrow">BEE DEVICES · MENÚ</p>
        <button class="compact-menu-item" type="button" [class.selected]="activeSection === 'home'" (click)="homeSelected.emit()">⌂ <span>Inicio</span><b>›</b></button>
        <div class="compact-group" *ngIf="canShowTimeTracking">
          <p>CONTROL HORARIO</p>
          <button class="compact-menu-item" *ngIf="canClockIn || canClockOut" type="button" (click)="timeTrackingSelected.emit('clock')">◷ <span>Entrada / Salida</span><b>›</b></button>
          <button class="compact-menu-item" *ngIf="canRead" type="button" (click)="timeTrackingSelected.emit('history')">▤ <span>Jornadas</span><b>›</b></button>
        </div>
        <button class="compact-menu-item" type="button" (click)="refreshRequested.emit()" [disabled]="busy">↻ <span>Actualizar dispositivo</span><b>›</b></button>
        <div class="compact-caption">Sesión sincronizada · Bee Core</div>
      </nav>
    </div>
  `
})
export class BeeCompactMenuComponent {
  @Input() menuOpen = false;
  @Input() busy = false;
  @Input() activeSection: "home" | "time-tracking" = "home";
  @Input() canShowTimeTracking = false;
  @Input() canClockIn = false;
  @Input() canClockOut = false;
  @Input() canRead = false;

  @Output() menuOpenChange = new EventEmitter<boolean>();
  @Output() homeSelected = new EventEmitter<void>();
  @Output() timeTrackingSelected = new EventEmitter<"clock" | "history">();
  @Output() refreshRequested = new EventEmitter<void>();
}
