import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SelectField } from './select-field';

describe('SelectField', () => {
  let component: SelectField<string>;
  let fixture: ComponentFixture<SelectField<string>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SelectField],
    }).compileComponents();

    fixture = TestBed.createComponent<SelectField<string>>(SelectField);
    fixture.componentRef.setInput('label', 'UE Name');
    fixture.componentRef.setInput('options', ['UE.2.2. Programmation']);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
