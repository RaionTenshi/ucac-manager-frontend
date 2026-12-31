# Demandes du frontend au backend : module YEA (années scolaires et parcours)

31 décembre 2026. Écrit à partir de `docs/api/openapi.json` et du code du backend, commit `9bb858f`.

**Vérifié le 31 décembre, commit `c504701` : B1, B2 et B3 sont faites. B4 est laissée telle quelle**, décision prise côté backend. Le texte des demandes est gardé pour mémoire.

## En bref

| N° | Demande | Exigences | Bloque le frontend ? | État |
|---|---|---|---|---|
| B1 | Dire, sur chaque ligne, si le résultat est à confirmer | YEA-09 | Non, mais certains ne verront pas l'information | **Fait** |
| B2 | Donner les nombres par promotion et par résultat | YEA-07, YEA-08 | Non | **Fait** |
| B3 | Dire quels champs des réponses sont toujours présents | QLT-06 | Non | **Fait** |
| B4 | Ne pas compter une classe archivée pour dire si un résultat est possible | YEA-07, GEN-01 | Non, aucun cas aujourd'hui | **Laissé tel quel** |

Les noms d'adresses et de champs sont des **propositions**. Le frontend suivra ceux de `openapi.json`.

## Ce que le backend a répondu

- **B1** : champ `toConfirm` dans `ProgressionResponse`, et filtre `?toConfirm=true` sur la liste de l'année. Toujours `false` pour un étudiant ou un parent, et le filtre ne leur donne rien.
- **B2** : `GET /academic-years/{yearId}/result-counts`. La réponse contient aussi `promotionName` et `className`. Un résultat que personne n'a est absent : il vaut 0.
- **B3** : les huit objets ont leur liste `required`, et les champs qui peuvent être `null` sont marqués.
- **B4** : la limite est confirmée et acceptée. Changer seulement le code, sans le trigger, serait pire : l'année ne pourrait plus se fermer. Le changement à faire un jour est écrit dans `docs/plans/15-frontend-years/PLAN.md` du backend, section B4.

---

## B1. Le résultat « à confirmer » sur chaque ligne

**Problème.** Après un nouvel import de notes, un résultat déjà décidé doit être confirmé (YEA-09). Cette information n'existe que dans `GET /academic-years/{id}/closing-check`, qui demande `ANNEE.OUVRIR_CLOTURER`. Or la personne qui confirme a `PROGRESSION.MODIFIER_STATUT`. Elle ne peut donc pas savoir quels étudiants attendent.

**Demande**, dans `ProgressionResponse` :

- `toConfirm` : vrai si des notes ont été importées après la décision.

Un filtre `toConfirm=true` sur `GET /academic-years/{yearId}/progressions` serait utile aussi.

**Attention** : `GET /students/{personId}/progressions` rend le même objet à l'étudiant et à ses parents. Ce champ ne les concerne pas : il faut l'enlever pour eux, ou le laisser à `false`.

## B2. Les nombres par promotion et par résultat

**Problème.** Pour savoir où en est chaque promotion, l'app doit lire toutes les lignes de l'année : 354 aujourd'hui, soit 4 appels de 100, avec des noms dont elle n'a pas besoin.

**Demande.** Un appel qui compte, avec le droit `PROGRESSION.VOIR` et la même portée que la liste. Par exemple `GET /academic-years/{yearId}/result-counts` :

```json
[{ "promotionId": 14, "result": "ENROLLED", "count": 110 }]
```

## B3. Les champs toujours présents

**Problème.** Huit objets n'ont pas de liste `required` dans `openapi.json` : `ClosingCheck`, `ClosingResponse`, `PreparationCheck`, `PreparationResult`, `MissingEnrolment`, `BlockingStudent`, `UnpublishedEvaluation` et `TrainingPath`. L'app ne sait pas ce qui peut manquer.

**Demande.** Les marquer comme les autres, et dire que ces champs peuvent être `null` :

- `ClosingResponse.prepared`, quand l'année suivante n'existe pas (vu dans `YearClosingService.close`) ;
- `UnpublishedEvaluation.sessionName`, déjà écrit dans sa description ;
- `lastName` et `firstName` de `BlockingStudent` et `MissingEnrolment`, si la base peut les avoir vides, comme dans `LineStudent`.

## B4. Une classe archivée compte encore

**Constat, lu dans le code et pas essayé.** `ResultRepository.findNextLevel` cherche une classe de niveau supérieur sans regarder `desactive_le`. Le trigger `progression.exiger_chaine` fait pareil. Mais `progression.preparer_annee` ignore les classes archivées.

**Exemple.** Si X5 était archivée, un étudiant de X4 ne pourrait pas être « diplômé », car une classe plus haute existe encore. Il pourrait être « admis », mais n'aurait jamais de place à la rentrée.

**Demande.** Ne compter que les classes non archivées, dans le code et dans le trigger. Aujourd'hui, aucune classe n'est archivée.
