import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdminUsersService } from '../admin-users/admin-users.service';
import { Annees } from './annees';

describe('Annees', () => {
  let component: Annees;
  let fixture: ComponentFixture<Annees>;
  let service: AdminUsersService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Annees],
    }).compileComponents();

    service = TestBed.inject(AdminUsersService);
    fixture = TestBed.createComponent(Annees);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create with years sorted newest first', () => {
    expect(component).toBeTruthy();
    expect(component.annees()[0].id).toBe('2026-2027');
  });

  it('should suggest the next year and prefill dates', () => {
    component.openForm();

    expect(component.formId()).toBe('2027-2028');
    expect(component.formDebut()).toBe('2027-09-01');
    expect(component.formFin()).toBe('2028-07-31');
  });

  it('should create a year and generate its classes automatically', () => {
    component.openForm();
    component.submitForm();

    expect(component.formOpen()).toBe(false);
    expect(service.academicYears().some((year) => year.id === '2027-2028')).toBe(true);

    const classes = service.anneePromoOptionsForYear('2027-2028');
    // X2029 passe en X4, X2030 en X3, X2028 en X5 ; X2027 (X5) a fini ; X2032 entre en X1.
    expect(classes.some((option) => option.promotion === 'X2029' && option.classe === 'X4')).toBe(
      true,
    );
    expect(classes.some((option) => option.promotion === 'X2030' && option.classe === 'X3')).toBe(
      true,
    );
    expect(classes.some((option) => option.promotion === 'X2028' && option.classe === 'X5')).toBe(
      true,
    );
    expect(classes.some((option) => option.promotion === 'X2027')).toBe(false);
    expect(classes.some((option) => option.promotion === 'X2032' && option.classe === 'X1')).toBe(
      true,
    );
  });

  it('should keep a single current year', () => {
    component.openForm(); // enCours coché par défaut
    component.submitForm();

    const enCours = service.academicYears().filter((year) => year.enCours);
    expect(enCours.length).toBe(1);
    expect(enCours[0].id).toBe('2027-2028');

    component.setCurrent('2025-2026');
    const after = service.academicYears().filter((year) => year.enCours);
    expect(after.length).toBe(1);
    expect(after[0].id).toBe('2025-2026');
  });

  it('should reject invalid or duplicate years', () => {
    component.openForm();
    component.formId.set('2027-28');
    component.submitForm();
    expect(component.formError()).toContain('forme');

    component.formId.set('2026-2027');
    component.submitForm();
    expect(component.formError()).toContain('existe déjà');
  });

  it('should expand a year to show its classes', () => {
    component.toggleExpand('2026-2027');
    expect(component.expandedYear()).toBe('2026-2027');
    expect(component.classCount('2026-2027')).toBe(5);

    component.toggleExpand('2026-2027');
    expect(component.expandedYear()).toBeNull();
  });
});
