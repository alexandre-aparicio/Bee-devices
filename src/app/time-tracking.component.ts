import { CommonModule } from "@angular/common";
import { ChangeDetectorRef, Component, OnDestroy, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ConnectedDevicesClient } from "./connected-devices.client";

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

      <nav class="tt-nav" aria-label="Control Horario">
        <button *ngIf="canClockIn || canClockOut" type="button" [class.active]="view==='clock'" (click)="view='clock'; loadStatus()">◷ <span>Entrada / Salida</span></button>
        <button *ngIf="canRead" type="button" [class.active]="view==='history'" (click)="view='history'; loadHistory()">▤ <span>Jornadas</span></button>
      </nav>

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
  styles: [`
    :host{display:block}.tt-shell{margin:22px 0;background:#fff;border:1px solid #e8eaf2;border-radius:20px;padding:26px;box-shadow:0 7px 25px #20244708;color:#292d48}.tt-heading{display:flex;justify-content:space-between;align-items:flex-start}.tt-eyebrow{font-size:9px;letter-spacing:1.6px;font-weight:850;color:#7772e8}.tt-heading h2{font-size:24px;margin:7px 0 4px;letter-spacing:-.7px}.tt-heading p,.tt-history-head p,.tt-corrections>p{font-size:11px;color:#858ba1;margin:0}.tt-refresh{border:0;border-radius:10px;background:#f0efff;color:#625bf6;width:38px;height:38px;font-size:23px;cursor:pointer}.tt-refresh:disabled{opacity:.5}.tt-nav{display:flex;gap:8px;margin:23px 0 18px;border-bottom:1px solid #eceef5}.tt-nav button{border:0;border-bottom:2px solid transparent;background:none;padding:12px 13px;color:#81869c;font-size:11px;font-weight:800;cursor:pointer}.tt-nav button.active{border-color:#625bf6;color:#514bd4}.tt-nav button span{margin-left:5px}.tt-feedback{padding:11px 13px;border-radius:9px;margin:10px 0;font-size:11px}.tt-feedback.error{background:#fff0f1;color:#a93e50}.tt-feedback.success{background:#eafaf5;color:#218b76}.tt-clock{max-width:570px;margin:0 auto;text-align:center;padding:22px 10px 12px}.tt-status{display:inline-flex;align-items:center;gap:8px;border-radius:20px;padding:8px 13px;background:#f1f2f7;color:#737991;font-size:10px;font-weight:850}.tt-status.working{background:#eafaf5;color:#18876f}.tt-status.paused{background:#fff6e6;color:#aa7824}.tt-status-dot{width:7px;height:7px;border-radius:50%;background:currentColor}.tt-started{font-size:11px;color:#858ba1;margin:12px 0 0}.tt-action-wrap{min-height:190px;display:grid;place-items:center}.tt-action{width:145px;height:145px;border:0;border-radius:50%;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:9px;color:#fff;box-shadow:0 13px 28px #20244722;cursor:pointer}.tt-action span{font-size:26px}.tt-action strong{font-size:12px}.tt-action.start{background:linear-gradient(145deg,#2ac39b,#159c7a)}.tt-action.finish{background:linear-gradient(145deg,#f0717e,#d94358)}.tt-action:disabled{opacity:.55;cursor:not-allowed}.tt-counter{border-top:1px solid #eceef5;padding:20px 10px 4px;display:flex;flex-direction:column;gap:7px}.tt-counter>span{font-size:9px;letter-spacing:1.5px;font-weight:850;color:#9297aa}.tt-counter strong{font-size:38px;letter-spacing:-1.6px;font-variant-numeric:tabular-nums;color:#282d49}.tt-counter small{font-size:10px;color:#969bae}.tt-paused-note,.tt-permission-note{max-width:390px;padding:13px;border-radius:10px;background:#fff6e6;color:#92691e;font-size:11px;line-height:1.6}.tt-permission-note{background:#f5f4ff;color:#625bb6}.tt-history{padding:6px 0}.tt-history-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:17px}.tt-history-head h3,.tt-corrections h3{margin:0 0 5px;font-size:16px}.tt-history-head>span{font-size:10px;color:#7772e8;background:#f1f0ff;padding:7px 10px;border-radius:20px}.tt-session{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 3px;border-top:1px solid #eff0f5}.tt-session-main{display:grid;gap:5px}.tt-session-main strong{font-size:12px}.tt-session-main span{font-size:10px;color:#858ba1}.tt-session-main b{font-size:11px;color:#514bd4}.tt-details{border:0;background:#f2f1ff;color:#5a54dc;border-radius:8px;padding:9px 11px;font-size:10px;font-weight:800;white-space:nowrap;cursor:pointer}.tt-details span{font-size:17px;margin-left:4px}.tt-empty,.tt-state{padding:22px;text-align:center;color:#8b90a5;font-size:11px;background:#f8f8fc;border-radius:10px}.tt-empty.compact{padding:12px}.tt-corrections{margin-top:24px;border-top:1px solid #eceef5;padding-top:20px}.tt-correction{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:12px 2px;border-top:1px solid #f0f1f5}.tt-correction>div{display:grid;gap:4px}.tt-correction strong{font-size:11px}.tt-correction span{font-size:10px;color:#858ba1}.tt-correction em{font-size:9px;font-style:normal;font-weight:800;color:#218b76}.tt-correction em.pending{color:#aa7824}.tt-modal-backdrop{position:fixed;inset:0;z-index:1000;background:#171a32a8;display:grid;place-items:center;padding:18px}.tt-modal{position:relative;width:min(460px,100%);max-height:90vh;overflow:auto;background:#fff;border-radius:17px;padding:25px;box-shadow:0 20px 60px #10132f55}.tt-modal h3{margin:8px 0 15px;font-size:19px}.tt-modal>p{font-size:11px;color:#858ba1;line-height:1.6}.tt-close{position:absolute;right:15px;top:13px;border:0;background:none;color:#858ba1;font-size:25px;cursor:pointer}.tt-detail-total{display:flex;justify-content:space-between;padding:13px;background:#f5f4ff;border-radius:10px;margin-bottom:12px;font-size:11px}.tt-detail-total strong{color:#514bd4}.tt-event{display:flex;justify-content:space-between;padding:11px 2px;border-bottom:1px solid #eff0f5;font-size:10px}.tt-event span{color:#858ba1}.tt-modal label{display:grid;gap:7px;margin:15px 0;font-size:10px;font-weight:800;color:#535a75}.tt-modal input,.tt-modal textarea{width:100%;box-sizing:border-box;border:1px solid #e4e6f0;border-radius:9px;padding:11px;font:inherit;color:#292d48;background:#fbfbfe}.tt-modal-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}.tt-primary,.tt-secondary{border:0;border-radius:9px;padding:11px 13px;font-size:10px;font-weight:800;cursor:pointer}.tt-primary{background:#5b55e8;color:#fff}.tt-secondary{background:#f0efff;color:#5b55e8}.tt-primary:disabled{opacity:.5}@media(max-width:600px){.tt-shell{padding:19px 16px}.tt-nav{flex-direction:column;gap:0}.tt-nav button{text-align:left}.tt-session{align-items:flex-start}.tt-details{margin-top:4px}.tt-history-head{align-items:flex-start;gap:8px}.tt-correction{align-items:flex-start}}
  `]
})
export class TimeTrackingComponent implements OnInit, OnDestroy {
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

  constructor(private readonly client: ConnectedDevicesClient, private readonly cdr: ChangeDetectorRef) {}

  get canClockIn(): boolean { return this.client.capabilities.includes("time-tracking-connected.clock-in"); }
  get canClockOut(): boolean { return this.client.capabilities.includes("time-tracking-connected.clock-out"); }
  get canRead(): boolean { return this.client.capabilities.includes("time-tracking-connected.records.read"); }

  ngOnInit(): void {
    if (!this.canAccess) return;
    // Si el dispositivo solo tiene permiso de consulta, abre directamente Jornadas.
    if (!this.canClockIn && !this.canClockOut && this.canRead) this.view = "history";
    if (this.canClockIn || this.canClockOut) void this.loadStatus();
    if (this.canRead && this.view === "history") void this.loadHistory();
    this.ticker = setInterval(() => { this.updateWorkedTime(); this.cdr.markForCheck(); }, 30_000);
  }

  ngOnDestroy(): void { if (this.ticker) clearInterval(this.ticker); }

  private async request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
    return this.client.requestPlugin<T>(path, { method, body });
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
