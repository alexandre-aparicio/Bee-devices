import { Injectable } from "@angular/core";
import { KeychainAccess, SecureStorage } from "@aparajita/capacitor-secure-storage";
import { Preferences } from "@capacitor/preferences";
import { DEFAULT_DEVICE_TEMPLATE_ID } from "./templates/template.types";

export type ConnectorPermission = { pluginId: string; key: string; module: string; resource: string; action: string; label: string };

export type DeviceProfile = {
  id: string;
  name: string;
  deviceType: string;
  platform: string;
  status: string;
  grantedCapabilities: string[];
  lastSeenAt?: string | null;
  templateId?: string;
  appearance?: { templateId?: string | null } | null;
};

type PairResult = {
  deviceId: string;
  pairingSecret?: string;
  deviceCredential?: string;
  status: "pending";
  approvalExpiresAt: string;
  availablePermissions?: ConnectorPermission[];
  requestedPermissions?: string[];
};

type PairStatus = {
  status: "pending" | "active" | "suspended" | "revoked" | "unlinked" | "expired";
  deviceId: string;
  grantedCapabilities: string[];
  grantedPermissions?: string[];
  availablePermissions?: ConnectorPermission[];
  owner?: { name?: string; email?: string } | null;
};

type DeviceMeResult = { device: DeviceProfile; availablePermissions?: ConnectorPermission[]; templateId?: string | null; appearance?: { templateId?: string | null } | null };

@Injectable({ providedIn: "root" })
export class ConnectedDevicesClient {
  readonly defaultBaseUrl = "https://beecore.beeprojects.net/api";
  private baseUrl = this.defaultBaseUrl;
  private credential = "";
  private refreshToken = "";
  private accessTokenExpiresAt = "";
  private refreshTokenExpiresAt = "";
  private storageReady?: Promise<void>;
  private refreshInFlight?: Promise<void>;
  private sessionExchangeInFlight?: Promise<void>;
  private pendingExchangeRequestId = "";
  private pendingRefreshRequestId = "";
  private deviceId = "";
  pendingSince = "";
  ownerSummary: { name: string; email: string } | null = null;
  get pendingDeviceId(): string { return this.deviceId; }
  private readonly sessionKey = "bee.connected-devices.session";

  status: "unpaired" | "pending" | "active" = "unpaired";
  device: DeviceProfile | null = null;
  capabilities: string[] = [];
  permissions: ConnectorPermission[] = [];
  /** Plantilla local por defecto cuando Bee Core no asigna una. */
  templateId = DEFAULT_DEVICE_TEMPLATE_ID;

