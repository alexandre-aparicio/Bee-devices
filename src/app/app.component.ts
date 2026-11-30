import { CommonModule } from "@angular/common";
import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit } from "@angular/core";
import { BarcodeFormat, BarcodeScanner } from "@capacitor-mlkit/barcode-scanning";
import { App } from "@capacitor/app";
import type { PluginListenerHandle } from "@capacitor/core";
import { ConnectedDevicesClient } from "./connected-devices.client";
import { DeviceTemplateComponent } from "./templates/device-template.component";
import { resolveDeviceTemplate } from "./templates/template.registry";
import type { DeviceTemplateContext } from "./templates/template.types";

@Component({
  selector: "bee-root",
  standalone: true,
  imports: [CommonModule, DeviceTemplateComponent],
  templateUrl: "./app.component.html",
})
export class AppComponent implements OnInit, OnDestroy {
  apiUrl = "";
  deviceName = "";
  activeSection: "home" | "time-tracking" = "home";
  timeTrackingView: "clock" | "history" = "clock";
  menuOpen = false;
  pairingOpen = false;
  busy = false;
  error = "";
  message = "";
  showSettings = false;
  apiUrlEditable = false;
  showPairingHelp = false;
  private appStateListener?: PluginListenerHandle;
  private destroyed = false;
  private approvalPolling = false;
  checkingApproval = false;


  constructor(
    readonly client: ConnectedDevicesClient,
    private readonly zone: NgZone,
    private readonly changeDetector: ChangeDetectorRef
  ) {
    this.apiUrl = client.getBaseUrl();
  }

  private updateView(update: () => void): void {
    if (this.destroyed) return;
    this.zone.run(() => {
      update();
      this.changeDetector.detectChanges();
    });
  }

  get activeTemplate() { return resolveDeviceTemplate(this.client.templateId); }

  get templateContext(): DeviceTemplateContext {
    return {
      status: this.client.status,
      device: this.client.device ? { name: this.client.device.name } : null,
      pendingDeviceId: this.client.pendingDeviceId,
      ownerSummary: this.client.ownerSummary,
      capabilities: this.client.capabilities,
      permissions: this.client.permissions.map(permission => ({ key: permission.key, label: permission.label }))
    };
  }

  openPairing(): void { this.error = ""; this.message = ""; this.apiUrlEditable = false; this.showPairingHelp = false; this.pairingOpen = true; }
  closePairing(): void { if (!this.busy) this.pairingOpen = false; }
  enableApiUrlEdit(): void { this.apiUrlEditable = true; }
  validateApiUrl(): void {
    try { this.client.setBaseUrl(this.apiUrl); this.apiUrl = this.client.getBaseUrl(); }
    catch (error) { this.error = error instanceof Error ? error.message : "La dirección API no es válida."; this.apiUrl = this.client.getBaseUrl(); }
  }

  get canShowTimeTracking(): boolean {
    return this.client.capabilities.some(permission => [
      "time-tracking-connected.clock-in",
      "time-tracking-connected.clock-out",
      "time-tracking-connected.records.read"
    ].includes(permission));
  }

  get canClockIn(): boolean { return this.client.capabilities.includes("time-tracking-connected.clock-in"); }
  get canClockOut(): boolean { return this.client.capabilities.includes("time-tracking-connected.clock-out"); }
  get canRead(): boolean { return this.client.capabilities.includes("time-tracking-connected.records.read"); }

  openTimeTracking(view: "clock" | "history"): void {
    if (view === "clock" && !this.canClockIn && !this.canClockOut) return;
    if (view === "history" && !this.canRead) return;
    this.timeTrackingView = view;
    this.activeSection = "time-tracking";
    this.menuOpen = false;
  }

  get statusLabel(): string {
    if (this.client.status === "active") return "EMPAREJADO";
    if (this.client.status === "pending") return "Pendiente";
    return "Sin vincular";
  }

  get pendingUserLabel(): string {
    return this.client.ownerSummary?.name || "Desconocido";
  }

  get pendingUserEmail(): string {
    return this.client.ownerSummary?.email || "Desconocido";
  }

  get pendingRequestedAt(): string {
    if (!this.client.pendingSince) return "";
    const date = new Date(this.client.pendingSince);
    if (Number.isNaN(date.getTime())) return "";
    const today = new Date();
    const sameDay = date.toDateString() === today.toDateString();
    return (sameDay ? "Hoy, " : date.toLocaleDateString("es-ES") + ", ") + date.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  }

  showSupportInformation(): void {
    this.error = "Para recibir asistencia, contacta con el administrador de tu organización.";
  }

  async checkPendingApproval(): Promise<void> {
    if (this.checkingApproval || this.client.status !== "pending") return;
    this.checkingApproval = true;
    this.error = "";
    try {
      const status = await this.client.checkApprovalStatus();
      if (status === "pending") this.message = "La solicitud continúa pendiente de autorización en Bee Core.";
      else this.message = "Dispositivo autorizado. Cargando configuración…";
    } catch (error) {
      this.error = error instanceof Error ? error.message : "No se pudo comprobar el estado de autorización.";
    } finally {
      this.checkingApproval = false;
      this.updateView(() => undefined);
    }
  }

  get serverLabel(): string {
    try { return new URL(this.client.getBaseUrl()).host; }
    catch { return "Servidor no válido"; }
  }

  ngOnInit(): void {
    void this.restoreDeviceSession();
    void App.addListener("appStateChange", ({ isActive }) => {
      this.debugScan("APP STATE CHANGE", {
        isActive,
        busy: this.busy,
        status: this.client.status
      });
      if (isActive) void this.restoreDeviceSession();
    }).then(listener => {
      if (this.destroyed) void listener.remove();
      else this.appStateListener = listener;
    }).catch(() => undefined);
  }

