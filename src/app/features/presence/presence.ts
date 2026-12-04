import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Auth } from '../../core/auth/auth';
import { HasPermission } from '../../shared/directives/has-permission.directive';
import { AdminUsersService } from '../admin-users/admin-users.service';
import {
  OccurrenceDraft,
  PresenceRow,
  PresenceStatut,
  SessionDraft,
  SessionPresence,
  SessionStatut,
} from './presence.model';
import { COURS_OPTIONS } from './presence.data';
import { PresenceService } from './presence.service';

type Tab = 'sessions' | 'registre';
type SessionFilter = 'all' | SessionStatut;
type PresenceFilter = 'all' | PresenceStatut | 'unmarked';

const SESSION_FILTER_LABELS: Record<string, string> = {
  all: 'Toutes',
  open: 'Ouvertes',
  scheduled: 'Planifiées',
  closed: 'Fermées',
};

const PRESENCE_FILTER_LABELS: Record<string, string> = {
  all: 'Tous',
  Present: 'Présent',
  Late: 'Retard',
  Absent: 'Absent',
  unmarked: 'Non marqué',
};

const STATUT_LABELS: Record<string, string> = {
  open: 'Ouverte',
  scheduled: 'Planifiée',
  closed: 'Fermée',
};

const EMPTY_DRAFT: SessionDraft = {
  type: 'normale',
  cours: '',
  anneePromoId: '',
  date: '',
  heureDebut: '08:00',
  heureFin: '10:00',
};

@Component({
  imports: [FormsModule, HasPermission],
  selector: 'app-presence',
  styleUrl: './presence.scss',
  templateUrl: './presence.html',
})
export class Presence {
  service = inject(PresenceService);
  private usersService = inject(AdminUsersService);
  private auth = inject(Auth);

  canCreate = this.auth.can('attendance', 'create');
  canUpdate = this.auth.can('attendance', 'update');
  canDelete = this.auth.can('attendance', 'delete');

  tab = signal<Tab>('sessions');
  sessionFilterLabels = SESSION_FILTER_LABELS;
  presenceFilterLabels = PRESENCE_FILTER_LABELS;
  statutLabels = STATUT_LABELS;

  // ---- Onglet Sessions ----

  sessionSearch = signal('');
  sessionFilter = signal<SessionFilter>('all');

