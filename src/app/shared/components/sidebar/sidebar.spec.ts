import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Sidebar } from './sidebar';

describe('Sidebar', () => {
  let component: Sidebar;
  let fixture: ComponentFixture<Sidebar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Sidebar],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Sidebar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should expose notes and administration groups to the wildcard mock user', () => {
    const notes = component.visibleMenu().find((item) => item.label === 'Notes');
    const administration = component.visibleMenu().find((item) => item.label === 'Administration');

    expect(notes?.children?.length).toBe(4);
    expect(administration?.children?.length).toBe(2);
  });
});
