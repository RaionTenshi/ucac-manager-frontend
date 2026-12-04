import { Component, computed, inject, signal } from '@angular/core';
import { Auth } from '../../core/auth/auth';
import { HasPermission } from '../../shared/directives/has-permission.directive';
import { AdminUsersService } from '../admin-users/admin-users.service';

@Component({
  imports: [HasPermission],
  selector: 'app-annees',
  styleUrl: './annees.scss',
  templateUrl: './annees.html',
})
export class Annees {
  service = inject(AdminUsersService);
  private auth = inject(Auth);

  canCreate = this.auth.can('annees', 'create');
  canUpdate = this.auth.can('annees', 'update');

  annees = computed(() =>
    [...this.service.academicYears()].sort((a, b) => b.id.localeCompare(a.id)),
  );

  expandedYear = signal<string | null>(null);

  // ---- Formulaire de création ----

  formOpen = signal(false);
  formId = signal('');
  formDebut = signal('');
  formFin = signal('');
  formEnCours = signal(false);
  formError = signal('');

  nextYearSuggestion = computed(() => {
    const last = this.annees()[0]?.id;
    if (!last) return '';
    const [debut, fin] = last.split('-').map(Number);
    if (Number.isNaN(debut) || Number.isNaN(fin)) return '';
    return `${debut + 1}-${fin + 1}`;
  });

  openForm() {
    const suggestion = this.nextYearSuggestion();
    this.formId.set(suggestion);
    if (suggestion) {
      const debut = parseInt(suggestion.split('-')[0], 10);
      this.formDebut.set(`${debut}-09-01`);
      this.formFin.set(`${debut + 1}-07-31`);
    } else {
      this.formDebut.set('');
      this.formFin.set('');
    }
    this.formEnCours.set(true);
    this.formError.set('');
    this.formOpen.set(true);
  }

  closeForm() {
    this.formOpen.set(false);
  }

  submitForm() {
    const id = this.formId().trim();
    const debut = this.formDebut();
    const fin = this.formFin();

    if (!/^\d{4}-\d{4}$/.test(id)) {
      this.formError.set('Le nom doit avoir la forme 2027-2028.');
      return;
    }
    if (!debut || !fin || fin <= debut) {
      this.formError.set('La date de fin doit être après la date de début.');
      return;
    }
    if (this.service.academicYears().some((year) => year.id === id)) {
      this.formError.set('Cette année existe déjà.');
      return;
    }

    this.service.createAcademicYear({ id, debut, fin, enCours: this.formEnCours() });
    this.formOpen.set(false);
    this.expandedYear.set(id);
  }

  // ---- Actions ----

  setCurrent(id: string) {
    this.service.setCurrentAcademicYear(id);
  }

  toggleExpand(id: string) {
    this.expandedYear.set(this.expandedYear() === id ? null : id);
  }

  classesOf(anneeId: string) {
    return this.service
      .anneePromoOptionsForYear(anneeId)
      .sort((a, b) => a.promotion.localeCompare(b.promotion, 'fr'));
  }

  classCount(anneeId: string): number {
    return this.service.anneePromoOptionsForYear(anneeId).length;
  }
}
