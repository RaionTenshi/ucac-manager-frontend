# Demandes du frontend au backend : module EVA (évaluations et notes)

2 janvier 2027. Écrit à partir de `docs/api/openapi.json` et du code du backend, commit `90281d4`.

## En bref

| N° | Demande | Exigences | Bloque le frontend ? | État |
|---|---|---|---|---|
| B1 | Dire quels champs des réponses sont toujours présents | QLT-06 | Non | À faire |
| B2 | Dire quand un D vient d'une absence | EVA-14, O5 | Non, mais l'information manque à l'écran | À faire |
| B3 | Compter les résultats annuels qui retourneront « à confirmer » | EVA-12, YEA-09 | Non | À faire |
| B4 | Dire si une évaluation est verrouillée | EVA-02, GEN-08 | Non | À faire |
| B5 | Donner la date de publication des notes | EVA-14 | Non | À faire |
| B6 | Gérer la session « Normale bis » (évaluation de remplacement) | EVA-07, EVA-08 | **Oui, pour cette session seulement** | À faire |

Les noms de champs sont des **propositions**. Le frontend suivra ceux de `openapi.json`.

---

## B1. Les champs toujours présents

**Problème.** Ces objets n'ont pas de liste `required`, et les champs qui peuvent être `null` ne sont pas tous marqués. Le frontend ne peut pas distinguer un champ vide d'une réponse abîmée.

`EvaluationLine`, `EvaluationResponse`, `EvaluationPart`, `SessionNotes`, `ExamSession`, `ImportPreview`, `EvaluationImport`, `LetterChange`, `PersonName`, `ImportHistoryLine`, `ProjectGroup`, `ProjectMember`, `PeerGroupResponse`, `Teammate`, `PeerNoteLine`, `StudentNotes`, `YearNotes`, `EvaluationDetail`, `PartDetail`, `QuestionDetail`, `UnitNotes`, `ModuleNotes`, `ColumnNotes`, `SessionState`, `LetterCell`, `UnitLetter`, `ClassNotes`, `StudentName`.

**Demande.** La même chose que pour les modules PRG et PRS : une liste `required`, et `null` indiqué quand il est possible. Par exemple le coefficient des évaluations de 2023-2024, les noms et le matricule.

## B2. Un D qui vient d'une absence

**Problème.** Un étudiant sans note dans une session normale reçoit D. La vérification de l'import le nomme, mais `GET /me/notes`, `GET /students/{personId}/notes` et `GET /notes` donnent ensuite un D comme les autres. L'étudiant ne peut pas savoir s'il a raté ou s'il a été noté absent.

**Demande.** Un booléen dans `LetterCell`, par exemple `withoutNote`, vrai quand le D a été rempli par l'app.

## B3. Les résultats annuels touchés par un import

**Problème.** Un nouvel import renvoie les résultats annuels déjà confirmés « à confirmer » (YEA-09). La vérification ne le dit pas.

**Demande.** Un nombre dans `ImportPreview`, par exemple `resultsToConfirm`. Il vaut 0 quand aucun résultat n'est touché.

## B4. Une évaluation verrouillée

**Problème.** Le coefficient, « obligatoire » et la suppression sont refusés (`EVALUATION_LOCKED`) après une publication ou un résultat annuel. Le frontend ne le sait qu'après avoir essayé.

**Demande.** Un booléen dans `EvaluationResponse`, par exemple `locked`, avec la même règle que `EvaluationRules.requireUnlocked`.

## B5. La date de publication

**Problème.** L'accueil de l'étudiant et du parent doit montrer les **dernières** notes publiées. Aucune réponse ne donne cette date.

**Demande.** Un champ `publishedAt` dans `SessionState`. Il est `null` tant que les notes sont cachées, et le champ n'existe jamais pour une note cachée à l'étudiant.

## B6. L'évaluation de remplacement (« bis »)

**Besoin, donné par le développeur le 2 janvier 2027.** Une évaluation de la session normale avait une erreur, ou certains étudiants n'ont pas pu composer à cause d'un souci technique. L'école organise « Évaluation A bis ». C'est toujours la session **normale**, pas un rattrapage.

**Problème.** La base prévoit ce cas : `notes.session` a un `numero`, « 1 la session, 2 sa reprise après annulation ». Mais `CatalogueRepository.findSessions` garde seulement le numéro 1, et le plan 06 du backend laisse le numéro 2 hors périmètre. Aujourd'hui :

- si toute la classe recompose, un nouvel import dans la session normale suffit ;
- si seulement quelques étudiants composent, avec d'autres questions, c'est impossible. Un fichier partiel dans la session normale donnerait D à tous les autres.

**Demande.**

1. Proposer la session normale numéro 2 dans `GET /exam-sessions`, avec de quoi la reconnaître, par exemple `number: 2`.
2. Accepter son import. Un étudiant absent de ce fichier **garde sa lettre** de la première session, sans D.
3. Calculer le module avec la lettre de la bis **à la place** de la première, même si elle est plus basse. Le calcul actuel prend la meilleure lettre pour toute session autre que la normale : ce serait la règle du rattrapage. **Règle confirmée par le développeur le 2 janvier 2027.**
4. Un rattrapage se compare ensuite à cette lettre, et la meilleure des deux compte.
5. Garder les deux résultats visibles, et la publication séparée.
6. Garder l'ordre : normale, bis, puis rattrapage. Le numéro 2 du rattrapage et de la conditionnelle peut suivre la même idée.
7. Accepter la bis pour le comportement (Cpt), ou dire qu'elle n'existe pas pour lui.
