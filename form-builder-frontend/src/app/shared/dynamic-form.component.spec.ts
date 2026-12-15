import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DynamicFormComponent } from './dynamic-form.component';

describe('DynamicFormComponent', () => {
  let fixture: ComponentFixture<DynamicFormComponent>;
  let component: DynamicFormComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [DynamicFormComponent] }).compileComponents();
    fixture = TestBed.createComponent(DynamicFormComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('schema', {
      fields: [
        { id: 'name-id', key: 'name', type: 'TEXT', label: 'Full name', required: true },
        { id: 'email-id', key: 'email', type: 'EMAIL', label: 'Email' }
      ]
    });
    fixture.detectChanges();
  });

  it('blocks empty required responses and marks invalid fields touched', () => {
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(component.form.invalid).toBe(true);
    expect(component.form.controls['name']?.touched).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Please complete this field.');
  });

  it('emits answers after all field-level validators pass', () => {
    const submitted = vi.fn();
    component.formSubmitted.subscribe(submitted);
    component.form.setValue({ name: 'Avery', email: 'avery@example.com' });
    component.submit();

    expect(submitted).toHaveBeenCalledWith({ name: 'Avery', email: 'avery@example.com' });
  });
});
