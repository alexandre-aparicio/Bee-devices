import { Component, Input } from "@angular/core";
import { BeeCardComponent } from "../../../shared/ui/bee-card.component";
@Component({ selector:"bee-compact-home", standalone:true, imports:[BeeCardComponent], templateUrl:"./bee-compact-home.component.html", styleUrl:"./bee-compact-home.component.css" })
export class BeeCompactHomeComponent {
  @Input() ownerName = "Desconocido";
  @Input() deviceName = "Dispositivo";
}
