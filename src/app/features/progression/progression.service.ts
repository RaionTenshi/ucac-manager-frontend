import { Injectable, computed, inject, signal } from '@angular/core';
import { AdminUser, StatutProgression } from '../admin-users/admin-users.model';
import { AdminUsersService } from '../admin-users/admin-users.service';
import { DECISIONS_PAR_CONSEIL, MOCK_CONSEILS, MOCK_DECISIONS } from './progression.data';
import {
  ClotureProposal,
  Conseil,
  DecisionConseil,
  DecisionType,
  RentreeProposal,
} from './progression.model';

@Injectable({ providedIn: 'root' })
export class ProgressionService {
  private usersService = inject(AdminUsersService);

  readonly conseils = signal<Conseil[]>([...MOCK_CONSEILS]);
  readonly decisions = signal<DecisionConseil[]>([...MOCK_DECISIONS]);

  // ---- Conseils ----

  conseilsOf(annee: string, anneePromoId: string): Conseil[] {
    return this.conseils()
      .filter((conseil) => conseil.annee === annee && conseil.anneePromoId === anneePromoId)
      .sort((a, b) => a.numero - b.numero);
  }

  decisionsOf(conseilId: number): DecisionConseil[] {
    return this.decisions().filter((decision) => decision.conseilId === conseilId);
  }

  decisionOf(conseilId: number, etudiantId: number): DecisionConseil | undefined {
    return this.decisions().find(
      (decision) => decision.conseilId === conseilId && decision.etudiantId === etudiantId,
    );
  }

  decisionsPermises(conseil: Conseil): DecisionType[] {
    return DECISIONS_PAR_CONSEIL[conseil.numero];
  }

  /**
   * Enregistre ou retire la décision d'un étudiant à un conseil.
   * `decision` null = l'étudiant n'est pas concerné (ligne retirée).
   * Retourne false si la décision n'est pas permise à ce conseil.
   */
  saveDecision(
    conseilId: number,
    etudiantId: number,
    decision: DecisionType | null,
    observation?: string,
  ): boolean {
    const conseil = this.conseils().find((item) => item.id === conseilId);
    if (!conseil) return false;
    if (decision && !this.decisionsPermises(conseil).includes(decision)) return false;

    this.decisions.update((decisions) => {
      const rest = decisions.filter(
        (item) => !(item.conseilId === conseilId && item.etudiantId === etudiantId),
      );
      if (!decision) return rest;
      return [
        ...rest,
        { conseilId, etudiantId, decision, observation: observation?.trim() || undefined },
      ];
    });
    return true;
  }

  // ---- Étudiants d'une classe ----

  studentsOfClass(annee: string, anneePromoId: string): AdminUser[] {
    return this.usersService
      .users()
      .filter((user) =>
        user.etudiant?.progressions.some(
          (progression) => progression.annee === annee && progression.anneePromoId === anneePromoId,
        ),
      )
      .sort((a, b) =>
        this.usersService.displayName(a).localeCompare(this.usersService.displayName(b), 'fr'),
      );
  }

  /** Dernière décision de l'année pour un étudiant : le conseil le plus tardif l'emporte. */
  derniereDecision(etudiantId: number, annee: string): DecisionConseil | undefined {
    const conseilsAnnee = new Map(
      this.conseils()
        .filter((conseil) => conseil.annee === annee)
        .map((conseil) => [conseil.id, conseil] as const),
    );

    return this.decisions()
      .filter(
        (decision) => decision.etudiantId === etudiantId && conseilsAnnee.has(decision.conseilId),
      )
      .sort(
        (a, b) => conseilsAnnee.get(b.conseilId)!.numero - conseilsAnnee.get(a.conseilId)!.numero,
      )
      .at(0);
  }

  // ---- Niveaux et promotions ----

  niveauOf(classe: string): number {
    const match = classe.match(/\d+/);
    return match ? parseInt(match[0], 10) : 0;
  }

  promotionSuivante(promotion: string): string {
    return promotion.replace(/\d+/, (year) => String(parseInt(year, 10) + 1));
  }

  /** Statut final calculé depuis la dernière décision de l'année (règle du document). */
  statutCalcule(decision: DecisionType | undefined, classe: string): StatutProgression {
    if (decision === 'Redoublement') return 'Redouble';
    // Passage, conditionnelle résolue ou absence de décision : promotion.
    return this.niveauOf(classe) >= 5 ? 'Diplômé' : 'Promu';
  }

