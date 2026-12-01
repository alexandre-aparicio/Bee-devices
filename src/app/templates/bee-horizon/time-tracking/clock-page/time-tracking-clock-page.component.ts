import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Input, Output } from "@angular/core";
import { BeeCardComponent } from "../../../../shared/ui/bee-card.component";

export type TimeTrackingClockSession = {
  status: "working" | "on_break" | "closed";
  startedAt: string;
};

@Component({
  selector: "bee-horizon-time-tracking-clock-page",
  standalone: true,
  imports: [CommonModule, BeeCardComponent],
  templateUrl: "./time-tracking-clock-page.component.html",
  styleUrl: "./time-tracking-clock-page.component.css",
})
export class TimeTrackingClockPageComponent {
  @Input() session: TimeTrackingClockSession | null = null;
  @Input() loading = false;
  @Input() busy = false;
  @Input() canClockIn = false;
  @Input() canClockOut = false;
  @Input() workedTime = "00 h 00 min";
  @Input() error = "";
  @Input() message = "";

  @Output() clockAction = new EventEmitter<"in" | "out">();

  get actionLabel(): string {
    if (this.busy) return "Registrando…";
    return this.session ? "Finalizar Jornada" : "Empezar Jornada";
  }

  get actionDirection(): "in" | "out" {
    return this.session ? "out" : "in";
  }

  get actionAllowed(): boolean {
    return this.actionDirection === "in" ? this.canClockIn : this.canClockOut;
  }

  get statusLabel(): string {
    if (this.session?.status === "on_break") return "Jornada en pausa";
    return this.session ? "Jornada Iniciada" : "Jornada Finalizada";
  }
}