  setBaseUrl(value: string): void {
    const parsed = new URL(value.trim());
    if (!["https:", "http:"].includes(parsed.protocol)) {
      throw new Error("La dirección del servidor debe usar HTTPS (o HTTP en desarrollo).");
    }
    if (parsed.protocol === "http:" && !["localhost", "127.0.0.1"].includes(parsed.hostname)) {
      throw new Error("Por seguridad, Bee Core debe conectarse mediante HTTPS.");
    }
    this.baseUrl = parsed.toString().replace(/\/+$/, "");
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  private async request<T>(
    path: string,
    options: { method?: string; body?: unknown; credential?: string; pairingSecret?: string } = {}
  ): Promise<T> {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (options.credential) headers["Authorization"] = "Bearer " + options.credential;
    if (options.pairingSecret) headers["x-device-pairing-secret"] = options.pairingSecret;

    const method = options.method ?? "GET";
    const startedAt = Date.now();
    console.info("[BEE-HTTP]", new Date().toISOString(), "REQUEST START", {
      method,
      path,
      hasBody: options.body !== undefined,
      hasCredential: !!options.credential,
      hasPairingSecret: !!options.pairingSecret
    });

    let response: Response;
    try {
      response = await fetch(this.baseUrl + path, {
        method,
        headers,
        ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) })
      });
    } catch (error) {
      console.error("[BEE-HTTP]", new Date().toISOString(), "NETWORK ERROR", {
        method, path, elapsedMs: Date.now() - startedAt,
        error: error instanceof Error ? { name: error.name, message: error.message } : String(error)
      });
      throw new Error("No se pudo conectar con Bee Core. Comprueba Internet y la dirección del servidor.");
    }

    console.info("[BEE-HTTP]", new Date().toISOString(), "RESPONSE RECEIVED", {
      method, path, status: response.status, ok: response.ok,
      elapsedMs: Date.now() - startedAt
    });

    const payload = await response.json().catch(error => {
      console.warn("[BEE-HTTP]", new Date().toISOString(), "RESPONSE JSON PARSE FAILED", {
        method, path, error: error instanceof Error ? error.message : String(error)
      });
      return {} as Record<string, unknown>;
    });
    if (!response.ok) {
      const message = typeof payload.error === "string"
        ? payload.error
        : "Bee Core respondió con el código " + response.status + ".";
      console.error("[BEE-HTTP]", new Date().toISOString(), "HTTP ERROR", {
        method, path, status: response.status, message
      });
      const error = new Error(message) as Error & { status?: number };
      error.status = response.status;
      throw error;
    }
    console.info("[BEE-HTTP]", new Date().toISOString(), "REQUEST RESOLVED", {
      method, path, elapsedMs: Date.now() - startedAt
    });
    return payload as T;
  }

  async requestPlugin<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
    if (this.status !== "active" || !this.credential) {
      throw new Error("Este dispositivo no está emparejado y activo.");
    }
    if (!path.startsWith("/time-tracking-connected/device/")) {
      throw new Error("La ruta solicitada no pertenece al conector de dispositivos.");
    }
    await this.ensureValidAccessToken();
    return this.request<T>(path, { ...options, credential: this.credential });
  }

  async pair(qrPayload: string, deviceName: string): Promise<void> {
    console.info("[BEE-PAIR]", new Date().toISOString(), "CLIENT pair ENTER", {
      qrLength: qrPayload.length,
      deviceName
    });
    let parsed: URL;
    try {
      parsed = new URL(qrPayload);
    } catch {
      throw new Error("El contenido del QR no es una dirección de emparejamiento válida.");
    }
    if (parsed.protocol !== "bee-device:" || parsed.hostname !== "pair") {
      throw new Error("Este QR no pertenece al sistema de emparejamiento de Bee.");
    }
    const token = parsed.searchParams.get("token");
    if (!token) throw new Error("El QR no contiene el token de emparejamiento.");

    console.info("[BEE-PAIR]", new Date().toISOString(), "CLIENT QR VALIDATED", {
      protocol: parsed.protocol,
      hostname: parsed.hostname,
      hasToken: !!token
    });
    const result = await this.request<PairResult>("/connected-devices/pair", {
      method: "POST",
      body: {
        token,
        name: deviceName.trim() || "Bee Android",
        deviceType: "companion",
        platform: "android",
        appVersion: "1.0.0"
      }
    });

    const pairingCredential = result.pairingSecret || result.deviceCredential;
    if (!result.deviceId || typeof pairingCredential !== "string" || pairingCredential.length < 40) {
      throw new Error("Bee Core devolvió una respuesta de emparejamiento incompleta. Actualiza el paquete Connected Devices e inténtalo de nuevo.");
    }

    this.deviceId = result.deviceId;
    this.credential = pairingCredential;
    this.pendingSince = new Date().toISOString();
    await this.persistSession();
    this.status = "pending";
    this.device = null;
    this.capabilities = [];
    this.setPermissions(result.availablePermissions ?? []);
    console.info("[BEE-PAIR]", new Date().toISOString(), "CLIENT pair STATE UPDATED", {
      deviceId: this.deviceId,
      status: this.status
    });
  }

  async checkApprovalStatus(): Promise<"pending" | "active"> {
    if (!this.credential || this.status !== "pending") {
      throw new Error("No existe una solicitud pendiente que se pueda comprobar.");
    }
    if (this.pendingExchangeRequestId) {
      await this.establishSession();
      await this.refreshDevice();
      return "active";
    }
    const result = await this.request<PairStatus>("/connected-devices/pairing-status", {
      pairingSecret: this.credential
    });
    this.setPermissions(result.availablePermissions ?? []);
    this.ownerSummary = result.owner ? { name: result.owner.name?.trim() ?? "", email: result.owner.email?.trim() ?? "" } : null;
    if (result.status === "pending") return "pending";
    if (result.status === "active") {
      await this.establishSession();
      this.status = "active";
      await this.persistSession();
      await this.refreshDevice();
      return "active";
    }
    this.clear();
    throw new Error("Bee Core ha cerrado o revocado la solicitud de emparejamiento.");
  }

  async waitForApproval(onStatus: (status: "pending" | "active") => void): Promise<void> {
    console.info("[BEE-PAIR]", new Date().toISOString(), "CLIENT waitForApproval ENTER", {
      hasCredential: !!this.credential,
      status: this.status
    });
    if (!this.credential) throw new Error("No existe una solicitud de emparejamiento pendiente.");
    if (this.pendingExchangeRequestId) {
      await this.establishSession();
      await this.refreshDevice();
      onStatus("active");
      return;
    }
    const deadline = Date.now() + 15 * 60_000;

    while (this.status === "pending" && Date.now() < deadline) {
      let result: PairStatus;
      try {
        result = await this.request<PairStatus>("/connected-devices/pairing-status", {
          pairingSecret: this.credential
        });
        this.setPermissions(result.availablePermissions ?? []);
        this.ownerSummary = result.owner ? { name: result.owner.name?.trim() ?? "", email: result.owner.email?.trim() ?? "" } : null;
      } catch (error) {
        const status = (error as { status?: number })?.status;
        if (status === 401 || status === 403 || status === 404) {
          this.clear();
          throw error;
        }
        onStatus("pending");
        await new Promise(resolve => setTimeout(resolve, 4000));
        continue;
      }

      if (result.status === "active") {
        await this.establishSession();
        this.status = "active";
        await this.persistSession();
        // Publica el estado activo solo cuando ya se han cargado las capacidades
        // y el perfil definitivo desde /device/me. Así la navegación aparece
        // en la misma transición de emparejamiento, sin reiniciar la aplicación.
        await this.refreshDevice();
        onStatus("active");
        return;
      }

      if (result.status !== "pending") {
        this.clear();
        throw new Error("Bee Core ha cerrado o revocado la solicitud de emparejamiento.");
      }

      onStatus("pending");
      await new Promise(resolve => setTimeout(resolve, 4000));
    }

    if (this.status === "pending") {
      this.clear();
      throw new Error("La solicitud ha superado los 15 minutos. Genera un nuevo QR en Bee Core.");
    }
  }

  async refreshDevice(): Promise<DeviceProfile> {
    if (!this.credential) throw new Error("El dispositivo no tiene una credencial activa.");
    await this.ensureValidAccessToken();
    try {
      const result = await this.request<DeviceMeResult>("/connected-devices/device/me", {
        credential: this.credential
      });
      if (!result.device || result.device.status !== "active") {
        this.clear();
        throw new Error("Bee Core ya no considera activo este dispositivo.");
      }
      this.device = result.device;
      this.deviceId = result.device.id;
      const requestedTemplate = result.appearance?.templateId || result.device.appearance?.templateId || result.device.templateId || result.templateId || "";
      this.templateId = requestedTemplate === "menu-bottom" || requestedTemplate === "bee-compact" ? "bee-compact" : DEFAULT_DEVICE_TEMPLATE_ID;
      this.setPermissions(result.availablePermissions ?? []);
      this.capabilities = Array.isArray(result.device.grantedCapabilities)
        ? result.device.grantedCapabilities
        : [];
      this.status = "active";
      await this.persistSession();
      return result.device;
    } catch (error) {
      const status = (error as { status?: number })?.status;
      if (status === 401 || status === 403 || status === 404) this.clear();
      throw error;
    }
  }

  async heartbeat(): Promise<void> {
    if (!this.credential || this.status !== "active") return;
    await this.ensureValidAccessToken();
    try {
      await this.request("/connected-devices/device/heartbeat", {
        method: "POST",
        credential: this.credential,
        body: {}
      });
    } catch (error) {
      const status = (error as { status?: number })?.status;
      if (status === 401 || status === 403 || status === 404) this.clear();
      throw error;
    }
  }


  private async ensureSecureStorage(): Promise<void> {
    if (!this.storageReady) {
      this.storageReady = (async () => {
        await SecureStorage.setKeyPrefix("bee-devices");
        await SecureStorage.setDefaultKeychainAccess(KeychainAccess.whenUnlockedThisDeviceOnly);
      })();
    }
    await this.storageReady;
  }

  async restoreSession(): Promise<"unpaired" | "pending" | "active"> {
    await this.ensureSecureStorage();
    let stored = await SecureStorage.getItem(this.sessionKey);
    if (!stored) {
      const legacy = await Preferences.get({ key: this.sessionKey });
      if (legacy.value) {
        stored = legacy.value;
        await SecureStorage.setItem(this.sessionKey, stored);
        await Preferences.remove({ key: this.sessionKey });
      }
    }
    if (!stored) return this.status;
    try {
      const session = JSON.parse(stored) as { credential?: string; refreshToken?: string; accessTokenExpiresAt?: string; refreshTokenExpiresAt?: string; pendingExchangeRequestId?: string; pendingRefreshRequestId?: string; deviceId?: string; baseUrl?: string; pendingSince?: string };
      if (!session.credential || !session.deviceId) throw new Error("Stored device session is incomplete.");
      const savedBaseUrl = session.baseUrl?.trim();
      if (savedBaseUrl && new URL(savedBaseUrl).hostname !== "api.beeprojects.com") this.setBaseUrl(savedBaseUrl);
      else this.setBaseUrl(this.defaultBaseUrl);
      this.credential = session.credential;
      this.refreshToken = session.refreshToken ?? "";
      this.accessTokenExpiresAt = session.accessTokenExpiresAt ?? "";
      this.refreshTokenExpiresAt = session.refreshTokenExpiresAt ?? "";
      this.pendingExchangeRequestId = session.pendingExchangeRequestId ?? "";
      this.pendingRefreshRequestId = session.pendingRefreshRequestId ?? "";
      this.deviceId = session.deviceId;
      this.pendingSince = session.pendingSince ?? "";
      if (this.refreshToken) {
        this.status = "active";
        await this.ensureValidAccessToken();
        await this.refreshDevice();
        return this.status;
      }
      if (this.pendingExchangeRequestId) {
        await this.establishSession();
        await this.refreshDevice();
        return this.status;
      }
      const state = await this.request<PairStatus>("/connected-devices/pairing-status", { pairingSecret: this.credential });
      this.setPermissions(state.availablePermissions ?? []);
      this.ownerSummary = state.owner ? { name: state.owner.name?.trim() ?? "", email: state.owner.email?.trim() ?? "" } : null;
      if (state.status === "active") {
        await this.establishSession();
        await this.refreshDevice();
        return this.status;
      }
      if (state.status === "pending") {
        this.status = "pending";
        return this.status;
      }
      await this.clearPersistedSession();
      this.clear();
      return this.status;
    } catch (error) {
      const status = (error as { status?: number })?.status;
      if (status === 401 || status === 403 || status === 404) {
        await this.clearPersistedSession();
        this.clear();
        return this.status;
      }
      throw error;
    }
  }

  private async establishSession(): Promise<void> {
    if (this.refreshToken) return;
    if (!this.sessionExchangeInFlight) {
      this.sessionExchangeInFlight = (async () => {
        if (!this.pendingExchangeRequestId) this.pendingExchangeRequestId = crypto.randomUUID();
        // Persist the stable id before the request so a lost response is recoverable.
        await this.persistSession();
        const session = await this.request<{ accessToken: string; accessTokenExpiresAt: string; refreshToken: string; refreshTokenExpiresAt: string }>(
          "/connected-devices/device/session/exchange",
          { method: "POST", credential: this.credential, body: { requestId: this.pendingExchangeRequestId } }
        );
        this.credential = session.accessToken;
        this.accessTokenExpiresAt = session.accessTokenExpiresAt;
        this.refreshToken = session.refreshToken;
        this.refreshTokenExpiresAt = session.refreshTokenExpiresAt;
        this.pendingExchangeRequestId = "";
        this.status = "active";
        await this.persistSession();
      })().finally(() => { this.sessionExchangeInFlight = undefined; });
    }
    await this.sessionExchangeInFlight;
  }

  private async ensureValidAccessToken(): Promise<void> {
    if (!this.refreshToken) throw new Error("La sesión segura del dispositivo no está disponible. Vuelve a vincularlo.");
    const expiresAt = Date.parse(this.accessTokenExpiresAt);
    if (Number.isFinite(expiresAt) && expiresAt > Date.now() + 60_000) return;
    if (!this.refreshInFlight) {
      this.refreshInFlight = (async () => {
        try {
          if (!this.pendingRefreshRequestId) this.pendingRefreshRequestId = crypto.randomUUID();
          // Keep the old refresh token and request id in secure storage until
          // the new token pair has been persisted.
          await this.persistSession();
          const session = await this.request<{ accessToken: string; accessTokenExpiresAt: string; refreshToken: string; refreshTokenExpiresAt: string }>(
            "/connected-devices/device/session/refresh",
            { method: "POST", body: { refreshToken: this.refreshToken, requestId: this.pendingRefreshRequestId } }
          );
          this.credential = session.accessToken;
          this.accessTokenExpiresAt = session.accessTokenExpiresAt;
          this.refreshToken = session.refreshToken;
          this.refreshTokenExpiresAt = session.refreshTokenExpiresAt;
          this.pendingRefreshRequestId = "";
          await this.persistSession();
        } catch (error) {
          const status = (error as { status?: number })?.status;
          if (status === 401 || status === 403) this.clear();
          throw error;
        }
      })().finally(() => { this.refreshInFlight = undefined; });
    }
    await this.refreshInFlight;
  }

  private async persistSession(): Promise<void> {
    if (!this.credential || !this.deviceId) return;
    await this.ensureSecureStorage();
    await SecureStorage.setItem(this.sessionKey, JSON.stringify({
      credential: this.credential, refreshToken: this.refreshToken,
      accessTokenExpiresAt: this.accessTokenExpiresAt,
      refreshTokenExpiresAt: this.refreshTokenExpiresAt,
      pendingExchangeRequestId: this.pendingExchangeRequestId,
      pendingRefreshRequestId: this.pendingRefreshRequestId,
      deviceId: this.deviceId, baseUrl: this.baseUrl, pendingSince: this.pendingSince
    }));
  }

  private async clearPersistedSession(): Promise<void> {
    await this.ensureSecureStorage();
    await SecureStorage.removeItem(this.sessionKey);
    await Preferences.remove({ key: this.sessionKey });
  }

  private setPermissions(permissions: ConnectorPermission[]): void {
    this.permissions = Array.isArray(permissions) ? permissions.filter(item => !!item?.key && !!item?.label) : [];
  }

  permissionLabel(key: string): string {
    return this.permissions.find(permission => permission.key === key)?.label ?? key;
  }

  clear(): void {
    void this.clearPersistedSession();
    this.credential = "";
    this.refreshToken = "";
    this.accessTokenExpiresAt = "";
    this.refreshTokenExpiresAt = "";
    this.pendingExchangeRequestId = "";
    this.pendingRefreshRequestId = "";
    this.deviceId = "";
    this.pendingSince = "";
    this.device = null;
    this.capabilities = [];
    this.permissions = [];
    this.templateId = DEFAULT_DEVICE_TEMPLATE_ID;
    this.status = "unpaired";
  }
}