  private async restoreDeviceSession(): Promise<void> {
    try {
      const status = await this.client.restoreSession();
      this.updateView(() => this.debugScan("SESSION RESTORED", { status }));
      if (status === "pending" && !this.busy) void this.resumeApprovalPolling();
      if (status === "active") {
        await this.client.heartbeat();
        this.updateView(() => {
          this.message = "Dispositivo emparejado. Estado y permisos recuperados desde Bee Core.";
        });
      }
    } catch (error) {
      this.updateView(() => {
        this.debugScan("SESSION RESTORE ERROR", this.safeError(error));
        this.error = error instanceof Error ? error.message : "No se pudo recuperar la sesión del dispositivo.";
      });
    }
  }

  private async resumeApprovalPolling(): Promise<void> {
    if (this.approvalPolling || this.client.status !== "pending") return;
    this.approvalPolling = true;
    try {
      await this.client.waitForApproval(status => {
        this.updateView(() => {
          this.debugScan("RESTORED APPROVAL STATUS", status);
          this.message = status === "active"
            ? "Dispositivo emparejado. Permisos autorizados recibidos."
            : "Solicitud pendiente de autorización en Bee Core.";
        });
      });
      this.updateView(() => undefined);
    } catch (error) {
      this.updateView(() => {
        this.error = error instanceof Error ? error.message : "No se pudo confirmar la autorización del dispositivo.";
      });
    } finally {
      this.approvalPolling = false;
      this.updateView(() => undefined);
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    void this.appStateListener?.remove();
  }

  saveServer(): void {
    try {
      this.client.setBaseUrl(this.apiUrl);
      this.apiUrl = this.client.getBaseUrl();
      this.error = "";
      this.message = "Servidor actualizado.";
    } catch (error) {
      this.error = error instanceof Error ? error.message : "La dirección del servidor no es válida.";
    }
  }

  private safeError(error: unknown): Record<string, unknown> {
    if (error instanceof Error) {
      return {
        name: error.name,
        message: error.message,
        status: (error as Error & { status?: number }).status
      };
    }
    return { value: String(error) };
  }

  private debugScan(stage: string, detail?: unknown): void {
    console.info("[BEE-PAIR]", new Date().toISOString(), stage, detail ?? "");
  }

  async scanAndPair(): Promise<void> {
    if (!this.deviceName.trim()) { this.error = "Introduce un nombre para continuar."; return; }
    this.deviceName = this.deviceName.trim();
    this.busy = true;
    this.error = "";
    this.message = "";
    this.debugScan("01 scanAndPair ENTER", {
      baseUrl: this.apiUrl,
      deviceName: this.deviceName,
      status: this.client.status
    });

    try {
      this.client.setBaseUrl(this.apiUrl);
      this.debugScan("02 baseUrl configured", this.client.getBaseUrl());

      this.message = "Comprobando e iniciando el lector QR…";
      this.debugScan("03 isSupported START");
      const support = await BarcodeScanner.isSupported();
      this.debugScan("04 isSupported RESULT", support);
      if (!support.supported) throw new Error("Este dispositivo no dispone de un escáner compatible.");

      this.debugScan("05 moduleAvailable START");
      const module = await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable();
      this.debugScan("06 moduleAvailable RESULT", module);
      if (!module.available) {
        this.message = "El lector QR de Google no está instalado. Estamos solicitando su instalación…";
        this.debugScan("07 installModule START");
        await BarcodeScanner.installGoogleBarcodeScannerModule();
        this.debugScan("08 installModule RESOLVED");
        this.message = "Instalación del lector solicitada. Espera a que Google Play Services termine y vuelve a pulsar «Escanear código QR».";
        return;
      }

      this.message = "Abriendo la cámara…";
      this.debugScan("09 scan START");
      const scan = await BarcodeScanner.scan({ formats: [BarcodeFormat.QrCode] });
      this.debugScan("10 scan RESULT", {
        barcodeCount: scan.barcodes?.length ?? 0,
        hasRawValue: !!scan.barcodes?.[0]?.rawValue,
        rawValueLength: scan.barcodes?.[0]?.rawValue?.length ?? 0
      });

      const qr = scan.barcodes[0]?.rawValue;
      if (!qr) throw new Error("No se ha leído ningún código QR.");

      this.debugScan("11 pair START", { qrLength: qr.length, deviceName: this.deviceName });
      await this.client.pair(qr, this.deviceName);
      this.debugScan("12 pair RESOLVED", { status: this.client.status });

      this.pairingOpen = false;
      this.message = "Solicitud enviada. Confirma la autorización desde Bee Core.";
      this.debugScan("13 approval polling DETACHED", { status: this.client.status });
      void this.resumeApprovalPolling();
    } catch (error) {
      this.updateView(() => {
        this.debugScan("ERROR scanAndPair", this.safeError(error));
        this.error = error instanceof Error ? error.message : "No se pudo completar el emparejamiento.";
      });
    } finally {
      this.updateView(() => {
        this.debugScan("16 FINALLY", { busyBeforeReset: this.busy, status: this.client.status });
        this.busy = false;
      });
    }
  }

  async refresh(): Promise<void> {
    this.busy = true;
    this.error = "";
    try {
      await this.client.refreshDevice();
      await this.client.heartbeat();
      this.message = "Estado y permisos actualizados desde Bee Core.";
    } catch (error) {
      this.updateView(() => {
        this.error = error instanceof Error ? error.message : "No se pudo actualizar el dispositivo.";
      });
    } finally {
      this.updateView(() => { this.busy = false; });
    }
  }


  capabilityLabel(id: string): string { return this.client.permissionLabel(id); }
}
