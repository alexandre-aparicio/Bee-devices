import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Input, Output, ViewChild } from "@angular/core";
import { BeeConnectionHeaderComponent } from "../../connection-header.component";
import { BeeButtonComponent, BeeCardComponent, BeeFieldComponent } from "../../shared/ui/bee-ui";

/**
 * Página de sincronización.
 * La página gestiona únicamente el estado local de edición del campo API;
 * el emparejamiento, el escáner QR y la sesión siguen coordinados por AppComponent.
 */
@Component({
  selector: "bee-synchronization-page",
  standalone: true,
  imports: [CommonModule, BeeConnectionHeaderComponent, BeeButtonComponent, BeeCardComponent, BeeFieldComponent],
  templateUrl: "./synchronization-page.component.html",
  styleUrl: "./synchronization-page.component.css",
})
export class SynchronizationPageComponent {
  @Input() deviceName = "";
  @Input() apiUrl = "https://beecore.beeprojects.net/api";
  @Input() busy = false;
  @Input() error = "";

  @Output() deviceNameChange = new EventEmitter<string>();
  @Output() apiUrlChange = new EventEmitter<string>();
  @Output() apiUrlCommit = new EventEmitter<void>();
  @Output() scan = new EventEmitter<void>();
  @Output() help = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();

  apiEditing = false;

  @ViewChild("apiField") private apiField?: BeeFieldComponent;

  enableApiEditing(): void {
    if (this.apiEditing) return;
    this.apiEditing = true;
    this.apiField?.focus();
  }

  commitApiUrl(): void {
    if (!this.apiEditing) return;
    this.apiEditing = false;
    this.apiUrlCommit.emit();
  }

  requestClose(): void {
    if (!this.busy) this.close.emit();
  }
}
