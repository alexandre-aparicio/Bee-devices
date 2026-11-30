import { CommonModule } from "@angular/common";
import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from "@angular/core";

@Component({
  selector: "bee-field",
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="bee-ui-field" [ngClass]="className" [class.is-editing]="editing">
      <ng-content select="[beeFieldPrefix]"></ng-content>
      <input
        #control
        [id]="id"
        [type]="type"
        [value]="value"
        [placeholder]="placeholder"
        [autocomplete]="autocomplete"
        [required]="required"
        [disabled]="disabled"
        [readOnly]="readonly"
        [attr.maxlength]="maxLength || null"
        [attr.aria-invalid]="error ? 'true' : null"
        [attr.aria-describedby]="error ? id + '-error' : hint ? id + '-hint' : null"
        (input)="onInput($event)"
        (blur)="blur.emit()">
      <ng-content select="[beeFieldSuffix]"></ng-content>
    </div>
    <p *ngIf="hint && !error" class="bee-ui-field__hint" [id]="id + '-hint'">{{ hint }}</p>
    <p *ngIf="error" class="bee-ui-field__error" [id]="id + '-error'" role="alert">{{ error }}</p>
  `
})
export class BeeFieldComponent {
  @ViewChild("control") private control?: ElementRef<HTMLInputElement>;

  @Input() id = "";
  @Input() className = "";
  @Input() editing = false;
  @Input() type = "text";
  @Input() value = "";
  @Input() placeholder = "";
  @Input() hint = "";
  @Input() error = "";
  @Input() autocomplete = "off";
  @Input() maxLength: number | null = null;
  @Input() required = false;
  @Input() disabled = false;
  @Input() readonly = false;

  @Output() valueChange = new EventEmitter<string>();
  @Output() blur = new EventEmitter<void>();

  focus(): void {
    this.control?.nativeElement.focus();
  }

  onInput(event: Event): void {
    this.valueChange.emit((event.target as HTMLInputElement).value);
  }
}
