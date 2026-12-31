# Demandes du frontend au backend : module ACC (comptes, rôles et droits)

30 décembre 2026. Écrit à partir de `docs/api/openapi.json` et du code du backend, commit `1445e55`.

**Vérifié le 30 décembre, commit `9bb858f` : les cinq demandes sont faites.** Le texte ci-dessous est gardé pour mémoire.

## En bref

| N° | Demande | Exigences | Bloque le frontend ? | État |
|---|---|---|---|---|
| B1 | Dire, pour chaque droit, les portées utiles et s'il est utilisé | ACC-06, ACC-08 | Non, mais laisse un risque | **Fait** |
| B2 | Trouver le compte d'une personne | ACC-04 | Non | **Fait** |
| B3 | Dire si un rôle est bloqué faute de contrat | ACC-14 | Non | **Fait** |
| B4 | Chercher un compte avec `ROLE.AFFECTER` | ACC-09 | Non, sauf pour un rôle qui n'aurait que ce droit | **Fait** |
| B5 | Dire quels champs des réponses sont toujours présents | QLT-06 | Non | **Fait** |

Les noms d'adresses et de champs sont des **propositions**. Le frontend suivra ceux de `openapi.json`.

---

## B1. Les portées utiles de chaque droit

**Problème.** `PUT /roles/{id}/permissions` accepte n'importe quelle portée. Or beaucoup d'actions demandent le droit pour **toute l'école** : `UTILISATEUR.CREER` ou `PERSONNEL.VOIR`, par exemple. Donné pour une promotion, le droit est enregistré, affiché, et ne permet rien. L'administrateur ne peut pas le deviner.

De plus, 21 des 95 droits ne sont pas dans `PermissionCodes` : les 11 `APPRECIATION.*`, `FICHE.GENERER`, `PRESENCE.SUPPRIMER`, `PROGRESSION.VOIR_STATISTIQUES`, et 7 droits personnels (`ENSEIGNEMENT.VOIR_MES_HEURES`, `EVALUATION.VOIR_MA_NOTE`, `GROUPE.VOIR_MON_GROUPE`, `PRESENCE.MARQUER_MA_PRESENCE`, `PRESENCE.VOIR_MA_PRESENCE`, `PROGRAMME.VOIR_MON_PROGRAMME`, `PROGRESSION.VOIR_MA_PROGRESSION`).

**Demande.** Ajouter à `Permission`, dans `GET /permissions` :

- `scopes` : les portées qui ont un effet pour ce droit ;
- `used` : `false` si aucune action ne le demande aujourd'hui.

Si possible, refuser aussi une portée sans effet avec un code d'erreur.

## B2. Le compte d'une personne

**Problème.** Depuis la fiche d'une personne, on ne peut pas dire si elle a un compte. `GET /accounts` cherche par nom ou email, pas par personne.

**Demande.** Un filtre `personId` sur `GET /accounts`.

## B3. Un rôle bloqué faute de contrat

**Problème.** `RoleAssignment.state` vaut `CURRENT` même quand la personne n'a plus de contrat, alors que son rôle réservé au personnel ne marche plus (ACC-14). L'administrateur lit « en cours » et ne comprend pas pourquoi la personne n'a pas accès.

**Demande.** Ajouter à `RoleAssignment` :

- `staffOnly` : le rôle est réservé au personnel ;
- `inForce` : le rôle donne vraiment ses droits maintenant (la règle d'`ActiveRoles`).

## B4. Chercher un compte pour lui donner un rôle

**Problème.** Donner un rôle demande `ROLE.AFFECTER`. Mais `GET /accounts` et `GET /accounts/{id}` demandent `UTILISATEUR.CREER` ou `UTILISATEUR.MODIFIER`. Un rôle qui a seulement `ROLE.AFFECTER` ne peut donc pas trouver à qui donner un rôle.

**Demande.** Accepter aussi `ROLE.AFFECTER` (toute l'école) sur ces deux lectures.

## B5. Les champs toujours présents

**Problème.** C'est la demande B7 du module USR, pour d'autres réponses : `AccountResponse`, `InvitablePerson`, `InvitationResponse`, `RoleAssignment`, `RoleResponse` et `Permission` n'ont ni `required`, ni type « ou null ».

**Demande.** Les compléter comme les réponses du module USR.

## B6. Lister seulement les anciens étudiants (facultatif)

**Problème.** `GET /students?current=true` donne les étudiants actuels, et sans `current`, tous. Rien ne donne seulement les anciens. L'annuaire montre donc leur nombre, mais on ne peut pas appuyer dessus pour voir la liste.

**Demande.** Un filtre `former=true`, qui ne donne que les étudiants sans place dans l'année ouverte. (`current=false` ne peut pas servir : c'est déjà la valeur par défaut, qui donne tout le monde.) Rien n'est bloqué en attendant.

---

## À savoir : inviter avec un rôle déjà donné

Ce n'est pas une demande, le frontend s'en occupe. `InvitationService.prepare` crée la connexion et donne le rôle dans la même transaction. Si la personne a **déjà** ce rôle (`ROLE_ALREADY_HELD`), tout est annulé et l'invitation ne part pas. C'est le cas de 652 comptes pour le rôle « Etudiant ». Si ce n'est pas voulu, un rôle déjà donné pourrait être accepté sans erreur.

**Réponse du backend** : c'est changé. L'invitation part, et le rôle n'est pas donné deux fois. Le refus reste seulement si le rôle est prévu pour plus tard.
