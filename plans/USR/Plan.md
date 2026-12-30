# Plan du module USR : personnes et contrats

30 décembre 2026. Écrit à partir de `docs/api/openapi.json` et du code du backend. Revu le même jour avec le commit `1445e55`.

**Statut : approuvé le 30 décembre 2026, avec les quatre réponses recommandées. Les 11 étapes sont faites.**

Statut des étapes : ☐ à faire · ☑ fait

## 1. Résumé

- **Ce que fait le module** : retrouver une personne, voir sa vie à l'école sur une seule fiche, et gérer les étudiants, le personnel, leurs contrats et les parents.
- **Pour qui** : aujourd'hui, seul l'Administrateur a tous les droits du module. Un autre rôle pourra les recevoir sans changer le code.
- **Vraies données** (comptées, sans lire de fiche) : 1 757 personnes, dont 655 étudiants, 80 contrats et 1 021 parents. Beaucoup de dossiers ont des trous : une page sert à les remplir.
- **Backend** : tout ce dont le module a besoin existe. Les sept demandes (`BACKEND_REQUEST.md`) sont faites.

## 2. Exigences

| Exigence | Ce qu'elle demande | Où | Test qui le prouve |
|---|---|---|---|
| USR-01 | Une personne n'existe qu'une fois. Un diplômé qui devient vacataire garde sa fiche | P2, P3, P4 | Doublon probable : l'app montre la fiche existante et ne crée rien sans réponse claire |
| USR-02 | Une fiche contient identité, naissance, sexe, nationalités, téléphones, emails | P2, P3, P4 | Champs obligatoires et longueurs ; une date de naissance connue ne s'efface pas |
| USR-03 | Étudiants, personnel, et parents liés à des étudiants | P1, P2 | Les bonnes parties de la fiche selon la situation |
| USR-04 | Créer un étudiant l'inscrit aussi dans une promotion, pour une année prévue ou ouverte | P3, P5 | Une année fermée n'est pas proposée ; une promotion sans classe cette année-là non plus |
| USR-05 | Un matricule unique par étudiant | P3, P5, P6 | Matricule déjà pris ; matricule ajouté seulement s'il manque |
| USR-06 | Tout membre du personnel a un contrat. Vacataire : date de fin obligatoire. Permanent : aucune | P2, P4 | Le formulaire change avec le type ; un permanent est enregistré sans date de fin |
| USR-07 | Un contrat de vacataire dit aussi la catégorie, la fonction hors de l'école et le tarif horaire | P2, P4, P6 | Les trois champs sont obligatoires ; tarif en francs CFA sans décimale |
| USR-08 | Le tarif ne change plus dès que des heures sont comptées | P2 + backend | Refus `CONTRACT_RATE_LOCKED` expliqué, avec l'accès à « Renouveler » |
| USR-09 | Terminer un contrat demande une date, un motif, et plus aucune séance après cette date | P2 + backend | Les séances restantes sont listées et bloquent ; sans séance, cela marche |
| USR-10 | Renouveler, c'est créer un nouveau contrat après l'ancien, qui ne change pas | P2 | Deux contrats visibles ; chevauchement refusé |
| USR-11 | Noter les diplômes et les domaines d'expertise du personnel | P2 | La liste complète est envoyée ; les autres lignes ne se perdent pas |
| USR-12 | Père, mère ou tuteur ; un seul contact principal par étudiant | P2 | Le premier parent est contact principal ; le retirer demande un remplaçant |
| USR-13 | Créer une par une, ou par fichier Excel. Une seule erreur : rien n'est enregistré, et tout est listé avec sa ligne | P3, P4, P5 | 2 erreurs sur 2 lignes affichées, message « rien n'a été enregistré » ; fichier corrigé : nombre créé |

### Autres règles concernées

