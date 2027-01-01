# Demandes du frontend au backend : module PRG (programme, activités, emploi du temps, groupes)

31 décembre 2026. Écrit à partir de `docs/api/openapi.json` et du code du backend, commit `c504701`.

**Vérifié le même jour, commit `5b856bc` : B1 à B4 sont faites, B5 est faite en partie, B6 reste sans code**, décision prise côté backend. Le texte des demandes est gardé pour mémoire.

## En bref

| N° | Demande | Exigences | Bloque le frontend ? | État |
|---|---|---|---|---|
| B1 | Dire quels champs des réponses sont toujours présents | QLT-06 | Non | **Fait** |
| B2 | Laisser un étudiant et ses parents lire une séance qui les concerne | PRG-15, NOT-03 | **Oui, pour ouvrir une notification de séance** | **Fait** |
| B3 | Séparer les informations d'un conflit d'horaire | PRG-10, GEN-08 | Non | **Fait** |
| B4 | Enregistrer les membres de plusieurs groupes en une fois | PRG-16, PRG-17, GEN-09 | Non | **Fait** |
| B5 | Dire si une UE du programme est une ancienne version | PRG-02, PRG-04 | Non | **Fait en partie** |
| B6 | Donner la liste des intervenants à qui planifie | PRG-08, PRG-11 | Non aujourd'hui | **Pas de code** |

Les noms d'adresses et de champs sont des **propositions**. Le frontend suivra ceux de `openapi.json`.

## Ce que le backend a répondu

- **B1** : les 22 réponses ont leur liste `required`, et les champs qui peuvent être `null` sont marqués.
- **B2** : `GET /sessions/{id}` répond à l'étudiant qui participe et à ses parents, sans le motif. 404 pour les autres, pour une année en préparation, pour une sortie sans budget accordé, et après un départ ou un changement de groupe. L'activité et ses participants leur restent fermés.
- **B3** : les quatre champs sont dans `details[].overlap`. `field` et `message` ne changent pas.
- **B4** : `PUT /placements/{placementId}/groups/members`, avec `{ "groups": [{ "groupId", "studentIds" }] }`. Un groupe qui n'est pas envoyé ne change pas. Un étudiant ne quitte toujours pas un groupe qui a déjà eu une séance.
- **B5** : `archived` dans `ProgrammeUnit`. Pas de `nextUnitId` : la base ne garde aucun lien entre deux versions. `archived` est normal pour une année passée.
- **B6** : qui reçoit `SESSION.CREER` doit aussi recevoir `PERSONNEL.VOIR` sur toute l'école. C'est noté dans leur `STILL_TO_DO.md`.

## Deux petites remarques, rien d'urgent

- **Le message de `SESSION_TIME_TAKEN`** dit « L'activité a déjà une séance, **peut-être annulée** ». Or `findTakenStarts` ignore les séances annulées, et `openapi.json` dit la même chose. Les mots « peut-être annulée » sont à enlever, et « perhaps cancelled » dans le texte anglais.
- **`Session.cancelled`** est le seul champ de `Session` absent de la liste `required`. Le frontend lit `state` : cela ne le gêne pas.

---

## B1. Les champs toujours présents

**Problème.** Dans `openapi.json`, ces réponses n'ont pas de liste `required`, et rien ne dit quels champs peuvent être `null` : `CourseModule`, `TeachingUnit`, `ProgrammeUnit`, `ProgrammeLine`, `ProgrammeSpecialty`, `ActivityType`, `Activity`, `ActivityClass`, `ActivityModule`, `ActivityItem`, `ActivityHours`, `Participant`, `Session`, `SessionActivity`, `SessionBuilding`, `SessionCancellation`, `Host`, `PlannedSignature`, `PrositGroup`, `GroupMember`, `GroupUnit`, `SessionOverlap`.

**Demande.** La même chose que B3 du module YEA : la liste `required`, et `null` marqué là où il est possible.

## B2. Lire une séance quand on y participe

