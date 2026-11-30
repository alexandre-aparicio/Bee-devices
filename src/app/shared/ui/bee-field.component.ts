import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Input, Output } from "@angular/core";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";

@Component({
  selector: "bee-field",
  standalone: true,
  imports: [CommonModule, MatFormFieldModule, MatInputModule],
  template: `
    <mat-form-field
      class="bee-ui-field"
      appearance="outline"
      [class.bee-ui-field--invalid]="!!error"
      [class.bee-ui-field--full-width]="fullWidth">
      <mat-label>{{ label }}</mat-label>
      <input
        matInput
        [type]="type"
        [value]="value"
        [placeholder]="placeholder"
        [autocomplete]="autocomplete"
        [required]="required"
        [disabled]="disabled"
        [readonly]="readonly"
        (input)="onInput($event)"
        (blur)="blur.emit()">
      <mat-hint *ngIf="hint && !error">{{ hint }}</mat-hint>
      <mat-error *ngIf="error">{{ error }}</mat-error>
    </mat-form-field>
  `
})
export class BeeFieldComponent {
  @Input() label = "";
  @Input() type = "text";
  @Input() value = "";
  @Input() placeholder = "";
  @Input() hint = "";
  @Input() error = "";
  @Input() autocomplete = "off";
  @Input() required = false;
  @Input() disabled = false;
  @Input() readonly = false;
  @Input() fullWidth = true;

  @Output() valueChange = new EventEmitter<string>();
  @Output() blur = new EventEmitter<void>();

  onInput(event: Event): void {
    this.valueChange.emit((event.target as HTMLInputElement).value);
  }
}
