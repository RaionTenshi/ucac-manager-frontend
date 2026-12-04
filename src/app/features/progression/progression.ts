import { Component, computed, inject, signal } from '@angular/core';
import { Auth } from '../../core/auth/auth';
import { HasPermission } from '../../shared/directives/has-permission.directive';
import { AdminUsersService } from '../admin-users/admin-users.service';
import { StatutProgression } from '../admin-users/admin-users.model';
import { CONSEIL_LABELS, DECISIONS_PAR_CONSEIL } from './progression.data';
import { ClotureProposal, DecisionType, RentreeProposal } from './progression.model';
import { ProgressionService } from './progression.service';

type Tab = 'vue' | 'conseils' | 'cloture' | 'rentree';

const STATUTS_CLOTURE: StatutProgression[] = ['Promu', 'Redouble', 'Démissionnaire', 'Diplômé'];

@Component({
  imports: [HasPermission],
  selector: 'app-progression',
  styleUrl: './progression.scss',
  templateUrl: './progression.html',
})
export class Progression {
  service = inject(ProgressionService);
  private usersService = inject(AdminUsersService);
  private auth = inject(Auth);

  canUpdate = this.auth.can('progression', 'update');

  tab = signal<Tab>('vue');

  constructor() {
    this.setAnnee(this.selectedAnnee());
    this.loadCloture();
    this.loadRentree();
  }

  academicYears = computed(() =>
    [...this.usersService.academicYears()].sort((a, b) => b.id.localeCompare(a.id)),
  );
  anneePromoOptions = this.usersService.anneePromoOptions;
  conseilLabels = CONSEIL_LABELS;
  statutsCloture = STATUTS_CLOTURE;

  // ---- Sélecteurs partagés (vue + conseils) ----

  selectedAnnee = signal(this.academicYears()[0]?.id ?? '');
  selectedAnneePromoId = signal('');

  anneePromoOfYear = computed(() =>
    this.anneePromoOptions().filter((option) => option.annee === this.selectedAnnee()),
  );

  setAnnee(annee: string) {
    this.selectedAnnee.set(annee);
    const first = this.anneePromoOfYear()[0];
    this.selectedAnneePromoId.set(first?.id ?? '');
    this.selectedConseilId.set(null);
  }

  setAnneePromo(id: string) {
    this.selectedAnneePromoId.set(id);
    this.selectedConseilId.set(null);
  }

  // ---- Onglet Vue par classe ----

  studentsOfClass = computed(() =>
    this.service.studentsOfClass(this.selectedAnnee(), this.selectedAnneePromoId()),
  );

  statutOf(userId: number): StatutProgression | '—' {
    const user = this.studentsOfClass().find((item) => item.id === userId);
    const ligne = user?.etudiant?.progressions.find(
      (progression) =>
        progression.annee === this.selectedAnnee() &&
        progression.anneePromoId === this.selectedAnneePromoId(),
    );
    return ligne?.statut ?? '—';
  }

  decisionLabelOf(userId: number): string {
    return this.service.derniereDecision(userId, this.selectedAnnee())?.decision ?? '—';
  }

  matriculeOf(userId: number): string {
    return this.studentsOfClass().find((item) => item.id === userId)?.etudiant?.matricule ?? '—';
  }

  // ---- Onglet Conseils ----

  selectedConseilId = signal<number | null>(null);
  decisionDrafts = signal(new Map<number, { decision: DecisionType | ''; observation: string }>());
  conseilSaved = signal(false);

  conseilsOfClass = computed(() =>
    this.service.conseilsOf(this.selectedAnnee(), this.selectedAnneePromoId()),
  );

  selectedConseil = computed(
    () => this.conseilsOfClass().find((conseil) => conseil.id === this.selectedConseilId()) ?? null,
  );

  decisionsPermises = computed(() => {
    const conseil = this.selectedConseil();
    return conseil ? DECISIONS_PAR_CONSEIL[conseil.numero] : [];
  });

  selectConseil(id: number) {
    this.selectedConseilId.set(id);
    this.conseilSaved.set(false);

    // Pré-remplit le brouillon avec les décisions déjà saisies.
    const drafts = new Map<number, { decision: DecisionType | ''; observation: string }>();
    for (const student of this.studentsOfClass()) {
      const existing = this.service.decisionOf(id, student.id);
      drafts.set(student.id, {
        decision: existing?.decision ?? '',
        observation: existing?.observation ?? '',
      });
    }
    this.decisionDrafts.set(drafts);
  }

  draftOf(userId: number): { decision: DecisionType | ''; observation: string } {
    return this.decisionDrafts().get(userId) ?? { decision: '', observation: '' };
  }

  setDraftDecision(userId: number, value: string) {
    this.conseilSaved.set(false);
    this.decisionDrafts.update((drafts) => {
      const next = new Map(drafts);
      const current = next.get(userId) ?? { decision: '' as const, observation: '' };
      next.set(userId, { ...current, decision: value as DecisionType | '' });
      return next;
    });
  }

  setDraftObservation(userId: number, value: string) {
    this.conseilSaved.set(false);
    this.decisionDrafts.update((drafts) => {
      const next = new Map(drafts);
      const current = next.get(userId) ?? { decision: '' as const, observation: '' };
      next.set(userId, { ...current, observation: value });
      return next;
    });
  }

  saveConseil() {
    const conseil = this.selectedConseil();
    if (!conseil) return;

    for (const [etudiantId, draft] of this.decisionDrafts()) {
      this.service.saveDecision(
        conseil.id,
        etudiantId,
        draft.decision === '' ? null : draft.decision,
        draft.observation,
      );
    }
    this.conseilSaved.set(true);
  }

  // ---- Onglet Clôture ----

  clotureAnnee = signal(this.academicYears()[0]?.id ?? '');
  clotureProposals = signal<ClotureProposal[]>([]);
  clotureChoices = signal(new Map<number, StatutProgression>());
  clotureDone = signal<number | null>(null);

  loadCloture() {
    const proposals = this.service.buildProposalsCloture(this.clotureAnnee());
    this.clotureProposals.set(proposals);
    this.clotureChoices.set(
      new Map(proposals.map((item) => [item.etudiantId, item.statutPropose])),
    );
    this.clotureDone.set(null);
  }

  setClotureChoice(etudiantId: number, statut: string) {
    this.clotureChoices.update((choices) => {
      const next = new Map(choices);
      next.set(etudiantId, statut as StatutProgression);
      return next;
    });
  }

  choiceOf(etudiantId: number): StatutProgression {
    return this.clotureChoices().get(etudiantId) ?? 'Promu';
  }

  appliquerCloture() {
    this.service.cloturer(this.clotureAnnee(), this.clotureChoices());
    this.clotureDone.set(this.clotureChoices().size);
    this.clotureProposals.set([]);
    this.clotureChoices.set(new Map());
  }

  // ---- Onglet Rentrée ----

  rentreeAnnee = signal(this.academicYears()[0]?.id ?? '');
  rentreeProposals = signal<RentreeProposal[]>([]);
  rentreeDone = signal<number | null>(null);

  loadRentree() {
    this.rentreeProposals.set(this.service.buildProposalsRentree(this.rentreeAnnee()));
    this.rentreeDone.set(null);
  }

  appliquerRentree() {
    const created = this.service.rentree(this.rentreeAnnee(), this.rentreeProposals());
    this.rentreeDone.set(created);
    this.rentreeProposals.set([]);
  }

  setTab(tab: Tab) {
    this.tab.set(tab);
  }
}