**Problème.** Un étudiant reçoit « Séance déplacée », avec la cible `SESSION` et un numéro. Or `GET /sessions/{id}` passe par `ActivityAccess.requireView` : il faut `ENSEIGNEMENT.VOIR_PLANNING` dans sa portée, ou être intervenant. **L'étudiant reçoit donc 404 pour sa propre séance**, alors que la même séance est dans `GET /me/timetable`. Il ne peut pas non plus la chercher, car il ne connaît pas sa date.

**Demande.** Accepter aussi `GET /sessions/{id}` pour :

- un étudiant qui participe à la séance ;
- un parent dont l'enfant y participe.

Avec les mêmes limites que l'emploi du temps : pas de motif d'annulation (`withoutReason()`), et une année en préparation reste introuvable.

**À vérifier** : un étudiant qui a reçu le message puis changé de groupe ne participe plus. Un 404 est alors correct.

## B3. Un conflit d'horaire en champs séparés

**Problème.** Pour `SESSION_OVERLAP`, le détail est une phrase construite dans `OverlapChecker.describe` : « Anglais, 2027-01-12T08:00+01:00 - 2027-01-12T10:00+01:00, X1 ». Les dates ne sont pas lisibles pour l'utilisateur. Le frontend doit découper la phrase, ce qui casse si un nom contient une virgule.

**Demande.** Dans le détail de l'erreur, les champs de `SessionOverlap` : `otherActivity`, `otherStart`, `otherEnd`, `who`. Garder `field`, qui dit quelle séance de l'envoi est en faute.

Les autres refus donnent aussi une date brute dans leur message (`HOST_MISSING`, `DATE_OUTSIDE_YEAR`, `ACTIVITY_HAS_SESSIONS_TO_COME`...). Pour eux, `field` suffit, ou une date seule que l'app sait lire.

## B4. Répartir une classe en une seule fois

**Problème.** `PUT /groups/{id}/members` remplace un groupe à la fois. Déplacer un étudiant de A vers B demande deux envois : l'enlever de A, puis l'ajouter à B. L'ordre inverse est refusé (`ALREADY_IN_A_GROUP`). Si le second envoi échoue, l'étudiant n'a plus de groupe.

**Demande.** Par exemple `PUT /placements/{placementId}/groups/members`, avec une liste `{ groupId, studentIds }`. Tout est enregistré, ou rien, avec les mêmes règles.

## B5. Savoir qu'une UE du programme est dépassée

**Problème.** Quand une UE reçoit une nouvelle version, les programmes gardent l'ancienne (PRG-02), et on peut la remplacer (PRG-04). Mais `ProgrammeUnit` ne dit pas que son UE est rangée, ni quelle est la suivante. Le frontend devrait lire chaque UE une par une, puis chercher par numéro. Or 11 numéros sont en double parmi les UE actives.

**Demande**, dans `ProgrammeUnit` :

- `archived` : vrai si l'UE n'est plus la version en vigueur ;
- `nextUnitId`, si la base peut le savoir. Sinon, `archived` suffit.

## B6. Choisir un intervenant

**Problème.** Pour planifier, il faut `SESSION.CREER`, qui peut être limité à une promotion. Pour choisir un intervenant, la seule liste est `GET /staff`, qui demande `PERSONNEL.VOIR` sur toute l'école. Un pilote qui pourrait planifier pour sa promotion ne pourrait donc choisir personne. **Aujourd'hui, seul l'Administrateur planifie, et il a les deux droits.**

**Deux solutions, au choix du backend :**

1. Une liste légère, par exemple `GET /hosts?date=2027-01-12&query=` : numéro, nom et prénom de ceux qui ont un contrat ce jour-là. Permission : `SESSION.CREER`. Elle éviterait aussi les refus `HOST_WITHOUT_CONTRACT`.
2. Ne rien changer, et décider que les deux droits se donnent ensemble. Le frontend le dira à l'utilisateur.
