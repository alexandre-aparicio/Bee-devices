import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Input, Output } from "@angular/core";
import { ConnectedDevicesClient } from "../connected-devices.client";
import type { DeviceTemplateId } from "./template.types";
import { BeeHorizonTemplateComponent } from "./bee-horizon/bee-horizon-template.component";
import { BeeCompactTemplateComponent } from "./bee-compact/bee-compact-template.component";
@Component({ selector:"bee-device-template", standalone:true, imports:[CommonModule,BeeHorizonTemplateComponent,BeeCompactTemplateComponent],
 template: `<bee-compact-template *ngIf="templateId === compactId" [client]="client" [busy]="busy" [deviceName]="deviceName" [activeSection]="activeSection" [timeTrackingView]="timeTrackingView" [menuOpen]="menuOpen" (activeSectionChange)="activeSectionChange.emit($event)" (timeTrackingViewChange)="timeTrackingViewChange.emit($event)" (menuOpenChange)="menuOpenChange.emit($event)" (refreshRequested)="refreshRequested.emit()" (unlinkRequested)="unlinkRequested.emit()"></bee-compact-template><bee-horizon-template *ngIf="templateId !== compactId" [client]="client" [busy]="busy" [deviceName]="deviceName" [activeSection]="activeSection" [timeTrackingView]="timeTrackingView" [menuOpen]="menuOpen" (activeSectionChange)="activeSectionChange.emit($event)" (timeTrackingViewChange)="timeTrackingViewChange.emit($event)" (menuOpenChange)="menuOpenChange.emit($event)" (refreshRequested)="refreshRequested.emit()" (supportRequested)="supportRequested.emit()" (unlinkRequested)="unlinkRequested.emit()"></bee-horizon-template>`
})
export class DeviceTemplateComponent {
 compactId: DeviceTemplateId = "bee-compact";
 @Input({required:true}) templateId:DeviceTemplateId="bee-horizon"; @Input({required:true}) client!:ConnectedDevicesClient;
 @Input() busy=false; @Input() deviceName="Dispositivo"; @Input() activeSection:"home"|"time-tracking"="home"; @Input() timeTrackingView:"clock"|"history"="clock"; @Input() menuOpen=false;
 @Output() activeSectionChange=new EventEmitter<"home"|"time-tracking">(); @Output() timeTrackingViewChange=new EventEmitter<"clock"|"history">(); @Output() menuOpenChange=new EventEmitter<boolean>(); @Output() refreshRequested=new EventEmitter<void>(); @Output() unlinkRequested=new EventEmitter<void>(); @Output() supportRequested=new EventEmitter<void>();
}