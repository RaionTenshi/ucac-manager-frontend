import { StatutProgression } from '../admin-users/admin-users.model';

export type DecisionType = 'Alerte' | 'Passage' | 'Conditionnelle' | 'Redoublement';

export type NumeroConseil = 1 | 2 | 3;

export interface Conseil {
  id: number;
  annee: string;
  anneePromoId: string;
  numero: NumeroConseil;
  dateConseil: string;
}

export interface DecisionConseil {
  conseilId: number;
  etudiantId: number;
  decision: DecisionType;
  observation?: string;
}

export interface ClotureProposal {
  etudiantId: number;
  nom: string;
  matricule: string;
  classeLabel: string;
  derniereDecision?: DecisionType;
  statutPropose: StatutProgression;
}

export interface RentreeProposal {
  etudiantId: number;
  nom: string;
  matricule: string;
  depuisLabel: string;
  versAnneePromoId: string;
  versLabel: string;
  motif: 'Promu' | 'Redouble';
}
