# Plan du module ACC : comptes, rôles et droits

30 décembre 2026. Écrit à partir de `docs/api/openapi.json` et du code du backend. Revu le même jour avec le commit `9bb858f`.

**Statut : approuvé le 30 décembre 2026, avec les cinq réponses recommandées.** Les changements de cette version sont résumés à la fin de la partie 6.

Statut des étapes : ☐ à faire · ☑ fait

## 1. Résumé

- **Ce que fait le module** : inviter les gens dans l'app, voir l'état de leur compte, leur donner ou retirer un rôle, et régler ce que chaque rôle a le droit de faire.
- **Pour qui** : l'Administrateur. Un autre rôle pourra recevoir une partie de ces droits sans changer le code.
- **Vraies données** (comptées, sans lire de fiche) : 1 seul compte actif. 1 756 personnes sans connexion : 1 189 peuvent être invitées, 502 n'ont pas d'email, 65 partagent le leur. 74 rôles et 95 droits.
- **Backend** : tout ce dont le module a besoin existe. Les cinq demandes de `BACKEND_REQUEST.md` sont faites.

## 2. Exigences

| Exigence | Ce qu'elle demande | Où | Test qui le prouve |
|---|---|---|---|
| ACC-01 | Keycloak gère la connexion et les mots de passe. L'app ne les voit jamais | Déjà fait au module 1 (`core/auth`) | Déjà là : retour à la bonne page, session expirée |
| ACC-02 | Un compte se crée dans l'app, sans ouvrir Keycloak | C3 + backend | Un seul appel ; « Keycloak ne répond pas » est expliqué |
| ACC-03 | Inviter une personne ou toute une sélection, comme une promotion. Une invitation peut être renvoyée | C3, C2 | 120 personnes partent en 3 envois ; le résultat de chacune est affiché |
| ACC-04 | Voir l'état : non invité, invité, actif, désactivé | C1, C2 | Appuyer sur une part de la barre filtre la liste |
| ACC-05 | Un email unique par compte. Lister ceux qui n'en ont pas, ou qui le partagent | C3 | Les deux causes sont distinguées, avec quoi corriger |
| ACC-06 | La liste des droits est fixe. On peut seulement les grouper en rôles | C5, C6 | Aucun bouton pour créer un droit ; un droit que l'app ne connaît pas reste affiché |
| ACC-07 | Créer, modifier et supprimer un rôle dans l'app | C4, C5, C6 | Nom déjà pris ; suppression refusée si quelqu'un a le rôle |
| ACC-08 | Un droit a une portée. Certaines portées demandent une cible | C6 | Seules les portées utiles sont proposées ; impossible d'enregistrer « une promotion » sans dire laquelle |
| ACC-09 | Un rôle a un début, et une fin si on la connaît. On sait toujours qui l'avait à une date | C2, C5 | Un rôle fini en juin se retrouve dans l'année concernée |
| ACC-10 | Un enseignant affecté à une séance a les droits de cette séance, sans changer de rôle | **Backend**, puis modules PRG et PRS | Rien à faire ici. C5 l'explique en une phrase |
| ACC-11 | Animer une séance ne permet pas d'importer des notes | **Backend**, puis module EVA | Rien à faire ici |
| ACC-12 | Un rôle peut être réservé au personnel | C2, C6 | Refus `ROLE_RESERVED_FOR_STAFF` expliqué |
| ACC-13 | Personne ne change ses propres rôles. Il reste toujours un administrateur actif | C2, C5 | Pas de bouton sur soi, avec la raison ; refus du dernier administrateur expliqué |
| ACC-14 | Sans contrat en cours, l'accès du personnel s'arrête seul | **Backend**, montré sur C2 et C5 | Un rôle en cours mais bloqué est marqué « Bloqué », avec la raison |
| ACC-15 | Un parent voit seulement ses enfants | **Backend**. Ses pages viendront avec YEA, PRS et EVA | Rien à faire ici |
| ACC-16 | Un ancien étudiant garde son historique, en lecture | **Backend**. Ses pages viendront avec YEA, EVA et DOC | Rien à faire ici |
| ACC-17 | Désactiver un compte à tout moment. L'accès s'arrête tout de suite | C2 | Motif obligatoire ; l'état change après la réponse du serveur |

### Autres règles concernées

