import { TestBed } from '@angular/core/testing';
import { Parametres } from './parametres';

describe('Parametres', () => {
  it('se crée et expose le nom de l’utilisateur', () => {
    TestBed.configureTestingModule({ imports: [Parametres] });
    const component = TestBed.createComponent(Parametres).componentInstance;
    expect(component).toBeTruthy();
    expect(component.user()?.name).toBe('Utilisateur Démo');
    expect(component.user()?.email).toBe('demo@ucac-icam.local');
  });
});
