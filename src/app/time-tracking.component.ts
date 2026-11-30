import { CommonModule } from "@angular/common";
import { ChangeDetectorRef, Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { TimeTrackingApiService } from "./time-tracking-api.service";

type ClockEvent = { type: "clock_in" | "break_start" | "break_end" | "clock_out"; occurredAt: string; source?: string };
type TimeSession = { id: string; status: "working" | "on_break" | "closed"; startedAt: string; endedAt: string | null; events: ClockEvent[] };
type Correction = { id: string; sessionId: string; eventType: "clock_in" | "clock_out"; originalAt: string; requestedAt: string; reason: string; status: "pending" | "approved" | "rejected"; createdAt: string; reviewedAt?: string; reviewNote?: string };

@Component({
  selector: "bee-time-tracking",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="tt-shell" *ngIf="canAccess">
      <header class="tt-heading">
        <div><span class="tt-eyebrow">BEE PROJECTS · DISPOSITIVO</span><h2>Control Horario</h2><p>Gestiona tu jornada y consulta tus registros.</p></div>
        <button type="button" class="tt-refresh" (click)="refresh()" [disabled]="loading || busy" aria-label="Actualizar">↻</button>
      </header>

      <div class="tt-feedback error" *ngIf="error" role="alert">{{ error }}</div>
      <div class="tt-feedback success" *ngIf="message" role="status">{{ message }}</div>

      <section class="tt-clock" *ngIf="view==='clock' && (canClockIn || canClockOut)">
        <div class="tt-state" *ngIf="loading">Consultando el estado de tu jornada…</div>
        <ng-container *ngIf="!loading">
          <div class="tt-status" [class.working]="session?.status==='working'" [class.paused]="session?.status==='on_break'">
            <span class="tt-status-dot"></span>{{ session ? (session.status==='on_break' ? 'Jornada en pausa' : 'Jornada iniciada') : 'Jornada no iniciada' }}
          </div>
          <p class="tt-started" *ngIf="session">Entrada registrada · {{ session.startedAt | date:'shortTime' }}</p>
          <div class="tt-action-wrap">
            <button *ngIf="!session" type="button" class="tt-action start" (click)="clock('in')" [disabled]="busy || !canClockIn">
              <span>▶</span><strong>{{ busy ? 'Registrando…' : 'Iniciar jornada' }}</strong>
            </button>
            <button *ngIf="session && session.status==='working'" type="button" class="tt-action finish" (click)="clock('out')" [disabled]="busy || !canClockOut">
              <span>■</span><strong>{{ busy ? 'Registrando…' : 'Finalizar jornada' }}</strong>
            </button>
            <div *ngIf="session?.status==='on_break'" class="tt-paused-note">Tu jornada está en pausa. Reanuda la actividad desde el sistema que gestiona tus pausas antes de finalizar.</div>
            <div *ngIf="!canClockIn && !session || session && !canClockOut && session.status==='working'" class="tt-permission-note">Este dispositivo no tiene concedido el permiso necesario para esta acción.</div>
          </div>
          <div class="tt-counter">
            <span>TIEMPO TRABAJADO</span>
            <strong>{{ workedTime }}</strong>
            <small>El tiempo se calcula a partir de los eventos confirmados por Bee Core.</small>
          </div>
        </ng-container>
      </section>

      <section class="tt-history" *ngIf="view==='history' && canRead">
        <div class="tt-history-head"><div><h3>Mis jornadas</h3><p>Registros asociados a este dispositivo y usuario.</p></div><span>{{ sessions.length }} registros</span></div>
        <div class="tt-state" *ngIf="historyLoading">Cargando jornadas…</div>
        <div class="tt-empty" *ngIf="!historyLoading && !sessions.length">Todavía no hay jornadas cerradas.</div>
        <article class="tt-session" *ngFor="let item of sessions">
          <div class="tt-session-main">
            <strong>{{ item.startedAt | date:'fullDate' }}</strong>
            <span>Entrada {{ item.startedAt | date:'shortTime' }} · Salida {{ item.endedAt ? (item.endedAt | date:'shortTime') : '—' }}</span>
            <b>{{ durationLabel(item) }}</b>
          </div>
          <button type="button" class="tt-details" (click)="openDetails(item)">Ver detalles <span>›</span></button>
        </article>
        <div class="tt-corrections">
          <h3>Solicitudes de modificación</h3>
          <p>Consulta el estado de las solicitudes que has enviado.</p>
          <div class="tt-correction" *ngFor="let item of corrections">
            <div><strong>{{ item.eventType==='clock_in' ? 'Entrada' : 'Salida' }} · {{ item.createdAt | date:'short' }}</strong><span>Hora solicitada: {{ item.requestedAt | date:'short' }}</span></div>
            <em [class.pending]="item.status==='pending'">{{ correctionStatus(item.status) }}</em>
          </div>
          <div class="tt-empty compact" *ngIf="!corrections.length">No tienes solicitudes de modificación.</div>
        </div>
      </section>

      <div class="tt-modal-backdrop" *ngIf="selectedSession">
        <section class="tt-modal" role="dialog" aria-modal="true" aria-labelledby="tt-detail-title">
          <button type="button" class="tt-close" (click)="selectedSession=null" aria-label="Cerrar">×</button>
          <span class="tt-eyebrow">DETALLE DE JORNADA</span><h3 id="tt-detail-title">{{ selectedSession.startedAt | date:'fullDate' }}</h3>
          <div class="tt-detail-total"><span>Tiempo trabajado</span><strong>{{ durationLabel(selectedSession) }}</strong></div>
          <div class="tt-event" *ngFor="let event of selectedSession.events">
            <span>{{ eventLabel(event.type) }}</span><strong>{{ event.occurredAt | date:'short' }}</strong>
          </div>
          <div class="tt-modal-actions">
            <button type="button" class="tt-secondary" (click)="startCorrection('clock_in')">Solicitar cambio de entrada</button>
            <button type="button" class="tt-secondary" (click)="startCorrection('clock_out')">Solicitar cambio de salida</button>
          </div>
        </section>
      </div>

      <div class="tt-modal-backdrop" *ngIf="correctionEvent">
        <section class="tt-modal" role="dialog" aria-modal="true" aria-labelledby="tt-correction-title">
          <button type="button" class="tt-close" (click)="correctionEvent=null" aria-label="Cerrar">×</button>
          <span class="tt-eyebrow">SOLICITUD DE CORRECCIÓN</span><h3 id="tt-correction-title">Modificar {{ correctionEvent==='clock_in' ? 'entrada' : 'salida' }}</h3>
          <p>La solicitud será revisada por una persona autorizada. El registro original no se modifica al enviarla.</p>
          <label>Fecha y hora solicitadas<input type="datetime-local" [(ngModel)]="requestedAt"></label>
          <label>Motivo<textarea rows="3" maxlength="1000" [(ngModel)]="correctionReason" placeholder="Explica por qué necesitas modificar este registro."></textarea></label>
          <div class="tt-modal-actions"><button type="button" class="tt-secondary" (click)="correctionEvent=null">Cancelar</button><button type="button" class="tt-primary" (click)="submitCorrection()" [disabled]="busy || !requestedAt || correctionReason.trim().length<5">Enviar solicitud</button></div>
        </section>
      </div>
    </section>
  `,
})
export class TimeTrackingComponent implements OnInit, OnChanges, OnDestroy {
  @Input() initialView: "clock" | "history" = "clock";
  @Input() capabilities: string[] = [];

  get canAccess(): boolean { return this.canRead || this.canClockIn || this.canClockOut; }
  view: "clock" | "history" = "clock";
  session: TimeSession | null = null;
  sessions: TimeSession[] = [];
  corrections: Correction[] = [];
  selectedSession: TimeSession | null = null;
  correctionEvent: "clock_in" | "clock_out" | null = null;
  requestedAt = "";
  correctionReason = "";
  loading = false;
  historyLoading = false;
  busy = false;
  error = "";
  message = "";
  workedTime = "00 h 00 min";
  private ticker?: ReturnType<typeof setInterval>;
  private pendingOperationId = "";

  constructor(private readonly api: TimeTrackingApiService, private readonly cdr: ChangeDetectorRef) {}

  get canClockIn(): boolean { return this.capabilities.includes("time-tracking-connected.clock-in"); }
  get canClockOut(): boolean { return this.client.capabilities.includes("time-tracking-connected.clock-out"); }
  get canRead(): boolean { return this.client.capabilities.includes("time-tracking-connected.records.read"); }

  ngOnInit(): void {
    if (!this.canAccess) return;
    this.applyInitialView();
    // Mantiene el contador sincronizado aunque el usuario no abandone la pantalla.
    this.ticker = setInterval(() => {
      this.updateWorkedTime();
      this.cdr.detectChanges();
    }, 1_000);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["initialView"] && !changes["initialView"].firstChange) {
      this.applyInitialView();
    }
  }

  private applyInitialView(): void {
    if (this.initialView === "history" && this.canRead) {
      this.view = "history";
      void this.loadHistory();
      return;
    }
    if (this.canClockIn || this.canClockOut) {
      this.view = "clock";
      void this.loadStatus();
      return;
    }
    if (this.canRead) {
      this.view = "history";
      void this.loadHistory();
    }
  }

  ngOnDestroy(): void { if (this.ticker) clearInterval(this.ticker); }

  private async request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
    return this.api.request<T>(path, method, body);
  }

  async loadStatus(): Promise<void> {
    // El estado de la jornada pertenece a la pantalla de fichaje. No debe exigir
    // el permiso adicional de lectura del historial.
    if (!this.canClockIn && !this.canClockOut) return;
    this.loading = true; this.error = "";
    try {
      const result = await this.request<{ session: TimeSession | null }>("/time-tracking-connected/device/status");
      this.session = result.session;
      this.updateWorkedTime();
    } catch (error) { this.error = this.messageOf(error); }
    finally { this.loading = false; this.cdr.detectChanges(); }
  }

  async clock(direction: "in" | "out"): Promise<void> {
    if (this.busy) return;
    if (!this.pendingOperationId) this.pendingOperationId = this.newOperationId();
    this.busy = true; this.error = ""; this.message = "";
    try {
      const route = direction === "in" ? "clock-in" : "clock-out";
      await this.request("/time-tracking-connected/device/" + route, "POST", { operationId: this.pendingOperationId });
      this.pendingOperationId = "";
      this.message = direction === "in" ? "Jornada iniciada correctamente." : "Jornada finalizada correctamente.";
      await this.loadStatus();
      if (direction === "out") await this.loadHistory();
    } catch (error) {
      const message = this.messageOf(error);
      await this.loadStatus();
      this.error = message;
    } finally { this.busy = false; this.cdr.detectChanges(); }
  }

  async loadHistory(): Promise<void> {
    if (!this.canRead) return;
    this.historyLoading = true; this.error = "";
    try {
      const [history, correctionResult] = await Promise.all([
        this.request<{ sessions: TimeSession[] }>("/time-tracking-connected/device/sessions?limit=50"),
        this.request<{ corrections: Correction[] }>("/time-tracking-connected/device/corrections")
      ]);
      this.sessions = history.sessions ?? [];
      this.corrections = correctionResult.corrections ?? [];
    } catch (error) { this.error = this.messageOf(error); }
    finally { this.historyLoading = false; this.cdr.detectChanges(); }
  }

  async refresh(): Promise<void> {
    if (this.view === "history") await this.loadHistory(); else await this.loadStatus();
  }

  async openDetails(item: TimeSession): Promise<void> {
    this.error = "";
    try {
      const result = await this.request<{ session: TimeSession }>("/time-tracking-connected/device/sessions/" + encodeURIComponent(item.id));
      this.selectedSession = result.session;
    } catch (error) { this.error = this.messageOf(error); }
  }

  startCorrection(eventType: "clock_in" | "clock_out"): void {
    if (!this.selectedSession) return;
    this.correctionEvent = eventType;
    const event = this.selectedSession.events.find(item => item.type === eventType);
    const date = event ? new Date(event.occurredAt) : new Date();
    this.requestedAt = this.toLocalInput(date);
    this.correctionReason = "";
  }

  async submitCorrection(): Promise<void> {
    if (!this.selectedSession || !this.correctionEvent || this.correctionReason.trim().length < 5 || !this.requestedAt) return;
    this.busy = true; this.error = "";
    try {
      await this.request("/time-tracking-connected/device/corrections", "POST", {
        sessionId: this.selectedSession.id,
        eventType: this.correctionEvent,
        requestedAt: new Date(this.requestedAt).toISOString(),
        reason: this.correctionReason.trim()
      });
      this.correctionEvent = null;
      this.selectedSession = null;
      this.message = "Solicitud enviada. Podrás consultar su estado en Jornadas.";
      this.view = "history";
      await this.loadHistory();
    } catch (error) { this.error = this.messageOf(error); }
    finally { this.busy = false; this.cdr.detectChanges(); }
  }

  durationLabel(session: TimeSession): string { return this.formatDuration(this.durationMs(session)); }

  private updateWorkedTime(): void {
    this.workedTime = this.session ? this.formatDuration(this.durationMs(this.session)) : "00 h 00 min";
  }

  private durationMs(session: TimeSession): number {
    const start = new Date(session.startedAt).getTime();
    const end = session.endedAt ? new Date(session.endedAt).getTime() : Date.now();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return 0;
    let paused = 0, pauseStart: number | null = null;
    for (const event of [...session.events].sort((a,b) => new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime())) {
      const at = new Date(event.occurredAt).getTime();
      if (event.type === "break_start") pauseStart = at;
      if (event.type === "break_end" && pauseStart !== null) { paused += Math.max(0, at - pauseStart); pauseStart = null; }
    }
    if (pauseStart !== null) paused += Math.max(0, end - pauseStart);
    return Math.max(0, end - start - paused);
  }

  private formatDuration(milliseconds: number): string {
    const minutes = Math.floor(milliseconds / 60_000);
    return String(Math.floor(minutes / 60)).padStart(2, "0") + " h " + String(minutes % 60).padStart(2, "0") + " min";
  }

  private newOperationId(): string {
    return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "device-" + Date.now() + "-" + Math.random().toString(36).slice(2);
  }

  private toLocalInput(date: Date): string {
    const offset = date.getTimezoneOffset() * 60_000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 16);
  }

  eventLabel(type: ClockEvent["type"]): string {
    return ({ clock_in: "Entrada", clock_out: "Salida", break_start: "Inicio de pausa", break_end: "Fin de pausa" } as Record<string,string>)[type] ?? type;
  }

  correctionStatus(status: Correction["status"]): string {
    return ({ pending: "Pendiente", approved: "Aprobada", rejected: "Rechazada" } as Record<string,string>)[status] ?? status;
  }

  private messageOf(error: unknown): string {
    return error instanceof Error ? error.message : "No se pudo completar la operación con Bee Core.";
  }
}
