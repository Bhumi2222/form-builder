import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CdkDragDrop, DragDropModule, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { MatButtonModule } from '@angular/material/button';
import { EMPTY, Subject, catchError, concatMap, debounceTime, filter, map, takeUntil } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { NotificationService } from '../../core/notification.service';
import { DynamicFormComponent } from '../../shared/dynamic-form.component';
import { FieldOption, FieldType, FormDefinition, FormField, FormSchema } from '../../models/form.models';

interface PaletteItem { type: FieldType; label: string; icon: string; }

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink, DragDropModule, MatButtonModule, DynamicFormComponent],
  template: `
    <div class="editor-shell">
      <header class="editor-topbar">
        <a class="brand" routerLink="/"> <span class="brand-mark small-mark">F</span> Form Studio</a>
        <div class="editor-title"><input aria-label="Form title" [(ngModel)]="title" (ngModelChange)="changed()"
          [disabled]="publishing"
          placeholder="Untitled form"><span class="save-state">{{ saveState }}</span></div>
        <div class="editor-actions">
          <button mat-button (click)="preview = !preview">{{ preview ? 'Edit form' : 'Preview' }}</button>
          <button mat-flat-button color="primary"
            [disabled]="!formId || publishing || saveState !== 'All changes saved'" (click)="publish()">
            {{ publishing ? 'Publishing…' : 'Publish' }}</button>
        </div>
      </header>
      @if (publicLink) {
        <div class="share-banner">
          <div><strong>Form is published</strong><a [href]="publicLink" target="_blank" rel="noopener">{{ publicLink }}</a></div>
          <button mat-flat-button color="primary" type="button" (click)="copyPublicLink()">Copy link</button>
        </div>
      }
      @if (preview) {
        <main class="preview-wrap" [class.locked]="publishing"><div class="preview-card">
          <h1>{{ title || 'Untitled form' }}</h1><p class="muted">{{ description }}</p>
          <fb-dynamic-form [schema]="schema" submitLabel="Preview only" (formSubmitted)="previewSubmit()" />
        </div></main>
      } @else {
        <main class="builder-layout" [class.locked]="publishing">
          <aside class="tool-panel"><h2>Elements</h2><p class="muted tiny">Drag a field into your form</p>
            <div cdkDropList id="palette" class="palette-grid" [cdkDropListData]="palette"
              [cdkDropListConnectedTo]="['canvas']" [cdkDropListSortingDisabled]="true">
              @for (item of palette; track item.type) {
                <button class="palette-item" cdkDrag [cdkDragData]="item" type="button" aria-label="Drag {{ item.label }}">
                  <span>{{ item.icon }}</span>{{ item.label }}
                </button>
              }
            </div>
          </aside>
          <section class="canvas-area">
            <div class="form-cover">
              <div class="cover-accent"></div>
              <input class="form-heading" [(ngModel)]="title" (ngModelChange)="changed()" placeholder="Untitled form">
              <textarea class="form-description" [(ngModel)]="description" (ngModelChange)="changed()"
                placeholder="Add a short description"></textarea>
            </div>
            <div cdkDropList id="canvas" class="form-canvas" [cdkDropListData]="schema.fields"
              (cdkDropListDropped)="drop($event)" aria-label="Form fields canvas">
              @for (field of schema.fields; track field.id; let index = $index) {
                <article class="field-card" [class.selected]="selectedId === field.id" (click)="select(field)"
                  cdkDrag [cdkDragData]="field">
                  <span class="drag-handle" aria-hidden="true">⠿</span>
                  <div class="field-summary"><strong>{{ field.label || 'Untitled field' }}</strong>
                    <span class="field-type">{{ field.type }} @if (field.required) { · Required }</span>
                    @if (field.type === 'TEXT' || field.type === 'EMAIL' || field.type === 'NUMBER') {
                      <div class="answer-placeholder">{{ field.placeholder || 'Short answer' }}</div>
                    } @else if (field.options?.length) {
                      <div class="preview-options">@for (option of field.options; track option.value) {
                        <span>○ {{ option.label }}</span>
                      }</div>
                    }
                  </div>
                  <div class="field-tools">
                    <button type="button" aria-label="Duplicate field" (click)="duplicate(field, $event)">▢</button>
                    <button type="button" aria-label="Delete field" (click)="remove(field, $event)">×</button>
                  </div>
                </article>
              } @empty {
                <div class="drop-empty"><span class="drop-icon">↧</span><strong>Your form starts here</strong>
                  <p>Drag a field from the left panel, or choose one to get started.</p>
                </div>
              }
            </div>
          </section>
          <aside class="properties-panel">
            @if (selected; as field) {
              <div class="properties-heading"><h2>Field properties</h2>
                <button type="button" aria-label="Close field properties" (click)="selectedId = null">×</button></div>
              <label class="property-label">Question
                <input [(ngModel)]="field.label" (ngModelChange)="changed()" placeholder="Write your question">
              </label>
              <label class="property-label">Field key
                <input [(ngModel)]="field.key" (ngModelChange)="changed()" (blur)="normalizeKey(field)">
              </label>
              @if (supportsPlaceholder(field)) {
                <label class="property-label">Placeholder
                  <input [(ngModel)]="field.placeholder" (ngModelChange)="changed()">
                </label>
              }
              <label class="property-label">Description
                <textarea [(ngModel)]="field.description" (ngModelChange)="changed()" rows="2"></textarea>
              </label>
              @if (supportsOptions(field)) {
                <label class="property-label">Options <span class="muted tiny">one per line</span>
                  <textarea [ngModel]="optionLines(field)" (ngModelChange)="setOptions(field, $event)" rows="5"></textarea>
                </label>
              }
              @if (supportsAnswer(field)) {
                <label class="toggle-row"><input type="checkbox" [(ngModel)]="field.required" (ngModelChange)="changed()">
                  Required</label>
              }
              <div class="property-footer">Type: {{ field.type }} · ID: {{ field.id.slice(0, 8) }}</div>
            } @else {
              <div class="properties-empty"><span>⚙</span><h3>Field properties</h3>
                <p>Select a field to edit its label, options and validation.</p></div>
            }
          </aside>
        </main>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EditorComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  private readonly notifications = inject(NotificationService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly changes = new Subject<void>();
  private readonly destroyed = new Subject<void>();
  private revision = 0;
  readonly palette: PaletteItem[] = [
    { type: 'TEXT', label: 'Short answer', icon: 'T' }, { type: 'TEXTAREA', label: 'Long answer', icon: '¶' },
    { type: 'EMAIL', label: 'Email', icon: '@' }, { type: 'NUMBER', label: 'Number', icon: '#' },
    { type: 'PHONE', label: 'Phone', icon: '☎' }, { type: 'URL', label: 'Website', icon: '↗' },
    { type: 'RADIO', label: 'Multiple choice', icon: '◉' }, { type: 'CHECKBOX', label: 'Checkboxes', icon: '☑' },
    { type: 'DROPDOWN', label: 'Dropdown', icon: '⌄' }, { type: 'DATE', label: 'Date', icon: '▦' },
    { type: 'TIME', label: 'Time', icon: '◷' }, { type: 'RATING', label: 'Rating', icon: '★' },
    { type: 'YES_NO', label: 'Yes / no', icon: '✓' }, { type: 'PARAGRAPH', label: 'Description', icon: '≡' },
    { type: 'DIVIDER', label: 'Divider', icon: '—' }
  ];
  schema: FormSchema = { fields: [] };
  formId: string | null = null;
  title = '';
  description = '';
  selectedId: string | null = null;
  saveState = 'All changes saved';
  publishing = false;
  preview = false;
  publicLink: string | null = null;

  get selected(): FormField | undefined { return this.schema.fields.find(field => field.id === this.selectedId); }

  ngOnInit(): void {
    this.changes.pipe(
      debounceTime(800),
      filter(() => this.formId !== null || this.title.trim().length > 0),
      concatMap(() => {
        const revision = this.revision;
        this.saveState = 'Saving…';
        return this.api.saveForm(this.formId, this.title || 'Untitled form', this.description, this.schema).pipe(
          map(form => ({ form, revision })),
          catchError(() => {
            this.saveState = 'Save failed — retrying on next edit';
            return EMPTY;
          })
        );
      }),
      takeUntil(this.destroyed)
    ).subscribe({
      next: result => {
        const form = result.form;
        if (!this.formId) void this.router.navigate(['/editor', form.id], { replaceUrl: true });
        this.formId = form.id;
        this.saveState = result.revision === this.revision ? 'All changes saved' : 'Unsaved changes';
        this.changeDetector.markForCheck();
      },
      error: () => { this.saveState = 'Save failed — retrying on next edit'; }
    });

    const id = this.route.snapshot.paramMap.get('id');
    if (id && id !== 'new') {
      this.api.getForm(id).subscribe({
        next: form => {
          this.load(form);
          this.changeDetector.markForCheck();
        },
        error: () => void this.router.navigate(['/'])
      });
    } else {
      this.changed();
    }
  }

  ngOnDestroy(): void {
    this.destroyed.next();
    this.destroyed.complete();
  }

  changed(): void {
    this.revision++;
    this.saveState = 'Unsaved changes';
    this.changes.next();
  }

  drop(event: CdkDragDrop<FormField[], unknown, PaletteItem>): void {
    if (event.previousContainer === event.container) {
      moveItemInArray(this.schema.fields, event.previousIndex, event.currentIndex);
    } else {
      const item = event.item.data as PaletteItem;
      const field = this.newField(item);
      this.schema.fields.splice(event.currentIndex, 0, field);
      this.selectedId = field.id;
    }
    this.changed();
  }

  select(field: FormField): void { this.selectedId = field.id; }

  duplicate(field: FormField, event: Event): void {
    event.stopPropagation();
    const index = this.schema.fields.indexOf(field);
    const id = crypto.randomUUID();
    const copy = { ...field, id, key: `${field.key}_${id.slice(0, 6)}`, label: `${field.label} (copy)`,
      options: field.options?.map(option => ({ ...option })) };
    this.schema.fields.splice(index + 1, 0, copy);
    this.selectedId = copy.id;
    this.changed();
  }

  remove(field: FormField, event: Event): void {
    event.stopPropagation();
    this.schema.fields = this.schema.fields.filter(item => item.id !== field.id);
    if (this.selectedId === field.id) this.selectedId = null;
    this.changed();
  }

  supportsPlaceholder(field: FormField): boolean {
    return ['TEXT', 'TEXTAREA', 'EMAIL', 'NUMBER', 'PHONE', 'URL'].includes(field.type);
  }

  supportsOptions(field: FormField): boolean {
    return ['RADIO', 'CHECKBOX', 'DROPDOWN'].includes(field.type);
  }

  supportsAnswer(field: FormField): boolean { return !['PARAGRAPH', 'DIVIDER'].includes(field.type); }

  optionLines(field: FormField): string { return (field.options ?? []).map(option => option.label).join('\n'); }

  setOptions(field: FormField, text: string): void {
    field.options = text.split('\n').map(option => option.trim()).filter(Boolean)
      .map(label => ({ label, value: label }));
    this.changed();
  }

  normalizeKey(field: FormField): void {
    const normalized = field.key.trim().replace(/[^a-zA-Z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
    field.key = normalized || `field_${field.id.replace(/-/g, '').slice(0, 8)}`;
    if (this.schema.fields.some(item => item !== field && item.key === field.key)) {
      field.key = `${field.key}_${field.id.slice(0, 6)}`;
    }
    this.changed();
  }

  publish(): void {
    if (!this.formId || this.saveState !== 'All changes saved') {
      this.notifications.show('Save the form before publishing.');
      return;
    }
    this.publishing = true;
    this.api.saveForm(this.formId, this.title || 'Untitled form', this.description, this.schema).pipe(
      concatMap(saved => {
        this.formId = saved.id;
        return this.api.publish(saved.id);
      })
    ).subscribe({
      next: form => {
        this.publishing = false;
        this.publicLink = form.publicToken ? this.createPublicLink(form.publicToken) : null;
        this.notifications.show('Form published. Copy the link to share it with customers.');
        this.changeDetector.markForCheck();
      },
      error: () => {
        this.publishing = false;
        this.changeDetector.markForCheck();
      }
    });
  }

  previewSubmit(): void { this.notifications.show('Preview mode: responses are not submitted.'); }

  private newField(item: PaletteItem): FormField {
    const id = crypto.randomUUID();
    const field: FormField = {
      id, key: `${item.type.toLowerCase()}_${id.slice(0, 6)}`,
      type: item.type, label: item.label, required: false
    };
    if (this.supportsOptions(field)) {
      field.options = [{ label: 'Option 1', value: 'Option 1' }, { label: 'Option 2', value: 'Option 2' }];
    }
    return field;
  }

  private load(form: FormDefinition): void {
    this.formId = form.id;
    this.title = form.title;
    this.description = form.description ?? '';
    this.schema = form.schema ?? { fields: [] };
    this.publicLink = form.status === 'PUBLISHED' && form.publicToken
      ? this.createPublicLink(form.publicToken)
      : null;
  }

  copyPublicLink(): void {
    if (!this.publicLink) return;
    navigator.clipboard.writeText(this.publicLink).then(
      () => this.notifications.show('Public link copied to clipboard.'),
      () => window.prompt('Copy this public link to share it:', this.publicLink ?? '')
    );
  }

  private createPublicLink(token: string): string {
    return `${window.location.origin}/public/${encodeURIComponent(token)}`;
  }
}
