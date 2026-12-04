import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Navbar } from './navbar';

describe('Navbar', () => {
  let component: Navbar;
  let fixture: ComponentFixture<Navbar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Navbar],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Navbar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('le menu est fermé par défaut, s’ouvre et se referme au clic', () => {
    expect(component.menuOpen()).toBe(false);
    component.toggleMenu(new Event('click'));
    expect(component.menuOpen()).toBe(true);
    component.toggleMenu(new Event('click'));
    expect(component.menuOpen()).toBe(false);
  });

  it('affiche l’initiale et les infos de l’utilisateur', () => {
    expect(component.initiale()).toBe('U');
    expect(component.user()?.name).toBe('Utilisateur Démo');
    expect(component.user()?.email).toBe('demo@ucac-icam.local');
  });
});
