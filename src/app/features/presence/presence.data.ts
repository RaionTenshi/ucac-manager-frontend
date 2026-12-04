import { MarquagePresence, SessionPresence } from './presence.model';

export const COURS_OPTIONS: string[] = [
  'Programmation',
  'Réseaux',
  'Cybersécurité',
  'Base de données',
  'Mathématiques',
  'Systèmes embarqués',
  'Anglais technique',
  'Gestion de projet',
];

const X3 = '2026-2027-x2029-x3';
const X2 = '2026-2027-x2030-x2';

export const MOCK_SESSIONS: SessionPresence[] = [
  {
    id: 1,
    type: 'normale',
    anneePromoId: X3,
    cours: 'Programmation',
    date: '2026-11-12',
    heureDebut: '08:00',
    heureFin: '10:00',
    statut: 'open',
    code: '12345',
  },
  {
    id: 2,
    type: 'normale',
    anneePromoId: X3,
    cours: 'Cybersécurité',
    date: '2026-11-13',
    heureDebut: '10:15',
    heureFin: '12:15',
    statut: 'scheduled',
    code: '54321',
  },
  {
    id: 3,
    type: 'normale',
    anneePromoId: X3,
    cours: 'Programmation',
    date: '2026-11-10',
    heureDebut: '08:00',
    heureFin: '10:00',
    statut: 'closed',
    code: '11111',
  },
  {
    id: 4,
    type: 'normale',
    anneePromoId: X2,
    cours: 'Réseaux',
    date: '2026-11-09',
    heureDebut: '14:00',
    heureFin: '16:00',
    statut: 'closed',
    code: '22222',
  },
  {
    id: 5,
    type: 'aecr',
    anneePromoId: X3,
    cours: 'AECR',
    date: '2026-11-12',
    heureDebut: '13:00',
    heureFin: '17:00',
    statut: 'open',
    code: '33333',
  },
  {
    id: 6,
    type: 'aecr',
    anneePromoId: X3,
    cours: 'AECR',
    date: '2026-11-19',
    heureDebut: '13:00',
    heureFin: '17:00',
    statut: 'scheduled',
    code: '44444',
  },
];

// Étudiants de X2029 · X3 : 1 Jean Mballa, 12 Clara Etaman, 13 Steve Bekono, 16 Brice Fotso
export const MOCK_MARQUAGES: MarquagePresence[] = [
  { sessionId: 1, etudiantId: 1, statut: 'Present', markedAt: '08:03' },
  { sessionId: 1, etudiantId: 12, statut: 'Late', markedAt: '08:24' },
  { sessionId: 3, etudiantId: 1, statut: 'Present', markedAt: '07:58' },
  { sessionId: 3, etudiantId: 12, statut: 'Present', markedAt: '08:01' },
  { sessionId: 3, etudiantId: 13, statut: 'Present', markedAt: '08:02' },
  { sessionId: 3, etudiantId: 16, statut: 'Late', markedAt: '08:31' },
  { sessionId: 4, etudiantId: 6, statut: 'Present', markedAt: '14:02' },
  { sessionId: 4, etudiantId: 14, statut: 'Absent', markedAt: '14:05' },
  { sessionId: 5, etudiantId: 1, statut: 'Present', markedAt: '13:04' },
  { sessionId: 5, etudiantId: 13, statut: 'Present', markedAt: '13:02' },
  { sessionId: 5, etudiantId: 16, statut: 'Absent', markedAt: '13:10' },
];
