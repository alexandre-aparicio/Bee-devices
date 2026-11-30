import { CommonModule } from "@angular/common";
import { ChangeDetectorRef, Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges } from "@angular/core";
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
    :host{display:block;color:#202642}
    .tt-shell{margin:0 auto 30px;padding:clamp(20px,3vw,34px);background:linear-gradient(145deg,#fff 0%,#fbfbff 65%,#f2fbf9 100%);border:1px solid #e8eaf3;border-radius:25px;box-shadow:0 16px 42px #25294b0b;overflow:hidden}
    .tt-heading{display:flex;justify-content:space-between;align-items:center;gap:18px;padding:3px 2px 24px;border-bottom:1px solid #eceef5}
    .tt-heading>div{position:relative;padding-left:17px}.tt-heading>div:before{content:"";position:absolute;left:0;top:3px;bottom:5px;width:4px;border-radius:8px;background:linear-gradient(#625bf6,#35c9a9)}
    .tt-eyebrow{font-size:9px;letter-spacing:1.8px;font-weight:900;color:#7772e8}
    .tt-heading h2{font-size:clamp(23px,3vw,30px);margin:7px 0 5px;letter-spacing:-1px;color:#242944}
    .tt-heading p,.tt-history-head p,.tt-corrections>p{font-size:12px;color:#858ba1;margin:0;line-height:1.55}
    .tt-refresh{border:1px solid #e5e6f4;border-radius:13px;background:#fff;color:#625bf6;width:43px;height:43px;font-size:23px;cursor:pointer;box-shadow:0 5px 14px #25294b0a;transition:transform .2s,background .2s}
    .tt-refresh:hover:not(:disabled){transform:rotate(35deg);background:#f4f3ff}.tt-refresh:disabled{opacity:.5}
    .tt-nav{display:flex;gap:10px;margin:22px 0 19px;padding:7px;background:#f2f3f9;border:1px solid #ebedf4;border-radius:15px}
    .tt-nav button{flex:1;display:flex;align-items:center;justify-content:center;gap:10px;min-height:51px;border:1px solid transparent;border-radius:11px;background:transparent;padding:10px 15px;color:#7f859d;font-size:12px;font-weight:850;cursor:pointer;transition:all .18s}
    .tt-nav button:hover{background:#fff;color:#514bd4}.tt-nav button.active{background:#fff;border-color:#e7e7f5;color:#514bd4;box-shadow:0 4px 12px #292d500d}
    .tt-nav button .tab-icon{width:28px;height:28px;display:grid;place-items:center;border-radius:9px;background:#eeedff;color:#625bf6;font-size:17px}
    .tt-nav button.active .tab-icon{background:linear-gradient(140deg,#625bf6,#817aff);color:#fff}
    .tt-feedback{padding:12px 15px;border-radius:11px;margin:10px 0;font-size:12px;line-height:1.5}.tt-feedback.error{background:#fff0f1;color:#a93e50;border:1px solid #f9dadd}.tt-feedback.success{background:#eafaf5;color:#218b76;border:1px solid #d5f3e8}
    .tt-clock{max-width:680px;margin:0 auto;text-align:center;padding:25px 10px 8px}
    .tt-status{display:inline-flex;align-items:center;gap:9px;border-radius:30px;padding:9px 15px;background:#f1f2f7;color:#737991;font-size:11px;font-weight:850;border:1px solid #e8eaf1}
    .tt-status.working{background:#eafaf5;color:#18876f;border-color:#d4f3e8}.tt-status.paused{background:#fff6e6;color:#aa7824;border-color:#f6e8c9}
    .tt-status-dot{width:8px;height:8px;border-radius:50%;background:currentColor;box-shadow:0 0 0 4px currentColor/10}
    .tt-started{font-size:12px;color:#858ba1;margin:13px 0 0}
    .tt-action-wrap{min-height:225px;display:grid;place-items:center;position:relative}
    .tt-action{width:164px;height:164px;border:8px solid #ffffff;border-radius:50%;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:10px;color:#fff;box-shadow:0 15px 34px #20244724,0 0 0 1px #e9ebf2;cursor:pointer;transition:transform .2s,box-shadow .2s}
    .tt-action:hover:not(:disabled){transform:translateY(-4px) scale(1.025);box-shadow:0 21px 38px #2024472b,0 0 0 1px #e9ebf2}
    .tt-action span{font-size:28px}.tt-action strong{font-size:13px;letter-spacing:.1px}
    .tt-action.start{background:linear-gradient(145deg,#32cba6,#159b7b)}.tt-action.finish{background:linear-gradient(145deg,#f27b88,#d94358)}
    .tt-action:disabled{opacity:.55;cursor:not-allowed}
    .tt-counter{max-width:480px;margin:0 auto;border:1px solid #eceef5;border-radius:16px;background:#fff;padding:19px 15px;display:flex;flex-direction:column;gap:7px}
    .tt-counter>span{font-size:9px;letter-spacing:1.7px;font-weight:900;color:#9297aa}.tt-counter strong{font-size:clamp(32px,5vw,42px);letter-spacing:-1.7px;font-variant-numeric:tabular-nums;color:#282d49}.tt-counter small{font-size:10px;color:#969bae}
    .tt-paused-note,.tt-permission-note{max-width:420px;padding:14px 16px;border-radius:12px;background:#fff6e6;color:#92691e;font-size:12px;line-height:1.6;border:1px solid #f6e8c9}.tt-permission-note{background:#f5f4ff;color:#625bb6;border-color:#e7e5ff}
    .tt-history{padding:7px 2px 4px}
    .tt-history-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:18px}.tt-history-head h3,.tt-corrections h3{margin:0 0 5px;font-size:18px;letter-spacing:-.4px;color:#292e4a}
    .tt-history-head>span{font-size:10px;color:#625bf6;background:#f1f0ff;padding:8px 12px;border-radius:20px;font-weight:850;white-space:nowrap}
    .tt-session{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:17px 14px;border:1px solid #eceef5;border-radius:13px;background:#fff;margin-top:9px;transition:border .15s,transform .15s}
    .tt-session:hover{border-color:#d9d7ff;transform:translateY(-1px)}
    .tt-session-main{display:grid;gap:6px}.tt-session-main strong{font-size:12px;color:#303550}.tt-session-main span{font-size:11px;color:#858ba1}.tt-session-main b{font-size:11px;color:#514bd4}
    .tt-details{border:0;background:#f2f1ff;color:#5a54dc;border-radius:9px;padding:10px 13px;font-size:10px;font-weight:850;white-space:nowrap;cursor:pointer}.tt-details:hover{background:#e8e6ff}.tt-details span{font-size:17px;margin-left:4px}
    .tt-empty,.tt-state{padding:25px;text-align:center;color:#8b90a5;font-size:12px;background:#f8f8fc;border:1px dashed #e5e7f0;border-radius:13px}.tt-empty.compact{padding:14px}
    .tt-corrections{margin-top:27px;border-top:1px solid #eceef5;padding-top:22px}.tt-correction{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:14px 12px;border:1px solid #eceef5;border-radius:12px;background:#fff;margin-top:9px}.tt-correction>div{display:grid;gap:5px}.tt-correction strong{font-size:11px}.tt-correction span{font-size:10px;color:#858ba1}.tt-correction em{font-size:9px;font-style:normal;font-weight:850;color:#218b76}.tt-correction em.pending{color:#aa7824}
    .tt-modal-backdrop{position:fixed;inset:0;z-index:1000;background:#171a32b5;display:grid;place-items:center;padding:18px;backdrop-filter:blur(5px)}
    .tt-modal{position:relative;width:min(480px,100%);max-height:90vh;overflow:auto;background:#fff;border:1px solid #e9eaf3;border-radius:20px;padding:27px;box-shadow:0 24px 70px #10132f55}.tt-modal h3{margin:8px 0 16px;font-size:21px;letter-spacing:-.5px}.tt-modal>p{font-size:12px;color:#858ba1;line-height:1.65}
    .tt-close{position:absolute;right:17px;top:14px;border:0;background:#f5f5fa;color:#858ba1;width:32px;height:32px;border-radius:9px;font-size:22px;cursor:pointer}.tt-detail-total{display:flex;justify-content:space-between;padding:15px;background:#f5f4ff;border-radius:12px;margin-bottom:12px;font-size:12px}.tt-detail-total strong{color:#514bd4}
    .tt-event{display:flex;justify-content:space-between;padding:12px 2px;border-bottom:1px solid #eff0f5;font-size:11px}.tt-event span{color:#858ba1}
    .tt-modal label{display:grid;gap:8px;margin:16px 0;font-size:11px;font-weight:850;color:#535a75}.tt-modal input,.tt-modal textarea{width:100%;box-sizing:border-box;border:1px solid #e4e6f0;border-radius:10px;padding:12px;font:inherit;color:#292d48;background:#fbfbfe}.tt-modal input:focus,.tt-modal textarea:focus{outline:0;border-color:#7770fa;box-shadow:0 0 0 3px #625bf618}
    .tt-modal-actions{display:flex;flex-wrap:wrap;gap:9px;margin-top:19px}.tt-primary,.tt-secondary{border:0;border-radius:10px;padding:12px 15px;font-size:11px;font-weight:850;cursor:pointer}.tt-primary{background:linear-gradient(120deg,#625bf6,#514bd4);color:#fff}.tt-secondary{background:#f0efff;color:#5b55e8}.tt-primary:disabled{opacity:.5}
    @media(max-width:600px){.tt-shell{padding:19px 15px;border-radius:19px}.tt-nav{gap:6px;padding:5px}.tt-nav button{gap:7px;padding:8px 6px;font-size:10px;min-height:48px}.tt-nav button .tab-icon{width:24px;height:24px}.tt-clock{padding:20px 2px 6px}.tt-action-wrap{min-height:205px}.tt-action{width:148px;height:148px}.tt-session{align-items:flex-start;padding:13px 10px}.tt-details{margin-top:4px}.tt-history-head{align-items:flex-start}.tt-correction{align-items:flex-start}}
    @media(prefers-reduced-motion:reduce){.tt-shell *{transition:none!important}}

    /* Bee Horizon: unified indigo time-tracking visual language */
    :host{color:#111827}
    .tt-shell{padding:18px 15px 22px;background:#fff;border:1px solid #eeedf7;border-radius:24px;box-shadow:0 7px 26px #28244b08}
    .tt-heading{padding-bottom:18px;border-color:#f0eff6}
    .tt-heading>div:before{background:linear-gradient(#7774fa,#5b56df)}
    .tt-eyebrow{color:#7773e8}
    .tt-heading h2{color:#17172e;letter-spacing:-.7px}
    .tt-nav{gap:6px;margin:17px 0;padding:5px;border:0;border-radius:15px;background:#f3f3f8}
    .tt-nav button{min-height:45px;border-radius:11px;color:#9695aa;font-size:11px}
    .tt-nav button.active{border-color:#eeedfa;color:#514bd4;box-shadow:0 4px 12px #292d500d}
    .tt-nav button .tab-icon{background:#efeeff;color:#625bf6}
    .tt-nav button.active .tab-icon{background:linear-gradient(140deg,#7774fa,#514bd4)}
    .tt-clock{padding:18px 5px 6px}
    .tt-status{border:1px solid #e9e8f4;background:#f6f6fa;color:#777b91}
    .tt-status.working{background:#eaf8f1;color:#21966f;border-color:#d8f0e5}
    .tt-status.paused{background:#fff5e8;color:#c47a21;border-color:#f5e5ce}
    .tt-action{width:156px;height:156px;border:7px solid #fff;box-shadow:0 13px 30px #5b56df25,0 0 0 1px #e9e8f4}
    .tt-action.start{background:linear-gradient(145deg,#7774fa,#514bd4)}
    .tt-action.finish{background:linear-gradient(145deg,#f27b88,#d94358)}
    .tt-counter{border:1px solid #eeedf7;border-radius:18px;background:linear-gradient(145deg,#fff,#faf9ff);padding:19px}
    .tt-counter>span{color:#9998ad}
    .tt-counter strong{color:#292744}
    .tt-history-head h3,.tt-corrections h3{color:#242342}
    .tt-history-head>span{background:#f0efff;color:#5b56df}
    .tt-session{border-color:#eeedf6;border-radius:15px;padding:15px}
    .tt-session-main strong{color:#292744}
    .tt-session-main b{color:#514bd4}
    .tt-details{background:#efeeff;color:#5b56df;border-radius:11px}
    .tt-empty,.tt-state{background:#fafaff;border-color:#e8e6f5}
    .tt-correction{border-color:#eeedf6;border-radius:14px}
    .tt-modal{border-color:#eeedf7;border-radius:24px}
    .tt-detail-total{background:#f0efff}
    .tt-detail-total strong{color:#514bd4}
    .tt-primary{background:linear-gradient(110deg,#7774fa,#514bd4);border-radius:13px;box-shadow:0 7px 17px #5b56df28}
    .tt-secondary{background:#efeeff;color:#5b56df;border-radius:13px}
    .tt-modal input:focus,.tt-modal textarea:focus{border-color:#7774fa;box-shadow:0 0 0 4px #625bf61a}
    @media(max-width:600px){.tt-shell{padding:16px 12px 19px;border-radius:21px}.tt-action{width:148px;height:148px}}

  `]

})
export class TimeTrackingComponent implements OnInit, OnChanges, OnDestroy {
  @Input() initialView: "clock" | "history" = "clock";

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