| Exigence | Ce qu'elle demande | Où |
|---|---|---|
| GEN-01 | Rien n'est effacé | Un rôle supprimé quitte les listes et les choix. Il reste lisible dans l'historique, marqué « Supprimé » |
| GEN-06 | Les comptes ne dépendent pas de l'année | Aucune page n'est bloquée quand aucune année n'est ouverte |
| GEN-08 | Un refus dit quelle règle l'empêche | Avis de règle, déjà construit |
| NOT-02 | L'email sert seulement à l'invitation et au mot de passe | C3 |
| SEC-01, SEC-03 | Le serveur vérifie tout | Cacher un bouton n'est qu'un confort. Le nom ou l'email cherché n'est jamais dans l'adresse de la page |
| AUD-02 | Ces changements sont notés dans le journal | Le backend le fait. Le journal se lira avec le module AUD |

### Situations « terminé quand »

| Situation | État |
|---|---|
| Un enseignant sur X2028 lundi et X2029 mardi anime les deux séances sans changer de rôle | Backend. Visible avec le module PRS |
| Deux jours après, il ne peut plus changer un statut | Backend. Visible avec le module PRS |
| Un parent qui ouvre les données d'un autre étudiant est refusé | Backend. La page « Accès refusé » existe déjà |
| Un rôle terminé en juin apparaît toujours dans l'historique de cette année-là | **Oui**, sur C5 |

## 3. Pages

Droits utilisés, toujours pour toute l'école : `UTILISATEUR.CREER` (inviter), `UTILISATEUR.MODIFIER` (voir les comptes), `UTILISATEUR.ACTIVER_DESACTIVER`, `ROLE.CREER`, `ROLE.MODIFIER`, `ROLE.SUPPRIMER`, `ROLE.AFFECTER` (donner et retirer un rôle).

Aucune de ces pages n'existe dans les maquettes : **toutes sont nouvelles**, dessinées avec `DESIGN_GUIDE.md` et dans le style des deux premiers modules.

| Page | Adresse | Qui la voit | Question à laquelle elle répond | Action principale |
|---|---|---|---|---|
| C1 Comptes | `/accounts` | `UTILISATEUR.CREER`, `UTILISATEUR.MODIFIER` ou `ROLE.AFFECTER` | « Qui peut entrer dans l'app ? » | Inviter, ou ouvrir un compte |
| C2 Un compte | `/accounts/:accountId` | Les mêmes | « Où en est ce compte, et que peut faire cette personne ? » | Donner un rôle |
| C3 Inviter | `/accounts/invite` | `UTILISATEUR.CREER` | « Qui dois-je faire entrer ? » | Envoyer les invitations |
| C4 Rôles | `/roles` | `ROLE.CREER`, `.MODIFIER` ou `.AFFECTER` | « Quels rôles existent, et que permettent-ils ? » | Nouveau rôle |
| C5 Un rôle | `/roles/:roleId` | Les mêmes | « Que permet ce rôle, et qui l'a eu ? » | Modifier les droits |
| C6 Régler les droits | `/roles/new` et `/roles/:roleId/permissions` | `ROLE.CREER`, ou `ROLE.MODIFIER` | « Jusqu'où va ce rôle ? » | Enregistrer |

### C1 : Comptes

