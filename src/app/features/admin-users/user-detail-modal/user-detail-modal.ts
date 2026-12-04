import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { AdminUser, StatutProgression } from '../admin-users.model';
import { AdminRolesService } from '../../admin-roles/admin-roles.service';
import { AdminUsersService } from '../admin-users.service';

const FRENCH_MONTHS = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];

const TERMINAL_STATUSES = new Set<StatutProgression>(['Démissionnaire', 'Diplômé']);

@Component({
  imports: [],
  selector: 'app-user-detail-modal',
  styleUrl: './user-detail-modal.scss',
  templateUrl: './user-detail-modal.html',
})
export class UserDetailModal {
  service = inject(AdminUsersService);
  rolesService = inject(AdminRolesService);

  user = input.required<AdminUser>();

  closed = output<void>();
  userRequested = output<number>();
  rolesSaved = output<string[]>();

  name = computed(() => this.service.displayName(this.user()));
  profiles = computed(() => this.service.profilesOf(this.user()));
  effectiveRoles = computed(() => this.service.effectiveRolesOf(this.user()));

  deducedRoles = computed(() => {
    const assigned = this.user().rolesAttribues;
    return this.effectiveRoles().filter((role) => !assigned.includes(role));
  });

  departments = computed(() => this.service.departmentsOf(this.user()));
  parents = computed(() => this.service.parentsOf(this.user()));
  children = computed(() => this.service.childrenOf(this.user()));

  progressionsDesc = computed(() =>
    [...(this.user().etudiant?.progressions ?? [])].sort((a, b) => b.annee.localeCompare(a.annee)),
  );

  entryYear = computed(() => this.service.entryYearOf(this.user()));

  promotionActuelle = computed(() => {
    const option = this.service.anneePromoOf(this.service.latestProgressionOf(this.user()));
    return option ? `${option.promotion} · classe ${option.classe}` : '—';
  });

  situation = computed(() => {
    const latest = this.service.latestProgressionOf(this.user());
    if (!latest) return 'Sans progression';
    return TERMINAL_STATUSES.has(latest.statut) ? latest.statut : 'En formation';
  });

  // ---- Rôles attribués ----

  manualRoleOptions = computed(() => this.rolesService.roleLibelles());
  // « Administrateur » n'est pas attribuable : il gère tout, il est implicite.
  assignableRoleOptions = computed(() =>
    this.manualRoleOptions().filter((role) => role !== 'Administrateur'),
  );
  selectedRoles = signal<Set<string>>(new Set());
  saved = signal(false);

  constructor() {
    effect(() => {
      this.selectedRoles.set(new Set(this.user().rolesAttribues));
      this.saved.set(false);
    });
  }

  unknownAssignedRoles = computed(() =>
    this.user().rolesAttribues.filter((role) => !this.manualRoleOptions().includes(role)),
  );

  isSelected(role: string): boolean {
    return this.selectedRoles().has(role);
  }

  toggle(role: string) {
    this.saved.set(false);
    this.selectedRoles.update((current) => {
      const next = new Set(current);
      if (next.has(role)) next.delete(role);
      else next.add(role);
      return next;
    });
  }

  saveRoles() {
    this.rolesSaved.emit([...this.selectedRoles()]);
    this.saved.set(true);
  }

  removeLink(parentId: number) {
    this.service.removeParentLink(parentId, this.user().id);
  }

  // ---- Affichage ----

  sexeLabel(): string {
    const sexe = this.user().etudiant?.sexe;
    return sexe === 'M' ? 'Masculin' : sexe === 'F' ? 'Féminin' : '—';
  }

  birthLabel(): string {
    const etudiant = this.user().etudiant;
    if (!etudiant?.dateNaissance) return '—';

    const [year, month, day] = etudiant.dateNaissance.split('-').map(Number);
    const formatted = `${day} ${FRENCH_MONTHS[(month ?? 1) - 1] ?? ''} ${year}`.trim();
    return etudiant.lieuNaissance ? `${formatted} à ${etudiant.lieuNaissance}` : formatted;
  }

  phonesLabel(): string {
    return [this.user().telephone1, this.user().telephone2].filter(Boolean).join(' · ') || '—';
  }

  contactLabel(user: AdminUser): string {
    return [user.telephone1, user.email].filter(Boolean).join(' · ') || 'Pas de coordonnées';
  }

  anneePromoLabel(id: string): string {
    return this.service.anneePromoById(id)?.label ?? id;
  }

  promotionOf(anneePromoId: string): string {
    return this.service.anneePromoById(anneePromoId)?.promotion ?? '—';
  }

  classeOf(anneePromoId: string): string {
    return this.service.anneePromoById(anneePromoId)?.classe ?? '—';
  }

  formatDate(value?: string): string {
    return value || '—';
  }

  close() {
    this.closed.emit();
  }
}
