# Demandes du frontend au backend : module USR (personnes et contrats)

30 décembre 2026. Écrit à partir de `docs/api/openapi.json` et du code du backend, commit `8100dac`.

**Vérifié le 30 décembre, commit `1445e55` : les demandes B1 à B7 sont faites.** B8 est faite aussi, commit `9bb858f`. Le texte ci-dessous est gardé pour mémoire.

## En bref

| N° | Demande | Exigences | Bloque le frontend ? | État |
|---|---|---|---|---|
| B1 | Lire les enfants d'un parent | USR-12, USR-01 | Oui, pour la fiche d'un parent | **Fait** |
| B2 | Créer un membre du personnel et son premier contrat en un seul appel | USR-06 | Non, mais laisse un risque | **Fait** |
| B3 | Décrire les séances qui empêchent la fin d'un contrat, et vérifier le cas des séances annulées | USR-09 | Non | **Fait** |
| B4 | Ajouter la promotion et la classe à la liste des étudiants | USR-04 | Non | **Fait** |
| B5 | Ajouter le type et la fin du contrat à la liste du personnel | USR-06 | Non | **Fait** |
| B6 | Ajouter les situations à la liste des personnes | USR-03 | Non | **Fait** |
| B7 | Dire quels champs des réponses sont toujours présents | QLT-06 | Non | **Fait** |
| B8 | Lister seulement les anciens étudiants | Confort, aucune règle | Non, facultatif | **Fait** |

Les noms d'adresses et de champs sont des **propositions**. Le frontend suivra ceux de `openapi.json`.

La demande B5 du module STR (dire « supprimé » et non « archivé ») est faite aussi.

---

## B1. Les enfants d'un parent

**Problème.** `GET /students/{id}/parents` va de l'étudiant vers ses parents. L'inverse n'existe pas : `GET /me/children` ne répond qu'au parent connecté. Sur la fiche d'un parent, on ne peut donc pas dire de qui il est le parent.

**Demande.** `GET /persons/{personId}/children?includeEnded=`

- Droit : `ETUDIANT.VOIR`. Seulement les étudiants que l'utilisateur a le droit de voir.
- Réponse : liste de `studentId`, `firstName`, `lastName`, `matricule`, `kind`, `mainContact`, `active`.
- 404 si la personne n'existe pas ou n'est pas visible.

## B2. Une personne et son premier contrat ensemble

**Problème.** Il faut appeler `POST /persons`, puis `POST /persons/{id}/contracts`. Si le second échoue, la personne existe sans contrat : elle n'est ni étudiante, ni membre du personnel, et n'apparaît pas dans `GET /staff`. Or USR-06 veut au moins un contrat par membre du personnel. `POST /students` règle déjà le même problème pour les étudiants.

**Demande.** `POST /staff?confirmDuplicate=`

- Droit : `PERSONNEL.CREER` (toute l'école).
- Corps : `personId` **ou** `person` (comme `StudentRequest`), et `contract` (un `ContractRequest`).
- Une seule transaction : si le contrat est refusé, la personne n'est pas créée.
- Mêmes erreurs que les deux appels actuels, dont `PERSON_PROBABLE_DUPLICATE`.

## B3. Les séances qui bloquent la fin d'un contrat

**Problème.** `BlockingSessionResponse` donne `id`, `day` et `plannedHours`. La personne qui doit réaffecter lit « 12 janvier, 4 h », sans savoir de quoi il s'agit. Appeler `GET /sessions/{id}` pour chacune ferait beaucoup d'appels.

**Demande.** Ajouter `activityName`, `start`, `end` et `state` à `BlockingSessionResponse`.

**Question.** D'après `BlockingSessionRepository`, une séance **annulée** bloque aussi la fin du contrat. Peut-on encore changer l'intervenant d'une séance annulée ? Sinon, un contrat pourrait ne jamais pouvoir se terminer. Si c'est le cas, une séance annulée ne devrait pas bloquer.

**Réponse du backend** : une séance annulée ou non tenue ne bloque plus.

## B4. La liste des étudiants

**Problème.** `StudentSummaryResponse` contient `personId`, `firstName`, `lastName`, `matricule`. Deux étudiants au nom proche ne se distinguent pas, et afficher la promotion demanderait un appel par ligne.

**Demande.** Ajouter, pour l'année ouverte : `promotionId`, `promotionName`, `className`, `result`. Valeur `null` si l'étudiant n'y est pas inscrit.

## B5. La liste du personnel

**Demande.** Ajouter à `StaffMemberResponse` le contrat qui donne `contractState` : `contractType` (`PERMANENT`, `VACATAIRE`) et `contractEndDate` (`null` s'il n'y en a pas). Un filtre `contractType=` serait aussi utile.

## B6. La liste des personnes

**Demande.** Ajouter `situations` (`STUDENT`, `STAFF`, `PARENT`) à `PersonSummaryResponse`, comme dans `PersonResponse`. Cela aide surtout à choisir la bonne personne quand on ajoute un parent, car beaucoup n'ont ni date de naissance ni email.

## B7. Les champs toujours présents

**Problème.** Comme pour la demande B4 du module STR, `openapi.json` ne donne pas de liste `required` pour les réponses de ce module. Le frontend ne peut pas distinguer un champ absent par erreur d'une valeur inconnue, et ce module a beaucoup de vraies valeurs inconnues.

**Demande.** Ajouter `required`, et le type `null` quand la valeur peut manquer, pour : `PersonResponse`, `PersonSummaryResponse`, `StudentResponse`, `StudentSummaryResponse`, `StudentToCompleteResponse`, `StudentImportResponse`, `ProgressionResponse` et ses objets, `StaffMemberResponse`, `ContractResponse`, `VacataireTermsResponse`, `EndingContractResponse`, `BlockingSessionResponse`, `ContractToCompleteResponse`, `ParentLinkResponse`, `QualificationResponse`, `PersonExpertiseResponse`, `ExpertiseAreaResponse`, `NationalityResponse`, `VacataireCategoryResponse`.

Champs qui peuvent être `null`, d'après les données actuelles : `birthDate`, `primaryEmail`, `matricule`, `startDate`, `endDate`, `categoryId`, `outsidePosition`, `hourlyRate`.

## B8. Lister seulement les anciens étudiants (facultatif)

**Problème.** `GET /students?current=true` donne les étudiants actuels, et sans `current`, tous. Rien ne donne seulement les anciens. L'annuaire montre donc leur nombre, mais on ne peut pas appuyer dessus pour voir la liste.

**Demande.** Un filtre `former=true`, qui ne donne que les étudiants sans place dans l'année ouverte. (`current=false` ne peut pas servir : c'est déjà la valeur par défaut, qui donne tout le monde.) Rien n'est bloqué en attendant.

**Réponse du backend** : `GET /students?former=true`. Ce sont les étudiants qui ont été dans une année ouverte, et qui n'étudient pas maintenant. Un nouveau, inscrit seulement dans l'année en préparation, n'est ni actuel ni ancien.
