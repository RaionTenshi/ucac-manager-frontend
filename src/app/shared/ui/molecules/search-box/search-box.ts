import { Component, DestroyRef, inject, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import { Icon } from '../../atoms/icon/icon';

/** Le temps d'arrêt entre deux lettres. Sans lui, chaque lettre ferait un appel au serveur. */
export const SEARCH_DELAY_MS = 300;

let lastSearchNumber = 0;

/** Une grande zone de recherche. Elle prévient quand l'utilisateur s'arrête de taper. */
@Component({
  selector: 'app-search-box',
  imports: [Icon],
  templateUrl: './search-box.html',
  host: { class: 'relative block' },
})
export class SearchBox {
  /** Nom de la zone pour un lecteur d'écran. */
  readonly label = input.required<string>();
  readonly placeholder = input('');
  readonly value = input('');

  /** Ce que l'utilisateur cherche. « search » est déjà le nom d'un événement du navigateur. */
  readonly find = output<string>();

  protected readonly inputId = `search-${++lastSearchNumber}`;
  private readonly typed = new Subject<string>();

  constructor() {
    this.typed
      .pipe(
        debounceTime(SEARCH_DELAY_MS),
        distinctUntilChanged(),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((text) => this.find.emit(text.trim()));
  }

  protected type(text: string): void {
    this.typed.next(text);
  }
}