| Exigence | Ce qu'elle demande | Où |
|---|---|---|
| MIG-02 | Ne rien inventer : une valeur manquante est listée, puis complétée par le personnel | P6 |
| GEN-01 | Rien n'est effacé | L'API n'a aucun appel pour supprimer une personne : il n'y aura donc **pas** de bouton « Supprimer » sur une fiche |
| GEN-08 | Un refus dit quelle règle l'empêche | Avis de règle, déjà construit |
| SEC-03, SEC-12 | Pas d'accès à la fiche d'un autre par son numéro ; le moins de données possible | Le serveur décide. Le nom cherché n'est jamais mis dans l'adresse de la page |
| ACC-14 | Sans contrat en cours, l'accès du personnel s'arrête | Backend. L'app l'annonce avant de terminer un contrat |

### Situations « terminé quand »

| Situation | État |
|---|---|
| Un fichier de 100 étudiants avec 2 erreurs ne crée personne et montre les 2. Corrigé, il en crée 100 | Oui |
| Un vacataire dont le contrat a fini en juin en reçoit un en septembre, et les deux sont visibles | Oui |
| Un contrat permanent est enregistré sans fin. Au départ, la fin est remplie et l'accès s'arrête | Oui. L'arrêt de l'accès est fait par le backend |
| Terminer le contrat d'un enseignant qui a des séances la semaine suivante est refusé et les liste. Une fois réaffectées, cela marche | **En partie** : le refus et la liste, oui. Réaffecter une séance viendra avec le module PRG |

## 3. Pages

