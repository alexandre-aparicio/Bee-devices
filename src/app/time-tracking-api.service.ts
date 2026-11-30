import { Injectable } from "@angular/core";
import { ConnectedDevicesClient } from "./connected-devices.client";

@Injectable({ providedIn: "root" })
export class TimeTrackingApiService {
  constructor(private readonly client: ConnectedDevicesClient) {}

  request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
    return this.client.requestPlugin<T>(path, { method, body });
  }
}
