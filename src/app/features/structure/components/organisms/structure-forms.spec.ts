import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { ApiFailure } from '@core/http/models/api-failure';
import fr from '../../../../../../public/i18n/fr.json';
import { BuildingForm } from './building-form/building-form';
import { ClassForm } from './class-form/class-form';
import { NameForm } from './name-form/name-form';
import { PlacementForm } from './placement-form/placement-form';

describe('structure forms', () => {
  let element: HTMLElement;

  async function render<T>(
    form: Type<T>,
    inputs: Record<string, unknown>,
  ): Promise<ComponentFixture<T>> {
    const fixture = TestBed.createComponent(form);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    return fixture;
  }

  /** La zone de saisie dont le nom affiché commence par ce texte. */
  function field(label: string): HTMLInputElement | HTMLSelectElement {
    const found = [...element.querySelectorAll('label')].find((one) =>
      one.textContent.trim().startsWith(label),
    );
    const control = element.querySelector(`#${found?.htmlFor}`);
    if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement) {
      return control;
    }
    throw new Error(`Champ absent : ${label}`);
  }

  function type(label: string, value: string): void {
    const control = field(label);
    control.value = value;
    control.dispatchEvent(new Event('input', { bubbles: true }));
    control.dispatchEvent(new Event('change', { bubbles: true }));
  }

  async function send(fixture: ComponentFixture<unknown>): Promise<void> {
    element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  function refusal(code: string, message: string): ApiFailure {
    return { code, message, fallbackKey: 'errors.unexpected', requirement: null, details: [] };
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { fr },
          translocoConfig: { availableLangs: ['fr'], defaultLang: 'fr' },
          preloadLangs: true,
        }),
      ],
    });
  });

  it('should refuse an empty name, spaces, and a name that is too long', async () => {
    const fixture = await render(NameForm, { longest: 5 });
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);
    expect(element.textContent).not.toContain(fr.forms.required);
    await send(fixture);
    expect(element.textContent).toContain(fr.forms.required);
    type(fr.structure.fields.name, '   ');
    await send(fixture);
    expect(element.textContent).toContain(fr.forms.required);
    type(fr.structure.fields.name, 'X20311');
    await send(fixture);
    expect(element.textContent).toContain('5 caractères au plus.');
    expect(saved).not.toHaveBeenCalled();
    type(fr.structure.fields.name, ' X31 ');
    await send(fixture);
    expect(saved).toHaveBeenCalledWith('X31');
  });

  it('should show a refused name under the field, and any other refusal below', async () => {
    const fixture = await render(NameForm, { longest: 50, initial: 'X2031' });
    fixture.componentRef.setInput('failure', refusal('NAME_ALREADY_USED', 'Nom déjà pris.'));
    await fixture.whenStable();
    expect(field(fr.structure.fields.name).getAttribute('aria-invalid')).toBe('true');
    expect(element.querySelector('app-rule-notice')).toBeNull();
    fixture.componentRef.setInput('failure', refusal('ITEM_ARCHIVED', 'Élément supprimé.'));
    await fixture.whenStable();
    expect(element.querySelector('app-rule-notice')?.textContent).toContain('Élément supprimé.');
    expect(field(fr.structure.fields.name).value).toBe('X2031');
  });

  it('should create a class, then lock its level', async () => {
    const fixture = await render(ClassForm, {});
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);
    type(fr.structure.fields.name, 'X6');
    type(fr.structure.fields.level, '1.5');
    await send(fixture);
    expect(element.textContent).toContain(fr.forms.integer);
    type(fr.structure.fields.level, '6');
    type(fr.structure.fields.cycle, '2');
    await send(fixture);
    const values = { name: 'X6', level: 6, cycle: 2, hasSpecialties: false };
    expect(saved).toHaveBeenCalledWith(values);
    fixture.componentRef.setInput('initial', values);
    await fixture.whenStable();
    expect(field(fr.structure.fields.level).disabled).toBe(true);
  });

  it('should refuse a position or a radius that cannot exist', async () => {
    const locate = vi.fn().mockRejectedValue(new Error('refusé'));
    const fixture = await render(BuildingForm, { locate });
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);
    type(fr.structure.fields.name, 'Bâtiment A');
    type(fr.structure.fields.latitude, '91');
    type(fr.structure.fields.longitude, '-181');
    type(fr.structure.fields.radius, '0');
    await send(fixture);
    expect(element.textContent).toContain('La valeur doit être au plus 90.');
    expect(element.textContent).toContain('La valeur doit être au moins -180.');
    expect(element.textContent).toContain('La valeur doit être au moins 1.');
    expect(saved).not.toHaveBeenCalled();
  });

  it('should fill the position of the device, only when asked', async () => {
    const locate = vi.fn().mockResolvedValue({ latitude: 4.0510564321, longitude: 9.7678687 });
    const fixture = await render(BuildingForm, { locate });
    const saved = vi.fn();
    const filled = vi.fn();
    fixture.componentInstance.save.subscribe(saved);
    fixture.componentInstance.fill.subscribe(filled);
    expect(locate).not.toHaveBeenCalled();
    element.querySelector<HTMLButtonElement>('button')?.click();
    await fixture.whenStable();
    expect(filled).toHaveBeenCalledTimes(1);
    type(fr.structure.fields.name, 'Bâtiment A');
    type(fr.structure.fields.radius, '40');
    await send(fixture);
    expect(saved).toHaveBeenCalledWith({
      name: 'Bâtiment A',
      latitude: 4.051056,
      longitude: 9.767869,
      signingRadiusMeters: 40,
    });
  });

  it('should say when the position cannot be read', async () => {
    const fixture = await render(BuildingForm, {
      locate: () => Promise.reject(new Error('refusé')),
    });
    element.querySelector<HTMLButtonElement>('button')?.click();
    await fixture.whenStable();
    expect(element.textContent).toContain(fr.structure.position.failed);
  });

  it('should only let the possible classes be chosen, and forget one when the year changes', async () => {
    const year = { startDate: '', endDate: '', startYear: 2026, state: 'OPEN' };
    const fixture = await render(PlacementForm, {
      years: [
        { ...year, id: 12, name: '2026-2027' },
        { ...year, id: 13, name: '2027-2028' },
      ],
      initialYearId: 12,
      options: [
        { id: 1, name: 'X1', obstacle: 'occupied', occupant: 'X2031' },
        { id: 2, name: 'X2', obstacle: null, occupant: '' },
        { id: 3, name: 'X3', obstacle: 'level', occupant: '' },
      ],
    });
    const saved = vi.fn();
    const year13 = vi.fn();
    fixture.componentInstance.save.subscribe(saved);
    fixture.componentInstance.chooseYear.subscribe(year13);
    const options = [...element.querySelectorAll('option')];
    const free = options.filter((one) => !one.disabled).map((one) => one.textContent.trim());
    expect(free).toEqual(['2026-2027', '2027-2028', fr.structure.chooseClass, 'X2']);
    expect(element.textContent).toContain('X1 : déjà occupée par X2031');
    type(fr.structure.fields.class, '2');
    type(fr.structure.fields.year, '13');
    expect(year13).toHaveBeenCalledWith(13);
    await send(fixture);
    expect(saved).not.toHaveBeenCalled();
    type(fr.structure.fields.class, '2');
    await send(fixture);
    expect(saved).toHaveBeenCalledWith({ yearId: 13, classId: 2 });
  });
});