Droits utilisés : `ETUDIANT.VOIR`, `.CREER`, `.MODIFIER` ; `PERSONNEL.VOIR`, `.CREER`, `.MODIFIER` (toujours pour toute l'école) ; `ENSEIGNEMENT.GERER_DOMAINES` (domaines d'expertise) ; `PROGRESSION.VOIR` (parcours d'un étudiant).

Aucune de ces pages n'existe dans les maquettes : **toutes sont nouvelles**, dessinées avec `DESIGN_GUIDE.md` et dans le style du module 1.

| Page | Adresse | Qui la voit | Question à laquelle elle répond | Action principale |
|---|---|---|---|---|
| P1 Annuaire | `/people` | `ETUDIANT.VOIR` ou `PERSONNEL.VOIR` | « Où est cette personne ? » | Chercher |
| P2 Fiche | `/people/:personId` | Les mêmes, et chacun pour sa propre fiche (Q1) | « Qui est-ce, et quelle est son histoire ici ? » | Selon la situation : nouveau contrat ou ajouter un parent |
| P3 Nouvel étudiant | `/people/new-student` | `ETUDIANT.CREER` | « Qui arrive, et dans quelle promotion ? » | Inscrire |
| P4 Nouveau membre du personnel | `/people/new-staff` | `PERSONNEL.CREER` | « Qui arrive, et avec quel contrat ? » | Enregistrer |
| P5 Import Excel | `/people/import` | `ETUDIANT.CREER` | « Mon fichier est-il bon ? » | Envoyer le fichier |
| P6 Dossiers à compléter | `/people/to-complete` | `ETUDIANT.VOIR` ou `PERSONNEL.VOIR` | « Que manque-t-il, et à qui ? » | Compléter |

### P1 : Annuaire

- **Élément principal** : une grande zone de recherche. Dessous, un choix « Étudiants », « Personnel » ou « Tout le monde » (c'est là qu'on trouve les parents), selon les droits.
- **Barre en parts** : pour le personnel, contrats en cours, à venir et terminés ; pour les étudiants, actuels et anciens. Appuyer sur une part filtre la liste.
- **Filtres** : par promotion pour les étudiants, par type de contrat pour le personnel.
- **Bloc « Contrats qui finissent bientôt »** (30 jours, valeur du backend), seulement s'il y en a.
- **Téléphone** : une carte par personne (initiales, nom, état, promotion ou contrat). **Grand écran** : un tableau avec les mêmes éléments.
- **Pages de 50 lignes**, avec « Précédent » et « Suivant ». Les filtres et la page sont dans l'adresse, **jamais le nom cherché** : une adresse reste dans l'historique du navigateur.
- **Vide** : « Personne ne correspond », avec un bouton pour effacer les filtres.

### P2 : Fiche d'une personne

- **En-tête** façon album de l'école : initiales, nom en très grand, situations (étudiant, personnel, parent), matricule, coordonnées. Bouton « Modifier ».
- **Élément principal, la frise de vie** : inscriptions par année et classe, départs, retours, débuts et fins de contrat, du plus récent au plus ancien.
- **Contrats** : une barre par contrat sur une ligne de temps. Le permanent s'efface vers la droite, car il n'a pas de fin. Une fin proche passe en « attention », avec une icône et un mot. Une date inconnue est écrite « date à compléter », jamais devinée.
- **Famille** : l'étudiant au centre, ses parents autour, le contact principal marqué. Pour un parent, la même vue montre ses enfants. Les liens terminés sont visibles sur demande.
- **Compétences** : diplômes et domaines d'expertise, pour le personnel.
- **Téléphone** : tout se suit de haut en bas, et la ligne de temps devient une pile de cartes. **Grand écran** : la frise à gauche, le reste à droite.
- Chaque partie a son propre chargement, sa propre erreur, et disparaît si la personne n'a pas le droit de la voir.

| Panneau ouvert depuis la fiche | Ce qu'il fait |
|---|---|
| Modifier l'identité | Tous les champs. Changer l'email d'une personne qui a un compte peut être refusé : le message du serveur est affiché |
| Nouveau contrat ou renouveler | Le type choisit les champs. Renouveler propose le lendemain de l'ancien contrat et reprend ses conditions, sauf les valeurs manquantes |
| Conditions du vacataire | Catégorie, fonction, tarif |
| Compléter les dates | Seulement pour un ancien contrat. Une date déjà connue est affichée, mais bloquée |
| Terminer le contrat | On choisit le dernier jour. Une **liste de contrôle** montre les séances qui bloquent : activité, jour et horaire. Le bouton reste fermé tant qu'il en reste. Puis un motif, et une confirmation qui dit ce qui s'arrête |
| Ajouter un parent | Chercher une personne existante **d'abord**, sinon en créer une. Père et mère disparaissent des choix s'ils sont déjà pris |
| Corriger ou retirer un parent | Retirer le contact principal oblige à en choisir un autre. L'app prévient que ce parent ne verra plus rien de l'étudiant |
| Diplômes, domaines d'expertise | Cases à cocher, avec un détail libre par domaine |

### P3 et P4 : Créer une personne

- Une page en deux temps, avec un résumé avant l'envoi : **1.** la personne, nouvelle ou existante ; **2.** la promotion, l'année et le site (étudiant), ou le contrat (personnel).
- **Doublon probable** : l'app montre la ou les fiches trouvées et propose « Utiliser cette fiche » ou « C'est une autre personne ».
- P4 envoie la personne et son contrat en un seul appel : si l'un est refusé, rien n'est créé.

### P5 : Import Excel

1. **Choisir** : zone de dépôt et bouton, modèle à télécharger, colonnes attendues, année. Limites du serveur : `.xlsx` sans macro, 1 Mo, 500 lignes.
2. **Vérifier** : un état d'attente, sans faux pourcentage. L'envoi a 2 minutes au lieu de 30 secondes.
3. **Erreurs** : une mini-feuille avec les numéros de ligne à gauche, les colonnes fautives, et la cause dans la case. En haut : « Rien n'a été enregistré ». Le serveur ne renvoie pas le contenu des cases : on montre la cause, pas la valeur.
4. **Réussite** : le nombre d'étudiants créés, et un lien vers l'annuaire.

Le guide prévoit une confirmation avant l'écriture. L'API crée les étudiants tout de suite si le fichier est bon : le bouton dira donc **« Vérifier et créer les étudiants »**.

### P6 : Dossiers à compléter

- **Élément principal** : ce qui manque, avec de grands nombres. Aujourd'hui : 170 étudiants sans matricule, 30 contrats sans date de début, et pour les 64 vacataires : 64 sans date de fin, 64 sans tarif, 47 sans fonction, 26 sans catégorie.
- On choisit un manque, la liste apparaît. Le matricule se remplit **dans la ligne**, les contrats dans le panneau de la fiche. La ligne disparaît après la réponse du serveur.
- **Tout est complet** : un message de réussite, sans liste vide.

### États, identiques partout

Comme au module 1 : squelette de la vraie forme, vide avec l'action à faire, erreur avec « Réessayer », refus expliqué avec la saisie gardée, hors ligne sans donnée privée et envois bloqués, confirmation seulement après la réponse du serveur. Quitter une saisie non enregistrée demande confirmation, aussi sur les pages P3, P4 et P5.

## 4. Navigation

- **Nouvelle entrée du menu, « Personnes »** : Annuaire, Import Excel, Dossiers à compléter, chacun selon les droits.
- P1 → P2, P3, P4. P6 → P2. Après une création, on arrive sur la fiche.
- **Accueil** : un raccourci « Personnes ».
- **Menu du profil** : « Ma fiche » (Q1).
- Depuis une fiche, un parent ou un enfant est un lien vers sa propre fiche.

## 5. Composants

**Réutilisés** : modèle de page, panneau de formulaire, confirmation, champ, listes de choix, étiquette d'état, initiales, avis de règle, états vide et erreur, squelette, fil d'Ariane, choix côte à côte.

**Complétés** : le champ de texte accepte une date, un email et un téléphone ; le raccourci de l'accueil et le menu reçoivent « Personnes ».

| Nouveau, dans `shared/ui` | Niveau | Sert à |
|---|---|---|
| Zone de recherche | Molécule | P1, choix d'une personne |
| Barre en parts | Molécule | P1 |
| Pagination | Molécule | P1, P6 |
| Zone de dépôt de fichier | Molécule | P5 |
| Liste avec recherche, un ou plusieurs choix (`@angular/aria`) | Organisme | 190 nationalités, domaines |
| Tableau de données | Organisme | P1, P5, P6 |
| Frise de vie, ligne de temps, liste de contrôle | Organismes | P2 |

| Nouveau, dans `features/people` | Niveau |
|---|---|
| Carte de personne, carte de contrat | Molécules |
| En-tête de fiche, vue famille, choix d'une personne, formulaires (identité, inscription, contrat, conditions, dates, fin de contrat, parent, compétences), feuille d'erreurs d'import | Organismes |

**Aucune bibliothèque à ajouter.** Les frises et les barres sont faites en HTML et Tailwind.

**Rangement** : les sites, promotions, classes et placements servent maintenant à deux modules, qui n'ont pas le droit de s'importer entre eux. Leur **lecture** passe donc de `features/structure` à `core/school-structure`. Le comportement ne change pas, et le `LEARNED_CONCEPT.md` du module 1 sera corrigé dans la même étape.

## 6. Données

**Existe**, vérifié dans `openapi.json` (adresses après `/api/v1`) :

| Sujet | Appels |
|---|---|
| Personnes | `GET /persons`, `POST /persons`, `GET` et `PUT /persons/{id}`, `GET /nationalities` |
| Étudiants | `GET` et `POST /students`, `GET /students/{id}`, `PUT /students/{id}/matricule`, `GET /students/{id}/progressions` |
| Import | `POST /imports/students` |
| Personnel et contrats | `GET` et `POST /staff`, `GET` et `POST /persons/{id}/contracts`, `PUT /contracts/{id}/vacataire-terms`, `PUT /contracts/{id}/dates`, `GET /contracts/{id}/blocking-sessions`, `POST /contracts/{id}/terminate`, `GET /contracts/ending`, `GET /vacataire-categories` |
| Compétences | `GET` et `PUT /persons/{id}/qualifications`, `GET` et `PUT /persons/{id}/expertise-areas`, `GET /qualifications`, `GET /expertise-areas` |
| Parents | `GET` et `POST /students/{id}/parents`, `PUT /students/{id}/parents/{parentId}`, `POST .../end`, `GET /persons/{id}/children` |
| À compléter | `GET /data-completion/students`, `GET /data-completion/contracts` |
| Déjà lus au module 1 | Années, départements, promotions, placements, sites |

**Rien ne manque.** Les sept demandes de `BACKEND_REQUEST.md` sont faites (commit `1445e55`) :

| N° | Ce que le backend a ajouté | Ce que cela change ici |
|---|---|---|
| B1 | `GET /persons/{id}/children` | La fiche d'un parent montre ses enfants |
| B2 | `POST /staff` : personne et contrat ensemble | P4 fait un seul appel : tout est créé, ou rien |
| B3 | Activité, horaire et état des séances qui bloquent. Une séance annulée ou non tenue ne bloque plus | La liste de contrôle nomme chaque séance |
| B4 | Promotion, classe et résultat dans la liste des étudiants | Visibles dans l'annuaire |
| B5 | Type et fin du contrat dans la liste du personnel, et filtre par type | Visibles dans l'annuaire, avec un filtre |
| B6 | Situations dans la liste des personnes | On choisit la bonne personne plus facilement |
| B7 | Champs toujours présents, et ceux qui peuvent être vides | L'app vérifie chaque réponse strictement |

**Attention** : le nom et le prénom peuvent être vides dans les anciennes données. L'app affiche alors « Nom à compléter ».

**Attention** : 190 nationalités pour 100 lignes par appel. L'app lit toutes les pages, sinon la moitié manquerait.

## 7. Règles et cas particuliers

| Cas | Ce que fait l'app |
|---|---|
| Contrat sans date de début | Impossible à terminer : l'app ouvre d'abord « Compléter les dates » |
| Vacataire sans date de fin | Le serveur le dit « en cours ». L'app ajoute « date à compléter » |
| Tarif manquant | « Tarif à compléter », jamais 0. Il peut être rempli même si des heures sont déjà comptées |
| Conditions du vacataire | Le serveur veut les trois champs ensemble. On ne peut pas enregistrer le tarif seul |
| Fin de contrat plus tardive que prévu | Refusée : prolonger, c'est renouveler |
| Contrat déjà terminé, ou fin déjà notée | Plus de bouton « Terminer » |
| Même date de naissance et même nom | Doublon probable. Sans date de naissance (un parent), le serveur ne vérifie rien : l'app fait chercher la personne d'abord |
| Date de naissance connue | Peut être corrigée, pas effacée. 1 174 personnes n'en ont pas |
| Ancien étudiant devenu personnel | Sa fiche se modifie avec le droit du personnel : le serveur décide, l'app affiche son refus |
| Droit limité à une promotion | Les boutons suivent la portée du droit. Les listes sont déjà filtrées par le serveur |
| Aucune année prévue ou ouverte | P3 et P5 l'expliquent et bloquent l'envoi |
| Deux recherches rapides | Un court délai avant l'appel ; une vieille réponse est ignorée |
| Coupure pendant un import | L'app ne renvoie jamais seule : elle dit de vérifier dans l'annuaire avant de recommencer |

## 8. Notifications

| Événement | Qui la reçoit | Page ouverte |
|---|---|---|
| `CONTRACT_ENDING` : un contrat finit bientôt | Décidé par le backend | P2, la fiche de la personne |

La réception des notifications viendra avec le module NOT. La page qu'elle doit ouvrir existera déjà.

## 9. Hypothèses et points ouverts

| Point | Ce qu'il dit | Ce que fait le plan |
|---|---|---|
| A1 | Les contrats se gèrent même sans année ouverte | P4 et les contrats ne dépendent pas de l'année. Seule l'inscription d'un étudiant en dépend |
| A5 | Une fin de contrat bloque l'accès du personnel, pas celui d'un parent ou d'un ancien étudiant | La confirmation le précise |
| O1 | Les paiements des vacataires sont en discussion | Seul le tarif est saisi ici |
| O8 | Qui a quel droit ? | Rien n'est écrit en dur |
| O11 | Qui s'occupe de la loi sur les données personnelles ? | Aucune donnée personnelle gardée sur l'appareil ni dans une adresse de page |

## 10. Hors périmètre

- Comptes, invitations, rôles, désactivation d'un compte (ACC).
- Résultats, départ et retour d'un étudiant, réinscription, choix de parcours (YEA). La fiche les **montre** seulement.
- Réaffecter une séance (PRG et PRS). Heures et montants des vacataires (FIN).
- Ajouter une nationalité, un diplôme, un domaine ou une catégorie : l'API ne le permet pas.
- Import Excel du personnel ou des parents : l'API n'accepte que les étudiants.
- Fusionner deux fiches en double, et photos : l'API ne les prévoit pas.
- Notes, présence et emploi du temps d'un étudiant.

## 11. Ordre de travail

Chaque étape fonctionne et peut être relue seule.

| | Étape | Résultat visible |
|---|---|---|
| ☑ 1 | **Préparation** : lecture de la structure dans `core`, droits, entrée du menu, modèles et vérification des réponses | L'app marche comme avant, « Personnes » apparaît |
| ☑ 2 | **P1 Annuaire** : recherche, filtres, pagination, tableau et cartes | On retrouve une personne |
| ☑ 3 | **P2 Fiche** : en-tête, frise de vie, modification de l'identité, « Ma fiche » | L'histoire d'une personne |
| ☑ 4 | **Contrats** sur P2 : ligne de temps, créer, renouveler, conditions, dates | Deux contrats qui se suivent |
| ☑ 5 | **Terminer un contrat** : liste de contrôle | Refus avec les séances, puis réussite |
| ☑ 6 | **Famille et compétences** sur P2 | Un contact principal remplacé |
| ☑ 7 | **P3 et P4** : créer un étudiant, un membre du personnel, doublons | Une arrivée complète |
| ☑ 8 | **P5 Import Excel** | 2 erreurs affichées, puis un fichier accepté |
| ☑ 9 | **P6 Dossiers à compléter** | Les nombres baissent |
| ☑ 10 | **Contrôles finaux** : lint, tests, build, 360 px, clavier, deux langues, faux serveur | Tout passe |
| ☑ 11 | **`LEARNED_CONCEPT.md`** du module | Tu peux expliquer ton code |

Les essais se feront avec des données inventées : l'import et les contrats écrivent pour de bon, et l'API ne permet pas de les effacer.

### Ce qui a changé pendant le travail

| Changement | Pourquoi |
|---|---|
| « Anciens » (P1) montre un nombre, mais ne filtre pas | L'API ne sait donner que les étudiants actuels, ou tous. Demande B8, facultative |
| La liste de contrôle est une molécule, pas un organisme | Elle est utilisée dans un formulaire, qui est déjà un organisme |
| Nouvelle molécule : les étapes 1, 2, 3 | Se situer dans P3 et P4 |
| Nouvel atome : un lien qui a l'aspect d'un bouton | « Nouvel étudiant » ouvre une page : c'est un lien |
| Nouvelle directive : le focus va sur le titre de l'étape | Au clavier, on ne perd plus sa place |

## 12. Questions pour le développeur

Approuver le plan accepte les réponses recommandées.

| N° | Question | Réponse recommandée |
|---|---|---|
| Q1 | Chacun doit-il pouvoir ouvrir **sa propre fiche**, en lecture, depuis son profil ? La spécification ne le dit pas clairement, mais l'API l'autorise. Un membre du personnel n'y verrait pas son contrat, car l'API le réserve à `PERSONNEL.VOIR`. | **Oui**, en lecture seule. C'est la même page, sans les boutons |
| Q2 | L'API ne fournit pas de **modèle Excel** pour les étudiants. Où le mettre ? | **Dans l'app**, un modèle français et un anglais, vides, avec les 10 colonnes que le backend accepte. Si une colonne change côté backend, il faudra aussi changer ces fichiers |
| Q3 | Avant de **créer un parent**, faut-il obliger à chercher s'il existe déjà ? Sans date de naissance, le serveur ne voit pas les doublons. | **Oui**. Le bouton « Créer » apparaît après une recherche |
| Q4 | Le **tarif horaire** doit-il être visible sur la fiche ? | **Oui**, seulement pour ceux qui ont `PERSONNEL.VOIR`. L'API ne le donne à personne d'autre |
