# Demandes du frontend au backend : module PRS (séances et présence)

1er janvier 2027. Écrit à partir de `docs/api/openapi.json` et du code du backend, commit `5b856bc`.

## En bref

| N° | Demande | Exigences | Bloque le frontend ? | État |
|---|---|---|---|---|
| B1 | Dire quels champs des réponses sont toujours présents | QLT-06 | Non | En attente |
| B2 | Donner à un étudiant ses propres signatures d'une séance | PRS-13 | Non, mais l'information manque à l'écran | En attente |
| B3 | Fermer une signature avant l'heure | PRS-02, O2 | Non | En attente |
| B4 | Donner le nombre de présents dans les listes de séances | PRS-13 | Non | En attente |
| B5 | Donner le titre anglais des modules dans les rapports | PRS-13 | Non | En attente |

Les noms d'adresses et de champs sont des **propositions**. Le frontend suivra ceux de `openapi.json`.

---

## B1. Les champs toujours présents

**Problème.** Ces 14 objets n'ont pas de liste `required`, et les champs qui peuvent être `null` ne sont pas marqués. Le frontend ne peut pas distinguer un champ vide d'une réponse abîmée.

`PresenceSheet`, `OpenedSignature`, `StudentPresence`, `SignatureMark`, `SignatureToSign`, `SignedSignature`, `SessionToCheck`, `StudentPresenceReport`, `PresenceTotals`, `PresenceRecord`, `PresenceSummaryLine`, `StudentWeeks`, `PresenceWeek`, `StaffHours`.

**Demande.** La même chose que pour le module PRG. D'après le code, peuvent être `null` : `status`, `suggested`, `justification`, `signedAt`, `rate`, `moduleTitle`, et peut-être les noms et le matricule.

## B2. Les signatures d'un étudiant

**Problème.** `GET /me/signatures` ne donne que les signatures ouvertes en ce moment. `GET /me/presence` ne donne que le statut final. Un étudiant ne peut donc pas vérifier qu'il a bien fait la première signature, ni voir à quelle heure. La feuille de présence lui est fermée, et c'est normal.

**Demande.** Une lecture pour l'étudiant, ses parents et le personnel qui a `PRESENCE.VOIR` sur lui, par exemple `GET /students/{personId}/sessions/{sessionId}/presence` :

- `signatures` : pour chacune, `number`, `hours`, `opened`, `status`, `signedAt`, `positionChecked` ;
- `status` : le statut final, ou `null`.

**Attention.** Ne rien donner sur les autres étudiants, ni le motif d'une justification.

## B3. Fermer une signature

**Problème.** Une signature ouverte reste ouverte jusqu'à `closesAt`. Le point O2 de la spécification dit que l'enseignant **ouvre et ferme** chaque signature, et la maquette a un bouton « Close ». Sans cela, un étudiant parti peut encore signer pendant la durée choisie.

**Demande.** `POST /sessions/{sessionId}/signatures/{number}/close`, pour un intervenant de la séance, qui met `closesAt` à maintenant. Fermer deux fois ne change rien.

**À décider de votre côté.** La base accepte-t-elle de modifier `signature_ouverture.ferme_le` ? Les heures créditées ne doivent pas changer.

## B4. Le nombre de présents par séance

**Problème.** La maquette montre « 2 / 4 étudiants présents » sur chaque carte de séance. Il faudrait aujourd'hui lire une feuille complète par carte, avec les noms, pour n'afficher que deux nombres.

**Demande.** Dans `GET /activities/{activityId}/sessions`, un champ `presence` avec `expected`, `present`, `late`, `absent` et `justified`. Il vaut `null` si rien n'est enregistré, ou si le lecteur n'a pas le droit de voir la présence de cette séance.

## B5. Le titre anglais des modules

**Problème.** `PresenceRecord.moduleTitle`, et `PresenceSummaryLine.name` avec `by=MODULE`, n'existent qu'en français. Les séances donnent déjà `moduleTitle` et `moduleTitleEn`.

**Demande.** Ajouter `moduleTitleEn` au premier et `nameEn` au second. `null` quand il manque.

## Une remarque, rien d'urgent

La décision du 27 décembre sur PRS-09 (un étudiant Présent n'a que les heures des signatures ouvertes) n'est pas encore écrite dans la spécification. C'est noté dans le plan du frontend, question Q4.
