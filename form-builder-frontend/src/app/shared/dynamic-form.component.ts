import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, OnChanges, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { FormField, FormSchema } from '../models/form.models';

@Component({
  selector: 'fb-dynamic-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatButtonModule],
  template: `
    <form class="dynamic-form" [formGroup]="form" (ngSubmit)="submit()">
      @for (field of schema.fields; track field.id) {
        @if (field.type !== 'DIVIDER' && field.type !== 'PARAGRAPH') {
          <div class="dynamic-field">
            <label [for]="field.key">{{ field.label }} @if (field.required) { <span class="required-mark">*</span> }</label>
            @if (field.description) { <p class="field-description">{{ field.description }}</p> }
            @switch (field.type) {
              @case ('TEXTAREA') {
                <textarea [id]="field.key" [formControlName]="field.key" [placeholder]="field.placeholder ?? ''"
                  rows="4" [attr.aria-required]="field.required"></textarea>
              }
              @case ('DROPDOWN') {
                <select [id]="field.key" [formControlName]="field.key">
                  <option value="">Choose an option</option>
                  @for (option of field.options ?? []; track option.value) {
                    <option [value]="option.value">{{ option.label }}</option>
                  }
                </select>
              }
              @case ('RADIO') {
                <div class="choice-stack">
                  @for (option of field.options ?? []; track option.value) {
                    <label class="choice"><input type="radio" [name]="field.key" [value]="option.value"
                      [formControlName]="field.key"> {{ option.label }}</label>
                  }
                </div>
              }
              @case ('CHECKBOX') {
                <div class="choice-stack">
                  @for (option of field.options ?? []; track option.value) {
                    <label class="choice"><input type="checkbox" [checked]="isChecked(field, option.value)"
                      (change)="toggleOption(field, option.value, $event)"> {{ option.label }}</label>
                  }
                </div>
              }
              @case ('YES_NO') {
                <select [id]="field.key" [formControlName]="field.key">
                  <option value="">Choose an answer</option><option value="Yes">Yes</option><option value="No">No</option>
                </select>
              }
              @case ('RATING') {
                <select [id]="field.key" [formControlName]="field.key">
                  <option value="">Select a rating</option>
                  @for (rating of [1, 2, 3, 4, 5]; track rating) { <option [value]="rating">{{ rating }}</option> }
                </select>
              }
              @case ('NUMBER') {
                <input [id]="field.key" type="number" [formControlName]="field.key" [placeholder]="field.placeholder ?? ''">
              }
              @case ('EMAIL') {
                <input [id]="field.key" type="email" [formControlName]="field.key" [placeholder]="field.placeholder ?? ''">
              }
              @case ('DATE') { <input [id]="field.key" type="date" [formControlName]="field.key"> }
              @case ('TIME') { <input [id]="field.key" type="time" [formControlName]="field.key"> }
              @case ('URL') {
                <input [id]="field.key" type="url" [formControlName]="field.key" [placeholder]="field.placeholder ?? ''">
              }
              @case ('PHONE') {
                <input [id]="field.key" type="tel" [formControlName]="field.key" [placeholder]="field.placeholder ?? ''">
              }
              @default {
                <input [id]="field.key" type="text" [formControlName]="field.key" [placeholder]="field.placeholder ?? ''">
              }
            }
            @if (control(field).touched && control(field).invalid) {
              <span class="field-error" role="alert">
                @if (control(field).hasError('required')) { Please complete this field. }
                @else if (control(field).hasError('email')) { Enter a valid email address. }
                @else { Enter a valid value. }
              </span>
            }
          </div>
        } @else if (field.type === 'PARAGRAPH') {
          <p class="description-block">{{ field.description || field.label }}</p>
        } @else {
          <hr>
        }
      }
      <button mat-flat-button color="primary" type="submit" [disabled]="submitting">
        {{ submitting ? 'Submitting…' : submitLabel }}
      </button>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DynamicFormComponent implements OnChanges {
  @Input({ required: true }) schema: FormSchema = { fields: [] };
  @Input() submitting = false;
  @Input() submitLabel = 'Submit response';
  @Output() formSubmitted = new EventEmitter<Record<string, unknown>>();
  form = new FormGroup<Record<string, FormControl<unknown>>>({});

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['schema']) this.buildControls();
  }

  control(field: FormField): FormControl<unknown> {
    const control = this.form.controls[field.key];
    if (!control) throw new Error(`No control exists for form field "${field.key}"`);
    return control;
  }

  isChecked(field: FormField, value: string): boolean {
    const selected = this.control(field).value;
    return Array.isArray(selected) && selected.includes(value);
  }

  toggleOption(field: FormField, value: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const control = this.control(field);
    const selected = Array.isArray(control.value) ? [...control.value] as string[] : [];
    control.setValue(checked ? [...selected, value] : selected.filter(item => item !== value));
    control.markAsTouched();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.formSubmitted.emit(this.form.getRawValue());
  }

  private buildControls(): void {
    const controls: Record<string, FormControl<unknown>> = {};
    for (const field of this.schema.fields) {
      if (field.type === 'DIVIDER' || field.type === 'PARAGRAPH') continue;
      const validators = field.required ? [Validators.required] : [];
      if (field.type === 'EMAIL') validators.push(Validators.email);
      controls[field.key] = new FormControl<unknown>(
        field.type === 'CHECKBOX' ? [] : '', { validators }
      );
    }
    this.form = new FormGroup(controls);
  }
}
