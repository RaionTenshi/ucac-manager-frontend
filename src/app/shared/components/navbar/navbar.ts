import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../../core/auth/auth';
import { Layout } from '../../util/layout';

@Component({
  imports: [RouterLink],
  selector: 'app-navbar',
  styleUrl: './navbar.scss',
  templateUrl: './navbar.html',
})
export class Navbar {
  layout = inject(Layout);
  private auth = inject(Auth);

  menuOpen = signal(false);

  user = this.auth.user;

  initiale = computed(() => {
    const nom = this.user()?.name?.trim();
    return nom ? nom.charAt(0).toUpperCase() : '?';
  });

  toggleMenu(event: Event) {
    event.stopPropagation();
    this.menuOpen.update((open) => !open);
  }

  closeMenu() {
    this.menuOpen.set(false);
  }

  @HostListener('document:click')
  onDocumentClick() {
    this.closeMenu();
  }
}
