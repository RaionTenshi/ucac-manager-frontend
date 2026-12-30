# Demandes du frontend au backend : module STR (structure de l'école)

30 décembre 2026. Écrit à partir de `docs/api/openapi.json` et du code du backend, commit `e5586d7`.

**Vérifié à nouveau le 30 décembre, commit `8100dac` : B1, B2, B3 et B4 sont faites.** Il reste B5, une correction de texte. Les parties B1 à B4 sont gardées pour mémoire.

## En bref

| N° | Demande | Exigences | Bloque le frontend ? | État |
|---|---|---|---|---|
| B1 | Archiver un site, un département, une classe, une promotion, une spécialité, un bâtiment | GEN-01, « terminé quand » de STR | Non | **Fait** |
| B2 | Lire tous les placements d'une année en un seul appel | STR-05 | Non | **Fait** |
| B3 | Corriger un placement fait par erreur | STR-05, GEN-06 | Non | **Fait** |
| B4 | Dire dans `openapi.json` quels champs des réponses sont toujours présents | QLT-06 | Non | **Fait** pour les objets de ce module |
| B5 | Dire « supprimé » et non « archivé » dans les messages montrés à l'utilisateur | GEN-08 | Non | **À faire** |

Les noms d'adresses ci-dessous sont des **propositions**. Le frontend suivra ceux de `openapi.json`.

---

## B5. Le mot « archivé » dans les messages

**Problème.** Pour l'utilisateur, archiver, c'est supprimer : le bouton dit « Supprimer », et l'app ne montre jamais le mot « archivé ». Or le frontend affiche le `message` du serveur tel quel. Quelqu'un qui appuie sur « Supprimer » lirait donc « il ne peut pas être archivé ».

**Demande**, dans `messages.properties` et `messages_en.properties` :

| Code | Texte français proposé | Texte anglais proposé |
|---|---|---|
| `ITEM_IN_USE` | Cet élément est encore utilisé : il ne peut pas être supprimé. | This item is still used: it cannot be deleted. |
| `ITEM_ARCHIVED` | Cet élément est supprimé. | This item is deleted. |

Le même mot apparaît dans d'autres messages, utiles aux modules suivants : `ROLE_ARCHIVED`, `MODULE_IN_A_UNIT`, `UNIT_IN_PROGRAMME`, `CATALOGUE_ITEM_ARCHIVED`, `ACTIVITY_HAS_SESSIONS_TO_COME`, `ACTIVITY_ARCHIVED`, `EVALUATION_LOCKED`, `EVALUATION_ARCHIVED`. Les codes eux-mêmes ne changent pas.

---

## B1. Archiver les éléments de la structure

**Problème.** GEN-01 demande que rien ne soit effacé, mais qu'un élément puisse être archivé. Aucun des six éléments de la structure n'a d'appel pour cela.