- **Élément principal** : une **barre en parts** avec les quatre états. Appuyer sur une part filtre la liste.
- La part « non invité » compte aussi les personnes qui n'ont encore aucun compte. L'ouvrir mène à C3, car c'est là qu'on agit. Sans le droit d'inviter, elle ne compte que les comptes créés mais jamais reliés, et son texte le dit.
- Dessous : une recherche par nom ou email, un filtre par rôle (s'il a le droit de lire les rôles), et la liste.
- **Téléphone** : une carte par compte (initiales, nom, email, état). **Grand écran** : un tableau. Pages de 50 lignes.
- L'état, le rôle et la page sont dans l'adresse ; **jamais le nom cherché**.
- **Aujourd'hui, 1 seul compte est actif** : la barre sera presque entière en « non invité ». Une très petite part garde une largeur visible.

### C2 : Un compte

- **En-tête** : initiales, nom, email, état avec son icône, langue, lien vers la fiche de la personne.
- **Élément principal, la ligne de temps des rôles** : une barre par période, les rôles à venir compris. Dessous, une carte par rôle avec ses dates et « Retirer ». Les rôles finis ou annulés sont visibles sur demande.
- **Rôle bloqué** : l'API dit si un rôle donne vraiment ses droits maintenant. Un rôle « en cours » qui ne les donne pas est marqué **« Bloqué »**, avec une icône et la raison : « compte désactivé », ou « pas de contrat en cours » pour un rôle réservé au personnel (ACC-14).
- Les rôles d'un compte se lisent avec `ROLE.AFFECTER`. Sans ce droit, la page montre l'état du compte, sans la partie des rôles.

| Action | Ce qu'elle fait |
|---|---|
| Donner un rôle | Panneau : le rôle, le premier jour (aujourd'hui par défaut), et le dernier jour si on le connaît. Le rôle Administrateur n'a pas de dates : il commence tout de suite, sans fin |
| Retirer un rôle | Confirmation : le nom, le rôle, et « l'accès s'arrête tout de suite ». Un rôle à venir est « annulé » |
| Renvoyer l'invitation | Seulement pour l'état « invité » |
| Désactiver | Panneau avec un motif obligatoire (200 signes). La confirmation dit que les sessions ouvertes sont fermées, et que rien n'est perdu |
| Réactiver | Confirmation simple |

**Sur son propre compte** : pas de bouton pour les rôles, avec la raison (ACC-13). Un administrateur peut se désactiver lui-même s'il en reste un autre : l'app l'avertit qu'il ne pourra pas revenir seul.

### C3 : Inviter

Trois étapes, comme pour une arrivée au module 2.

1. **Choisir** : filtre par promotion, recherche, cases à cocher, « Tout cocher sur cette page », et « Choisir toute la promotion ». Le nombre choisi reste visible en bas de l'écran. Un second onglet, **« À corriger »**, liste ceux qu'on ne peut pas inviter : email manquant ou partagé, avec un lien vers leur fiche.
2. **Vérifier** : le nombre de personnes, et un rôle à donner en même temps, si on veut. Le texte dit que **de vrais emails vont partir**.
3. **Résultat** : un total (« 48 envoyées, 2 à revoir »), puis la liste des refus avec leur cause et l'action possible.

- L'API accepte **50 personnes par appel**. Au-delà, l'app envoie des paquets l'un après l'autre et montre l'avancement réel : « 50 sur 120 ». On peut arrêter entre deux paquets.
- Chaque personne est traitée à part : un refus n'empêche pas les autres.
- **Rôle déjà donné** : l'invitation part quand même, et le rôle n'est pas donné deux fois. Seul un rôle déjà **prévu pour plus tard** est refusé : dans ce cas l'invitation ne part pas, et le résultat propose « Inviter sans rôle ».

### C4 : Rôles

- **74 rôles, dont 42 sont les mêmes répétés** (Pilote, Co-pilote et Délégué pour 14 promotions). Un tableau de 74 colonnes et 95 lignes serait illisible. La page a donc deux vues.
- **Vue « Rôles »** (par défaut) : une carte par rôle, avec son nom, son nombre de droits, sa portée la plus large, et « Réservé au personnel ». Une recherche par nom.
- **Rôles sans effet** : ils sont signalés, avec un filtre pour les voir ensemble. Il y en a **23** : 21 sont vides, dont « Permanent », « Vacataire » et « Parent », et 2 n'ont que des droits que l'app n'utilise pas (« Directeur des études », « Responsable qualité »). Une phrase rappelle qu'un parent, un étudiant ou un enseignant a déjà des accès sans aucun rôle.
- **Vue « Comparer »** : la **grille des droits** du guide, avec les droits en lignes et 2 à 4 rôles choisis en colonnes. Chaque case montre une icône de portée et un mot. Les rôles comparés sont dans l'adresse, donc on peut partager le lien.
- **Téléphone** : un seul rôle à la fois, avec un choix en haut.
- Un lien discret, « Rôles supprimés », ouvre l'historique, en lecture seule.

### C5 : Un rôle

- **Élément principal** : ses droits, rangés par domaine (étudiants, présence, notes, budget…). Chaque droit montre son icône de portée, de « ses données » à « toute l'école », et sa cible (« X2028 »).
- **Qui l'a eu** : une ligne de temps des personnes, avec un choix « Aujourd'hui », « Une année » ou « Depuis le début ». L'API donne tout d'un coup : 652 lignes pour « Etudiant ». L'app affiche donc 50 lignes à la fois, et la ligne de temps seulement jusqu'à 30 périodes.
- Boutons : « Modifier les droits », « Renommer », « Copier ce rôle » (Q2), « Supprimer ». Celui-ci est fermé tant que quelqu'un a le rôle, avec le nombre de personnes concernées.
- Un droit qui ne sert à rien est marqué : **« Pas utilisé par l'app »**, ou **« Portée à revoir »** quand le droit existe mais que sa portée n'est pas une portée utile.
- **Administrateur** : « Ce rôle a toujours tous les droits ». Aucun bouton.
- **Un rôle que j'ai moi-même** : je ne peux pas le changer (ACC-13), et la page dit pourquoi.

### C6 : Régler les droits

- Une page, pas un panneau : 95 droits, c'est trop pour un panneau sur un téléphone.
- En haut, pour un nouveau rôle : le nom, et « Réservé au personnel ». **Ce choix ne pourra plus changer** ensuite, car l'API ne le permet pas : la page le dit.
- Les droits sont rangés par domaine, dans des parties qu'on ouvre. Une recherche aide à trouver un droit. Chaque domaine affiche « 3 sur 7 ».
- Cocher un droit fait apparaître **seulement ses portées utiles**, données par l'API, chacune avec son icône. Aucune n'est choisie d'avance : c'est ce que demande ACC-08. Quand il n'y en a qu'une, elle est écrite directement. Une portée avec cible ouvre la liste des promotions, départements ou sites.
- **Droits que l'app n'utilise pas** (21) : le serveur refuse de les ajouter. Ils n'apparaissent que si le rôle les a déjà. On peut les garder ou les retirer, et la page prévient qu'**on ne pourra pas les remettre**.
- **« Reprendre les droits d'un autre rôle »** (Q2) : on choisit un rôle, puis la promotion une seule fois. Les droits s'ajoutent à ceux du rôle. Ceux que le serveur refuserait sont laissés de côté, et listés.
- « Donner la même portée à tout le domaine » évite de répéter 7 fois le même choix. Un droit qui n'accepte pas cette portée garde la sienne, et la page dit lesquels.
- **Avant d'enregistrer** : les différences, « + ajouté », « − retiré », « portée changée », et le nombre de personnes concernées. L'API remplace toute la liste : ce qui n'y est plus est retiré.
- **Téléphone** : une colonne, et le bouton d'enregistrement reste visible en bas.

### États, identiques partout

Comme aux modules 1 et 2 : squelette de la vraie forme, vide avec l'action à faire, erreur avec « Réessayer », refus expliqué avec la saisie gardée, hors ligne sans donnée privée et envois bloqués, confirmation seulement après la réponse du serveur. Quitter C3 ou C6 avec un travail non enregistré demande confirmation.

## 4. Navigation

- **Nouvelle entrée du menu, « Comptes et rôles »** : Comptes, Inviter, Rôles, chacun selon les droits.
- C1 → C2, C3. C3 → C2 pour chaque personne invitée. C2 ↔ C5 par le nom du rôle ou de la personne. C5 → C6.
- C2 et C3 → la fiche de la personne (module USR), par un simple lien.
- **Accueil** : un raccourci « Comptes et rôles ».
- **Droits partiels** : une personne qui peut seulement donner des rôles voit les comptes et les rôles, mais pas les boutons « Inviter » et « Désactiver ».
- **Fiche d'une personne** (page P2 du module 2) : elle montre l'état du compte, avec un lien vers C2. Sans compte, elle dit « Non invité ».

## 5. Composants

**Réutilisés** : modèle de page, panneau de formulaire, confirmation, champ, listes de choix, liste avec recherche, barre en parts, ligne de temps, zone de recherche, pagination, tableau, étapes 1-2-3, étiquette d'état, initiales, avis de règle, états vide et erreur, squelette, choix côte à côte, fil d'Ariane, focus sur le titre de l'étape.

**Rangement** : la lecture du compte d'une personne sert à deux modules. Elle va donc dans `core/accounts`, avec l'état du compte.

**Complétés** : le tableau de données et la carte acceptent une case à cocher ; la ligne de temps accepte une période annulée ; le raccourci de l'accueil et le menu reçoivent « Comptes et rôles ».

| Nouveau, dans `shared/ui` | Niveau | Sert à |
|---|---|---|
| Partie qu'on ouvre et ferme (`@angular/aria`) | Molécule | C6, domaines de droits |
| Barre d'actions qui reste en bas | Molécule | C3, C6 |
| Grille de comparaison | Organisme | C4 |

| Nouveau, dans `features/accounts` | Niveau |
|---|---|
| Portée (icône, mot et cible), carte de compte, carte de rôle, carte d'une période | Molécules |
| En-tête de compte, formulaires (donner un rôle, désactiver, nom du rôle), choix des personnes à inviter, résultat d'invitation, liste des droits, réglage des droits, résumé des différences | Organismes |

**Aucune bibliothèque à ajouter.** Une seule *feature* (`features/accounts`) contient les comptes et les rôles : ils se servent l'un de l'autre sur presque chaque page, et deux features n'ont pas le droit de s'importer.

**Textes des droits** : l'API les donne en français seulement. L'app aura son propre texte, court et clair, en français et en anglais, pour les 95 droits. Si le backend ajoute un droit que l'app ne connaît pas, elle montre le texte de l'API.

## 6. Données

**Existe**, vérifié dans `openapi.json` (adresses après `/api/v1`) :

| Sujet | Appels |
|---|---|
| Comptes | `GET /accounts`, `GET /accounts/{id}`, `POST /accounts/{id}/deactivate`, `POST /accounts/{id}/reactivate` |
| Invitations | `GET /accounts/invitable`, `GET /accounts/not-invitable`, `POST /accounts/invitations`, `POST /accounts/{id}/invitation` |
| Rôles d'un compte | `GET` et `POST /accounts/{id}/roles`, `POST /accounts/{id}/roles/{roleId}/end` |
| Rôles | `GET` et `POST /roles`, `GET` et `PUT /roles/{id}`, `PUT /roles/{id}/permissions`, `POST /roles/{id}/archive`, `GET /roles/{id}/holders` |
| Droits | `GET /permissions` |
| Module 2 | `GET /students?former=true` |
| Déjà lus | Promotions, départements, sites, années |

**Rien ne manque.** Les cinq demandes de `BACKEND_REQUEST.md` sont faites (commit `9bb858f`) :

| N° | Ce que le backend a ajouté | Ce que cela change ici |
|---|---|---|
| B1 | `GET /permissions` donne les portées utiles de chaque droit, et dit s'il est utilisé. Une autre portée est refusée | C6 ne propose que des choix qui marchent. Plus de liste écrite dans l'app |
| B2 | `GET /accounts?personId=` | La fiche d'une personne montre l'état de son compte |
| B3 | `staffOnly` et `inForce` sur chaque période | « Bloqué », avec la raison |
| B4 | `ROLE.AFFECTER` permet de lire les comptes | Celui qui donne les rôles peut choisir la personne |
| B5 | Champs toujours présents, et ceux qui peuvent être vides | L'app vérifie chaque réponse strictement |
| En plus | Inviter avec un rôle déjà donné marche | Le piège des 652 comptes « Etudiant » a disparu |
| B8 du module 2 | `GET /students?former=true` | La part « Anciens » de l'annuaire peut filtrer la liste |

### Ce qui a changé dans cette version du plan

- **C6** : seulement les portées utiles, et les droits non utilisés ne s'ajoutent plus.
- **Copier un rôle** : une copie complète serait refusée, car 3 des 5 droits d'un Pilote ne sont pas utilisés. L'app les laisse de côté et le dit.
- **C1 et C2** : ouvertes aussi à celui qui donne les rôles. **C2** : rôles bloqués.
- **Ajouts** : état du compte sur la fiche d'une personne (Q5), et rattrapage de la part « Anciens » (étape 2).

## 7. Règles et cas particuliers

| Cas | Ce que fait l'app |
|---|---|
| Personne ne donne plus de droits qu'il n'en a | Pour un non-administrateur, les droits et rôles qu'il ne peut pas donner sont fermés, avec la raison. Même règle que le serveur : la portée « école », ou exactement la même |
| Rôle Administrateur | Seul un administrateur peut le donner, le retirer, ou agir sur le compte d'un autre administrateur |
| Dernier administrateur | Refus expliqué. **Il n'y en a qu'un aujourd'hui** : C1 conseille d'en nommer un second |
| Un droit, une seule portée | Dans un rôle, un droit ne peut pas viser deux promotions. L'app ne propose donc qu'un choix. Pour deux promotions, il faut deux rôles |
| Portée sans effet | Le serveur la refuse (`SCOPE_WITHOUT_EFFECT`) et nomme les droits. L'app les marque dans la page et garde la saisie. Cela ne concerne que ce qu'on **ajoute** : un ancien droit reste accepté tel quel |
| Changer la portée d'un droit | Pour le serveur, c'est un ajout : la nouvelle portée doit être utile |
| Dernier jour d'un rôle | L'API veut un moment, pas un jour. L'app envoie la fin de la journée choisie, et réaffiche ce même jour |
| Rôle qui commence aujourd'hui | Le début n'est pas envoyé : le serveur prend « maintenant » |
| Même rôle deux fois sur la même période | Refus `ROLE_ALREADY_HELD` expliqué. À l'invitation, il n'y a un refus que si le rôle est prévu pour plus tard |
| Retirer un rôle qui a aussi une période à venir | Le serveur arrête **les deux**. La confirmation le dit |
| Email parti ou pas | `INVITATION_EMAIL_NOT_SENT` : le compte est prêt, seul l'email a échoué. L'app propose « Renvoyer » |
| Keycloak ne répond pas | L'API arrête le reste du paquet. L'app n'envoie pas les paquets suivants |
| Réponse perdue pendant un envoi | L'app ne renvoie jamais seule : certains recevraient deux emails. Elle dit de vérifier dans C1. Le délai passe de 30 secondes à 2 minutes |
| Corriger un email | Se fait sur la fiche de la personne. Si elle a un compte, il faut aussi `UTILISATEUR.MODIFIER` |
| Nom d'un rôle | Vient de la base, en français seulement. Affiché tel quel dans les deux langues |
| Droit ou portée inconnus | Affichés sans faire tomber la page, et gardés à l'enregistrement |
| Lire les cibles d'une portée | Il faut `REFERENTIEL.VOIR`. Sinon, l'app garde la cible existante et ne propose pas d'en changer |
| Deux administrateurs changent le même rôle | Le dernier enregistrement gagne, l'API ne le détecte pas. C6 relit le rôle juste avant l'envoi, et prévient s'il a changé |

## 8. Notifications

Aucun événement de ce module n'envoie de notification dans l'app. Seul un **email** part, pour l'invitation (NOT-02), écrit et envoyé par Keycloak.

## 9. Hypothèses et points ouverts

| Point | Ce qu'il dit | Ce que fait le plan |
|---|---|---|
| A1 | Les comptes se gèrent même sans année ouverte | Aucune page ne dépend de l'année |
| A4 | Personne ne change ses rôles, un administrateur reste toujours | C2 et C5 |
| A5 | Une fin de contrat bloque seulement l'accès du personnel | « Bloqué » sur C2, à côté du rôle concerné seulement |
| O8 | **Qui a quel droit ?** L'école n'a pas encore répondu | Rien n'est écrit en dur. Le backend propose une liste de départ (`docs/plans/02-accounts-audit/PLAN.md`, annexe A), **à saisir par l'administrateur** avant la mise en service. C4 et C6 rendent cette saisie possible en peu de temps |
| O12 | Faut-il une seconde étape de connexion pour les administrateurs ? | Hors de l'app : cela se règle dans Keycloak |

## 10. Hors périmètre

- Le mot de passe, la page de connexion et le texte de l'email : Keycloak.
- Lire qui a désactivé un compte, et pourquoi : le motif part dans le journal (module AUD).
- La date de la dernière connexion ou de l'invitation : l'API ne la donne pas.
- Changer « Réservé au personnel » après la création, ou remettre un rôle supprimé : l'API ne le permet pas.
- Les pages d'un parent ou d'un ancien étudiant (YEA, PRS, EVA, DOC).
- L'accueil propre à chaque rôle : il viendra quand ses contenus existeront.

## 11. Ordre de travail

Chaque étape fonctionne et peut être relue seule.

| | Étape | Résultat visible |
|---|---|---|
| ☑ 1 | **Préparation** : droits, menu, adresses, modèles, vérification des réponses, textes des 95 droits | « Comptes et rôles » apparaît |
| ☑ 2 | **Rattrapage du module 2** : la part « Anciens » de l'annuaire filtre la liste | Les 301 anciens étudiants |
| ☑ 3 | **C1 Comptes** : barre, filtres, liste | On voit qui peut entrer |
| ☑ 4 | **C2 Un compte** : en-tête, rôles, désactiver, réactiver, renvoyer. État du compte sur la fiche d'une personne | L'accès s'arrête et revient |
| ☑ 5 | **Donner et retirer un rôle** sur C2 | Une période sur la ligne de temps |
| ☑ 6 | **C3 Inviter** : choix, paquets de 50, résultat, « À corriger » | Une promotion invitée |
| ☑ 7 | **C4 Rôles** : cartes, rôles sans effet, grille de comparaison, rôles supprimés | On compare Pilote et Co-pilote |
| ☑ 8 | **C5 Un rôle** : droits, titulaires, renommer, supprimer | Un rôle fini en juin se retrouve |
| ☑ 9 | **C6 Régler les droits** : portées utiles, cibles, différences, reprise d'un autre rôle | Un nouveau rôle complet |
| ☑ 10 | **Contrôles finaux** : lint, tests, build, 360 px, clavier, deux langues, faux serveur | Tout passe |
| ☑ 11 | **`LEARNED_CONCEPT.md`** du module, et mise à jour de ceux des modules 1 et 2 | Tu peux expliquer ton code |

Les écritures se testeront sur le faux serveur, avec des données inventées : un compte créé ne s'efface pas. Dans ton Docker, les emails n'arrivent jamais aux vraies personnes : Mailpit les garde, sur <http://localhost:8026>.

### Écarts avec le plan

Le module est fini le 31 décembre 2026. Aucune page ajoutée, aucune exigence retirée. Quelques détails ont changé pendant le travail :

| Prévu | Fait | Pourquoi |
|---|---|---|
| La ligne de temps montre une période annulée | Une période annulée est seulement une carte, dans les rôles passés | Ce rôle n'a jamais été tenu : une barre ferait croire le contraire |
| « Bloqué » avec la raison sur C2 et C5 | La raison précise est sur C2. C5 dit seulement que le rôle ne donne pas ses droits | L'API ne donne pas l'état du compte dans la liste des titulaires. L'app ne devine pas |
| Une portée inconnue est affichée | Un **droit** inconnu est affiché. Une **portée** inconnue donne une erreur | On ne sait pas jusqu'où elle va : la montrer serait trompeur |
| Désactiver : un panneau, puis une confirmation | Le panneau contient l'avertissement et le motif | Une seconde question répéterait la première |
| Trois nouveaux composants partagés | Quatre : le choix avec des dessins (`icon-radios`) en plus | Il sert à choisir une portée |
| La barre du bas toujours visible sur C3 | Elle apparaît dès qu'une personne est choisie | Sur un téléphone, elle cachait la liste pour rien |

## 12. Questions pour le développeur

Approuver le plan accepte les réponses recommandées.

| N° | Question | Réponse recommandée |
|---|---|---|
| Q1 | Le guide demande **une grille** de tous les rôles. Avec 74 rôles, elle est illisible. Que faire ? | **Des cartes, et une grille pour comparer 2 à 4 rôles.** On garde l'idée du guide, à une taille lisible |
| Q2 | Faut-il pouvoir **reprendre les droits d'un autre rôle** ? La spécification n'en parle pas. Mais il y a 28 rôles Pilote et Co-pilote à remplir, et trois nouveaux rôles à chaque promotion. | **Oui**, pour un nouveau rôle (« Copier ce rôle ») et pour un rôle qui existe. On choisit la promotion une seule fois |
| Q3 | 21 droits ne servent à rien dans l'app, comme les 11 droits « Appréciations ». Le serveur refuse maintenant de les ajouter. Faut-il les montrer ? | **Seulement dans les rôles qui les ont déjà**, marqués « Pas utilisé par l'app ». L'app ne les retire jamais toute seule |
| Q4 | Pour une grande sélection, faut-il **une limite** au nombre d'invitations ? | **Pas de limite, mais une confirmation** qui écrit le nombre de personnes, et un bouton « Arrêter » entre deux paquets |
| Q5 | Montrer **l'état du compte sur la fiche d'une personne** change une page que tu as déjà approuvée. D'accord ? | **Oui** : une étiquette et un lien, seulement pour ceux qui peuvent voir les comptes |
