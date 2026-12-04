import { Conseil, DecisionConseil, DecisionType, NumeroConseil } from './progression.model';

// Décisions permises à chaque conseil (règle du backend selon le document) :
// conseil 1 (après rattrapage du semestre 1) : alerte seulement ;
// conseil 2 (après rattrapage du semestre 2) : passage, conditionnelle ou redoublement ;
// conseil 3 (après la conditionnelle) : passage ou redoublement.
export const DECISIONS_PAR_CONSEIL: Record<NumeroConseil, DecisionType[]> = {
  1: ['Alerte'],
  2: ['Passage', 'Conditionnelle', 'Redoublement'],
  3: ['Passage', 'Redoublement'],
};

export const CONSEIL_LABELS: Record<NumeroConseil, string> = {
  1: 'Conseil 1 — après le rattrapage du semestre 1',
  2: 'Conseil 2 — après le rattrapage du semestre 2',
  3: 'Conseil 3 — après la conditionnelle',
};

const conseils = (
  startId: number,
  annee: string,
  anneePromoId: string,
  dates: [string, string, string],
): Conseil[] => [
  { id: startId, annee, anneePromoId, numero: 1, dateConseil: dates[0] },
  { id: startId + 1, annee, anneePromoId, numero: 2, dateConseil: dates[1] },
  { id: startId + 2, annee, anneePromoId, numero: 3, dateConseil: dates[2] },
];

export const MOCK_CONSEILS: Conseil[] = [
  ...conseils(1, '2026-2027', '2026-2027-x2029-x3', ['2027-02-12', '2027-07-02', '2027-09-10']),
  ...conseils(4, '2026-2027', '2026-2027-x2030-x2', ['2027-02-12', '2027-07-02', '2027-09-10']),
  ...conseils(7, '2026-2027', '2026-2027-x2027-x5', ['2027-02-11', '2027-07-01', '2027-09-09']),
  ...conseils(10, '2025-2026', '2025-2026-x2029-x2', ['2026-02-10', '2026-07-01', '2026-09-08']),
  ...conseils(13, '2025-2026', '2025-2026-x2027-x4', ['2026-02-10', '2026-07-01', '2026-09-08']),
];

// Décisions déjà saisies : conseil 1 de 2026-2027 est passé, les conseils 2 et 3
// ne sont pas encore tenus pour la plupart des classes.
export const MOCK_DECISIONS: DecisionConseil[] = [
  // Conseil 1 — X2029 · X3 · 2026-2027 (conseil id 1)
  { conseilId: 1, etudiantId: 16, decision: 'Alerte', observation: 'Notes en baisse au S1.' },
  { conseilId: 1, etudiantId: 1, decision: 'Alerte', observation: 'Absences répétées.' },
  // Conseil 1 — X2030 · X2 · 2026-2027 (conseil id 4)
  { conseilId: 4, etudiantId: 14, decision: 'Alerte', observation: 'Découverture du rythme X2.' },
  // Conseils de 2025-2026 — X2029 · X2 (ids 10-12) : tout le monde est passé
  { conseilId: 11, etudiantId: 1, decision: 'Passage' },
  { conseilId: 11, etudiantId: 12, decision: 'Passage' },
  { conseilId: 11, etudiantId: 13, decision: 'Passage' },
  { conseilId: 11, etudiantId: 16, decision: 'Passage', observation: 'Passage de justesse.' },
  { conseilId: 11, etudiantId: 17, decision: 'Passage' },
];