  // ---- Clôture d'année ----

  proposalsCloture = computed(() => new Map<string, ClotureProposal[]>());

  buildProposalsCloture(annee: string): ClotureProposal[] {
    const proposals: ClotureProposal[] = [];

    for (const user of this.usersService.users()) {
      const ligne = user.etudiant?.progressions.find(
        (progression) => progression.annee === annee && progression.statut === 'En cours',
      );
      if (!user.etudiant || !ligne) continue;

      const option = this.usersService.anneePromoById(ligne.anneePromoId);
      if (!option) continue;

      const decision = this.derniereDecision(user.id, annee);
      proposals.push({
        etudiantId: user.id,
        nom: this.usersService.displayName(user),
        matricule: user.etudiant.matricule,
        classeLabel: `${option.promotion} · ${option.classe}`,
        derniereDecision: decision?.decision,
        statutPropose: this.statutCalcule(decision?.decision, option.classe),
      });
    }

    return proposals.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  }

  /** Applique la clôture : passe chaque ligne « En cours » au statut choisi. */
  cloturer(annee: string, choix: Map<number, StatutProgression>) {
    for (const [etudiantId, statut] of choix) {
      this.usersService.setProgressionStatut(etudiantId, annee, statut);
    }
  }

  // ---- Rentrée ----

  /**
   * Étudiants dont la dernière ligne est Promu/Redouble avant l'année cible,
   * sans ligne sur l'année cible : la rentrée leur crée une ligne « En cours ».
   * Promu → niveau suivant, même promotion. Redouble → même niveau, promotion suivante.
   */
  buildProposalsRentree(anneeCible: string): RentreeProposal[] {
    const proposals: RentreeProposal[] = [];

    for (const user of this.usersService.users()) {
      if (!user.etudiant || this.usersService.hasExited(user)) continue;

      const latest = this.usersService.latestProgressionOf(user);
      if (!latest || latest.annee >= anneeCible) continue;
      if (latest.statut !== 'Promu' && latest.statut !== 'Redouble') continue;
      if (user.etudiant.progressions.some((progression) => progression.annee === anneeCible)) {
        continue;
      }

      const option = this.usersService.anneePromoById(latest.anneePromoId);
      if (!option) continue;

      const promotion =
        latest.statut === 'Promu' ? option.promotion : this.promotionSuivante(option.promotion);
      const niveauCible =
        latest.statut === 'Promu' ? this.niveauOf(option.classe) + 1 : this.niveauOf(option.classe);
      const cible = this.usersService
        .anneePromoOptions()
        .find(
          (item) =>
            item.annee === anneeCible &&
            item.promotion === promotion &&
            this.niveauOf(item.classe) === niveauCible &&
            item.classe.replace(/\d+/, '') === option.classe.replace(/\d+/, ''),
        );
      if (!cible || niveauCible > 5) continue;

      proposals.push({
        etudiantId: user.id,
        nom: this.usersService.displayName(user),
        matricule: user.etudiant.matricule,
        depuisLabel: `${option.promotion} · ${option.classe} · ${latest.annee}`,
        versAnneePromoId: cible.id,
        versLabel: `${cible.promotion} · ${cible.classe}`,
        motif: latest.statut,
      });
    }

    return proposals.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  }

  /** Crée les lignes « En cours » de la rentrée. Retourne le nombre de lignes créées. */
  rentree(anneeCible: string, proposals: RentreeProposal[]): number {
    let created = 0;
    for (const proposal of proposals) {
      const before = this.usersService.users().find((user) => user.id === proposal.etudiantId);
      const count = before?.etudiant?.progressions.length ?? 0;

      this.usersService.addProgression(proposal.etudiantId, {
        anneePromoId: proposal.versAnneePromoId,
        annee: anneeCible,
        statut: 'En cours',
      });

      const after = this.usersService.users().find((user) => user.id === proposal.etudiantId);
      if ((after?.etudiant?.progressions.length ?? 0) > count) created++;
    }
    return created;
  }

  classeLabelOf(anneePromoId: string): string {
    const option = this.usersService.anneePromoById(anneePromoId);
    return option ? `${option.promotion} · ${option.classe}` : anneePromoId;
  }
}