  filteredSessions = computed(() => {
    const terme = this.sessionSearch().trim().toLowerCase();
    return this.service
      .sessions()
      .filter((session) => {
        if (this.sessionFilter() !== 'all' && session.statut !== this.sessionFilter()) return false;
        if (!terme) return true;
        const classe = this.classeLabel(session).toLowerCase();
        return session.cours.toLowerCase().includes(terme) || classe.includes(terme);
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.heureDebut.localeCompare(a.heureDebut));
  });

  sessionCount(filter: SessionFilter): number {
    if (filter === 'all') return this.service.sessions().length;
    return this.service.sessions().filter((session) => session.statut === filter).length;
  }

  sessionsOfStatut(statut: SessionStatut): SessionPresence[] {
    return this.filteredSessions().filter((session) => session.statut === statut);
  }

  formatDate(session: SessionPresence): string {
    const date = new Date(session.date + 'T00:00:00');
    const formatee = date.toLocaleDateString('fr-FR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    return formatee + ' · ' + session.heureDebut + ' – ' + session.heureFin;
  }

  classeLabel(session: SessionPresence): string {
    return (
      this.usersService.anneePromoOptions().find((o) => o.id === session.anneePromoId)?.label ??
      session.anneePromoId
    );
  }

  attendanceRate(session: SessionPresence): number {
    const { presents, total } = this.service.attendanceCount(session);
    return total === 0 ? 0 : Math.round((presents / total) * 100);
  }

  ringStyle(session: SessionPresence): string {
    const rate = this.attendanceRate(session);
    return `conic-gradient(var(--color-primary) ${rate * 3.6}deg, #e5d5d5 0deg)`;
  }

  cycleAction(session: SessionPresence): { label: string; next: SessionStatut; icon: string } {
    if (session.statut === 'open') return { label: 'Fermer', next: 'closed', icon: 'lock' };
    if (session.statut === 'scheduled') return { label: 'Ouvrir', next: 'open', icon: 'lock_open' };
    return { label: 'Rouvrir', next: 'open', icon: 'restart_alt' };
  }

  applyCycle(session: SessionPresence) {
    this.service.setSessionStatut(session.id, this.cycleAction(session).next);
  }

  viewAttendance(session: SessionPresence) {
    this.filterSessionId.set(session.id);
    this.tab.set('registre');
  }

  // ---- Modale création/édition ----

  modalOpen = signal(false);
  editingSession = signal<SessionPresence | null>(null);
  draft = signal<SessionDraft>({ ...EMPTY_DRAFT });
  modalError = signal('');

  anneePromoOptions = computed(() =>
    [...this.usersService.anneePromoOptions()].sort((a, b) => b.label.localeCompare(a.label)),
  );

  coursOptions = COURS_OPTIONS;

  setType(type: 'normale' | 'aecr') {
    this.updateDraft('type', type);
    if (type === 'normale') {
      this.occurrences.set([]);
    }
  }

  selectedPromotion = signal('');
  occurrences = signal<OccurrenceDraft[]>([]);
  confirmation = signal<SessionPresence[] | null>(null);

  classesOfPromotion = computed(() => {
    if (!this.selectedPromotion()) return [];
    return this.anneePromoOptions().filter(
      (option) => option.promotion === this.selectedPromotion(),
    );
  });

  setPromotion(promotion: string) {
    this.selectedPromotion.set(promotion);
    this.updateDraft('anneePromoId', '');
  }

  setOccurrenceCount(count: number) {
    const actuelles = this.occurrences();
    const supplementaires = count - 1;
    if (supplementaires <= 0) {
      this.occurrences.set([]);
      return;
    }
    const lignes: OccurrenceDraft[] = [];
    for (let i = 0; i < supplementaires; i++) {
      lignes.push(actuelles[i] ?? { date: '', heureDebut: '08:00', heureFin: '10:00' });
    }
    this.occurrences.set(lignes);
  }

  updateOccurrence(index: number, key: keyof OccurrenceDraft, value: string) {
    this.occurrences.update((occurrences) =>
      occurrences.map((occurrence, i) =>
        i === index ? { ...occurrence, [key]: value } : occurrence,
      ),
    );
  }

  openCreate() {
    this.editingSession.set(null);
    this.draft.set({ ...EMPTY_DRAFT, code: this.service.suggestCode() });
    this.selectedPromotion.set('');
    this.occurrences.set([]);
    this.modalError.set('');
    this.modalOpen.set(true);
  }

  openEdit(session: SessionPresence) {
    this.editingSession.set(session);
    this.draft.set({
      type: session.type,
      cours: session.type === 'aecr' ? '' : session.cours,
      anneePromoId: session.anneePromoId,
      date: session.date,
      heureDebut: session.heureDebut,
      heureFin: session.heureFin,
      code: session.code,
    });
    const option = this.usersService.anneePromoOptions().find((o) => o.id === session.anneePromoId);
    this.selectedPromotion.set(option?.promotion ?? '');
    this.occurrences.set([]);
    this.modalError.set('');
    this.modalOpen.set(true);
  }

  closeModal() {
    this.modalOpen.set(false);
  }

  updateDraft<K extends keyof SessionDraft>(key: K, value: SessionDraft[K]) {
    this.draft.update((draft) => ({ ...draft, [key]: value }));
  }

  saveSession() {
    const erreur = this.service.validateDraft(this.draft());
    if (erreur) {
      this.modalError.set(erreur);
      return;
    }
    const editing = this.editingSession();
    if (editing) {
      this.service.updateSession(editing.id, this.draft());
      this.modalOpen.set(false);
      return;
    }
    const toutes: OccurrenceDraft[] = [
      {
        date: this.draft().date,
        heureDebut: this.draft().heureDebut,
        heureFin: this.draft().heureFin,
      },
      ...this.occurrences(),
    ];
    for (const occurrence of toutes) {
      const erreurOccurrence = this.service.validateOccurrence(occurrence);
      if (erreurOccurrence) {
        this.modalError.set(erreurOccurrence);
        return;
      }
    }
    const creees = this.service.createSessionSeries(this.draft(), toutes);
    if (!creees) {
      this.modalError.set('Création impossible.');
      return;
    }
    this.modalOpen.set(false);
    this.confirmation.set(creees);
  }

  confirmDelete = signal<SessionPresence | null>(null);

  deleteSession() {
    const session = this.confirmDelete();
    if (session) this.service.deleteSession(session.id);
    this.confirmDelete.set(null);
  }

  // ---- Onglet Registre ----

  registerSearch = signal('');
  filterPromotion = signal('all');
  filterAnnee = signal('all');
  filterSessionId = signal<number | 'all'>('all');
  filterDateFrom = signal('');
  filterDateTo = signal('');
  presenceFilter = signal<PresenceFilter>('all');

  promotions = computed(() => [
    ...new Set(this.usersService.anneePromoOptions().map((o) => o.promotion)),
  ]);

  annees = computed(() => this.usersService.academicYears().map((year) => year.id));

  sessionOptions = computed(() =>
    [...this.service.sessions()].sort((a, b) => b.date.localeCompare(a.date)),
  );

  register = computed(() => this.service.buildRegister());

  filteredRegister = computed(() => {
    const terme = this.registerSearch().trim().toLowerCase();
    const sessionId = this.filterSessionId();
    return this.register().filter((row) => {
      if (sessionId !== 'all' && row.session.id !== sessionId) return false;
      if (this.filterAnnee() !== 'all' && !row.session.anneePromoId.startsWith(this.filterAnnee()))
        return false;
      if (this.filterPromotion() !== 'all') {
        const option = this.usersService
          .anneePromoOptions()
          .find((o) => o.id === row.session.anneePromoId);
        if (option?.promotion !== this.filterPromotion()) return false;
      }
      if (this.filterDateFrom() && row.session.date < this.filterDateFrom()) return false;
      if (this.filterDateTo() && row.session.date > this.filterDateTo()) return false;
      if (!this.rowMatchesPresenceFilter(row)) return false;
      if (!terme) return true;
      return `${row.etudiantPrenom} ${row.etudiantNom}`.toLowerCase().includes(terme);
    });
  });

  private rowMatchesPresenceFilter(row: PresenceRow): boolean {
    const filter = this.presenceFilter();
    if (filter === 'all') return true;
    if (filter === 'unmarked') return row.statut === null;
    return row.statut === filter;
  }

  presenceCount(filter: PresenceFilter): number {
    if (filter === 'all') return this.register().length;
    return this.register().filter((row) => {
      if (filter === 'unmarked') return row.statut === null;
      return row.statut === filter;
    }).length;
  }

  markAs(row: PresenceRow, value: string) {
    const statut = value === '' ? null : (value as PresenceStatut);
    this.service.markAs(row.session.id, row.etudiantId, statut);
  }

  exportCsv() {
    const lignes = [
      'Etudiant;Session;Classe;Date;Marque a;Statut',
      ...this.filteredRegister().map((row) =>
        [
          `${row.etudiantPrenom} ${row.etudiantNom}`,
          row.session.cours,
          this.classeLabel(row.session),
          row.session.date,
          row.markedAt ?? '-',
          row.statut ?? 'Non marqué',
        ].join(';'),
      ),
    ];
    const blob = new Blob(['﻿' + lignes.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = 'presences.csv';
    lien.click();
    URL.revokeObjectURL(url);
  }
}