**Déjà connu de votre côté.** `STILL_TO_DO.md` le note en attente de la base (D34). Le SQL nécessaire est dans `DATABASE_FINAL_REQUEST.md`, parties 1 (actions d'audit) et 3 (noms libérés par un élément archivé). **Cette demande dépend donc d'une nouvelle sauvegarde de la base.** Seul le site peut être archivé dès aujourd'hui, mais vous avez prévu de faire les six ensemble.

**Appels proposés**, sur le modèle de `POST /equipment/{id}/archive` :

| Élément | Appel |
|---|---|
| Site | `POST /api/v1/sites/{id}/archive` |
| Bâtiment | `POST /api/v1/sites/{siteId}/buildings/{buildingId}/archive` |
| Département | `POST /api/v1/departments/{id}/archive` |
| Classe | `POST /api/v1/departments/{departmentId}/classes/{classId}/archive` |
| Promotion | `POST /api/v1/departments/{departmentId}/promotions/{promotionId}/archive` |
| Spécialité | `POST /api/v1/specialties/{id}/archive` |

**Comportement attendu**

1. L'élément archivé disparaît des listes (`GET` de liste) et des choix.
2. Les années passées restent lisibles : `GET` d'un élément par son identifiant répond encore, avec un champ qui dit qu'il est archivé, par exemple `archivedAt` (vide s'il est actif). Le frontend affiche alors « Supprimé ».
3. Son nom peut être repris par un nouvel élément.
4. L'auteur et la date sont gardés (GEN-01, AUD-01).
5. Un refus utilise `ErrorResponse`, avec un `code` précis et, dans `details`, les éléments qui bloquent (GEN-08).

**À décider par vous** : la spécification ne dit pas quand l'archivage doit être refusé. Voici une proposition :

| Élément | Refusé si |
|---|---|
| Site | Il a encore des bâtiments actifs, ou des étudiants inscrits dans une année prévue ou ouverte |
| Département | Il a encore des classes ou des promotions actives |
| Classe, promotion | Elle est placée dans une année prévue ou ouverte |
| Spécialité | Des étudiants la suivent, ou le programme l'utilise, dans une année prévue ou ouverte |
| Bâtiment | Une session à venir l'utilise |

**Droit** : la base contient déjà `REFERENTIEL.SUPPRIMER` (« Supprimer une valeur non utilisée »), donné aujourd'hui au seul administrateur. Merci de confirmer que c'est bien lui qui sera demandé, et avec quelle portée.

**Vérification** : créer un département, une classe et une promotion, les archiver, puis vérifier que les listes ne les montrent plus, qu'une année passée reste lisible, et que le même nom peut être recréé.

---

## B2. Tous les placements d'une année en un seul appel

**Problème.** La vue d'ensemble montre la promotion de chaque classe. Aujourd'hui, seul `GET /promotions/{promotionId}/placements` existe : il faut un appel par promotion, soit 14 aujourd'hui et un de plus chaque année.

**Appel proposé** : `GET /api/v1/academic-years/{id}/placements`, avec un filtre facultatif `departmentId`.

**Réponse attendue** : une liste de `PlacementResponse`, sans changement. Exemple pour l'année 12 (2026-2027) :

```json
[
  { "id": 1699, "promotionId": 10, "classId": 5, "academicYearId": 12 },
  { "id": 1703, "promotionId": 11, "classId": 4, "academicYearId": 12 }
]
```

**Comportement attendu**

- Droit `REFERENTIEL.VOIR`, comme l'appel existant.
- Même règle de visibilité : une année prévue répond 404 à qui ne la prépare pas (YEA-03).
- Une année sans placement répond une liste vide.
- L'appel existant reste : la page d'une promotion s'en sert pour son historique.

---

## B3. Corriger un placement fait par erreur

**Problème.** `PUT /promotions/{promotionId}/placements/{academicYearId}` crée un placement, mais refuse de le changer : `PLACEMENT_ALREADY_EXISTS`. Une promotion placée dans la mauvaise classe y reste pour toujours, et la classe reste occupée. Comme tous ses placements doivent se suivre, une erreur sur le premier fausse aussi les années suivantes.

**La spécification ne tranche pas.** GEN-06 dit que l'on prépare les placements d'une année prévue, sans dire si on peut les corriger. **Une décision est donc nécessaire avant de coder.**

**Proposition**

- Autoriser le changement de classe, ou le retrait du placement, **seulement si** l'année est prévue ou ouverte et que rien n'en dépend : aucun étudiant inscrit, aucun programme, aucun groupe, aucune activité.
- Sinon, refuser avec un code précis, et dire dans `details` ce qui bloque.
- Garder l'ancienne valeur dans le journal d'audit.
- Dire dans la description de l'appel quel choix a été fait : le même `PUT` qui remplace, ou un appel séparé.

**En attendant**, le frontend demande une confirmation qui prévient que le placement ne pourra pas être changé.

---

## B4. Champs toujours présents dans les réponses

**Problème.** Dans `openapi.json`, les objets reçus (`SiteResponse`, `SchoolClassResponse`, `MeResponse`, etc.) n'ont pas de liste `required`. On ne peut pas savoir quels champs peuvent être vides. Le frontend vérifie chaque réponse : il doit donc deviner.

**Demande** : ajouter `required` pour les champs toujours remplis, et marquer ceux qui peuvent être vides. En premier : `MeResponse` (surtout `email` et `language`), `Grant`, `ErrorResponse`, `ErrorDetail`, `AcademicYearResponse`, et les réponses de la structure.

**En attendant**, le frontend considère comme obligatoires tous les champs de la structure. Il accepte que `targetId`, `requirement`, `details` et `field` soient absents ou vides.

---

## Quand c'est prêt

Merci de mettre à jour `docs/api/openapi.json` et de nous dire quel commit contient chaque demande. Si une nouvelle sauvegarde de la base est nécessaire, merci de la transmettre à part, jamais dans Git.
