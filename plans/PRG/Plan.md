# Plan du module PRG : programme, activités, emploi du temps et groupes

31 décembre 2026. Écrit à partir du fichier `openapi.json` du backend et de son code. **Mis à jour le même jour avec le commit `5b856bc`.**

**Statut : approuvé le 1er janvier 2027**, avec les réponses recommandées aux questions Q1 à Q6. **Les quinze étapes sont faites** : les deux premières parties sont relues, la troisième attend ta relecture.

**Ce que la mise à jour change** (le backend a répondu aux six demandes) :

| Sujet | Avant | Maintenant |
|---|---|---|
| Champs toujours présents (B1) | L'app devait deviner | C'est écrit dans `openapi.json` |
| Ouvrir une séance (B2) | Refusée aux étudiants et aux parents | **Ouverte** à l'étudiant qui participe et à ses parents, sans le motif d'annulation. P5 devient une page pour tous |
| Conflit d'horaire (B3) | Une phrase à découper | L'activité, le début, la fin et la personne arrivent séparés |
| Répartir une classe (B4) | Un envoi par groupe, avec un risque de laisser un étudiant sans groupe | **Un seul envoi pour toute la classe** : tout est enregistré, ou rien |
| Ancienne version d'une UE (B5) | Visible seulement en ouvrant « Remplacer » | Une étiquette sur la carte du programme. La nouvelle version reste à choisir, car la base ne garde pas le lien |
| Choisir un intervenant (B6) | À décider | **Pas de nouvel appel.** Qui planifie doit avoir aussi `PERSONNEL.VOIR` |
| Séance annulée à la même heure | Mon premier plan disait que l'heure restait prise | **C'était une erreur** : l'heure est de nouveau libre |

Statut des étapes : ☐ à faire · ☑ fait

## 1. Résumé

- **Ce que fait le module** : tenir le catalogue des UE (unités d'enseignement) et des modules, composer le programme de chaque classe, créer les activités, planifier leurs séances, former les groupes de Prosit, et montrer à chacun son emploi du temps.
- **Pour qui** : l'administration prépare. Étudiants, parents et personnel consultent leur emploi du temps.
- **Mots à ne pas confondre** : une **activité** est « Anglais, 40 heures dans l'année ». Une **séance** est « lundi 12 janvier, de 8 h à 10 h ».
- **Backend** : rien ne bloque et rien n'est en attente. Les réponses sont dans `BACKEND_REQUEST.md`.

**Vraies données** (comptées, sans lire de fiche) :

| Sujet | Nombre | Conséquence |
|---|---|---|
| Programme 2026-2027 | Rempli pour les 5 classes : 49 UE | On peut planifier tout de suite |
| Activités et séances 2026-2027 | **Aucune** | L'emploi du temps sera vide au début. L'état vide doit être soigné |
| Séances passées | 318, toutes en 2024, dans 67 activités | Servent à relire une vraie semaine |
| Modules sans crédits | **95 sur 145** | Seules 23 des 49 UE de cette année ont un total de crédits connu (Q1) |
| Groupes de Prosit | Aucun | |
| Bâtiments | Aucun | Une séance où l'étudiant signe seul demande un bâtiment. Aucun des 14 types ne le demande aujourd'hui |

## 2. Exigences

| Exigence | Ce qu'elle demande | Où | Test qui le prouve |
|---|---|---|---|
| PRG-01 | Un catalogue d'UE et de modules. Les crédits sont sur les modules, l'UE en fait la somme | P7 | Le total est « inconnu » s'il manque un crédit, jamais une fausse somme |
| PRG-02 | Changer les modules d'une UE crée une nouvelle version. Les anciens programmes gardent l'ancienne | P7, P6 | Le formulaire appelle « nouvelle version », pas « modifier » |
| PRG-03 | Le programme d'une classe : UE, modules, semestre, dominantes. Seulement pour une année prévue ou ouverte | P6 | Aucun bouton sur une année fermée. Dominantes absentes en X1, X2, X3 |
| PRG-04 | En cours d'année, ajouter, remplacer ou retirer, tant qu'il n'y a ni séance passée ni note | P6 | Le refus nomme ce qui bloque |
| PRG-05 | Une liste de types d'activité que l'on peut compléter, avec leur comportement | P8 | Comportement verrouillé dès qu'une activité utilise le type |
| PRG-06 | Une activité a un type, un nom, un site, des promotions, parfois un module et un total d'heures | P4 | Le formulaire ne montre que ce que le type demande |
| PRG-07 | Une activité qui n'est pas un cours n'a pas de module | P4 | « Conférence » ne propose pas de module |
| PRG-08 | Plusieurs promotions du même département, plusieurs intervenants | P4, P5 | Une conférence X1 et X2 avec deux intervenants |
| PRG-09 | Les participants sont calculés, pas saisis | P3 | Liste en lecture seule |
| PRG-10 | Pas deux séances en même temps pour la même personne | P5 + backend | Le refus nomme l'autre activité, son heure et qui est pris |
| PRG-11 | Un intervenant doit avoir un contrat ce jour-là | P5 + backend | Le refus nomme la personne et la séance |
| PRG-12 | Avant son début, une séance se change ou s'annule avec un motif. Annulée, elle reste visible | P5, P1 | Le bouton disparaît au début de la séance. Nom barré et motif |
| PRG-13 | Une séance qui n'a pas eu lieu est marquée « non tenue » | P5 | Possible seulement après le début, motif obligatoire |
| PRG-14 | Comparer heures prévues, planifiées et faites, pour le personnel et les étudiants | P2, P3 | Une activité sans total prévu n'a pas de faux objectif |
| PRG-15 | Chacun voit son emploi du temps. Les personnes autorisées voient celui d'une classe, d'un département, d'un site | P1 | Un étudiant n'a pas le choix « Classe » |
| PRG-16 | Le personnel crée les groupes : Prosit (année ou certaines UE), et projets | P9, **en partie** | Aucun bouton pour un étudiant. Un seul envoi pour toute la classe. **Groupes de projet : module EVA**, car l'API les attache à une évaluation |
| PRG-17 | Un seul groupe par étudiant pour le même but | P9 | Le refus nomme l'étudiant et son groupe |
| PRG-18 | Une activité en groupes dit lesquels participent | P4, P3 | Choix des groupes visible pour « Prosit » seulement |
| PRG-19 | Une activité a une ou plusieurs séances, chacune sur un seul jour | P5 | Fin avant le début : refusée dans le formulaire. Série de 20 séances |

### Autres règles concernées

| Exigence | Ce qu'elle demande | Où |
|---|---|---|
| GEN-01 | Rien n'est effacé. L'écran dit « Supprimer », l'API range | P3, P6 à P9 |
| GEN-03, GEN-04 | Une séance commencée est verrouillée. Un droit spécial permet de la corriger, avec un motif | P5 |
| GEN-06 | On écrit dans une année prévue ou ouverte, jamais dans une année fermée | Partout |
| GEN-08 | Un refus dit quelle règle l'empêche | Avis de règle, déjà construit |
| PRS-01 | Le nombre de signatures et leurs heures se fixent à la planification | P5 |
| USR-09 | Avant de finir un contrat, on confie les séances à quelqu'un d'autre | Fiche d'une personne : chaque séance qui bloque ouvre P5 |

### Situations « terminé quand »

| Situation | Où |
|---|---|
| Une conférence pour X1 et X2 avec deux intervenants est planifiée une fois et apparaît dans les deux emplois du temps | P4, P5, P1 |
| L'anglais est planifié une fois avec 40 heures. Ses séances de chaque semaine apparaissent, et les heures faites sont comparées aux 40 | P5 (série), P3 |
| Planifier un enseignant déjà pris est refusé, avec le nom de l'autre séance | P5 |
| Changer l'heure d'une séance commencée depuis dix minutes est refusé, sauf droit spécial et motif | P5 |

## 3. Pages

| Droit | Ce qu'il permet |
|---|---|
| `COURS.VOIR`, `COURS.CREER`, `COURS.MODIFIER`, `COURS.DESACTIVER` | Lire et tenir le catalogue. Le dernier supprime aussi un type d'activité |
| `PROGRAMME.VOIR`, `PROGRAMME.MODIFIER` | Lire et changer le programme d'une classe |
| `ENSEIGNEMENT.PLANIFIER` | Créer, changer et supprimer une activité, tenir les types |
| `SESSION.CREER`, `SESSION.ANNULER` | Planifier et déplacer. Annuler ou marquer « non tenue » |
| `ENSEIGNEMENT.CORRIGER_SESSION` | Corriger une séance commencée |
| `ENSEIGNEMENT.VOIR_PLANNING`, `ENSEIGNEMENT.VOIR_HEURES` | Voir les emplois du temps des autres, voir les heures |
| `GROUPE.VOIR`, `GROUPE.CREER`, `GROUPE.MODIFIER` | Lire et former les groupes |

**Sans aucun de ces droits**, un étudiant, un parent ou un intervenant voit ce qui le concerne.

| Page | Adresse | Qui la voit | Question | Action principale |
|---|---|---|---|---|
| P1 Emploi du temps | `/timetable`, `/timetable/students/:personId` | Tous. Un parent : celui de son enfant | « Que se passe-t-il, quand et où ? » | Ouvrir une séance |
| P2 Activités | `/activities` | `VOIR_PLANNING`, `VOIR_HEURES`, `PLANIFIER`, ou le personnel | « Quelles activités prennent du retard ? » | Nouvelle activité |
| P3 Une activité | `/activities/:id` | Ceux qui l'ont dans leur portée, et ses intervenants | « Où en sont les heures ? » | Planifier des séances |
| P4 Nouvelle activité | `/activities/new` | `PLANIFIER` | « Que veut-on organiser, et pour qui ? » | Créer |
| P5 Une séance | `/sessions/:id` | Comme P3, et **l'étudiant qui participe et ses parents** | « Qui, quand, où, dans quel état ? » | Selon l'état |
| P6 Programme d'une classe | `/programme`, `/programme/:placementId` | `PROGRAMME.VOIR`, les étudiants de la classe et leurs parents | « Que suit cette classe, et quand ? » | Ajouter une UE |
| P7 Catalogue | `/catalogue` | `COURS.VOIR` | « Quelles UE et quels modules existent ? » | Nouvelle UE |
| P8 Types d'activité | `/activities/types` | `PLANIFIER` ou `COURS.DESACTIVER` | « Que demande chaque type ? » | Nouveau type |
| P9 Groupes de Prosit | `/programme/:placementId/groups` | `GROUPE.VOIR`. Un étudiant voit seulement le sien | « Qui travaille avec qui ? » | Enregistrer les groupes |

**Maquettes utilisées**

| Fichier | Ce que j'en garde | Ce que je change, et pourquoi |
|---|---|---|
| `Admin_attendance_view.png` | Recherche, bouton de création, filtres par état avec leur nombre, cartes de séance : pour P2 et P3 | Pas de code : l'étudiant signe sans code (PRS-02). « Delete » devient « Annuler la séance » (PRG-12). L'anneau de présence attend le module PRS |
| `Add_CCTL.png` | Les étapes numérotées, « Annuler » et « Continuer » : pour P4 | Rien d'autre |
| `dashboard_start.png` | Le salut et la place de l'accueil | Ajout de la prochaine séance |

Les autres pages sont **nouvelles**.

### P1 : Emploi du temps

- **Téléphone** : une bande de jours en haut, avec des points selon le nombre de séances. Dessous, le **ruban du jour** : la hauteur d'un bloc suit sa durée. Le temps libre est écrit : « 2 h libres ». On change de jour en glissant le doigt ou avec des boutons.
- **Grand écran** : la **grille de la semaine**, sept jours, à l'heure réelle.
- Une ligne montre l'heure actuelle. La séance en cours est le seul panneau sombre, avec le temps restant.
- **Chaque bloc** : nom, heure, intervenants, type avec icône et mot. L'état a aussi une icône et un mot : prévue, en cours, terminée, annulée (nom barré), non tenue.
- **Appuyer sur un bloc** ouvre un panneau de détail : en bas sur téléphone, à droite sur grand écran.
- **Autres vues**, avec `VOIR_PLANNING` : une classe, un département, un site. La **vue en couloirs** pose une ligne par classe pour les comparer. Sur un téléphone, elle défile dans son cadre.
- **Vue en liste** toujours disponible : c'est celle des lecteurs d'écran.
- **Chevauchements** : si le choix d'une dominante crée un conflit après coup, un avertissement donne le nombre et la liste.
- La vue, la classe et la date sont dans l'adresse. Aucun nom n'y est.
- **Vide** : « Aucune séance cette semaine », avec la prochaine si elle existe dans les 92 jours.

### P2 : Activités

- **Élément principal** : la liste des **barres d'heures**. Le repère est le total prévu ; la barre montre les heures planifiées et faites.
- **Ordre** : celles à qui il manque le plus d'heures à planifier d'abord. Celles sans total prévu à la fin, avec les mots « Total non prévu ».
- Filtres dans l'adresse : année, classe, type, recherche.
- **Sans `VOIR_HEURES`** : mêmes cartes, sans les barres.
- Téléphone : des cartes. Grand écran : un tableau avec les barres dedans.

### P3 : Une activité

- **Élément principal** : des **anneaux** : prévu, planifié, fait. Sans total prévu, deux grands nombres à la place.
- « Heures des étudiants » et « heures du personnel » sont séparées : avec deux intervenants, une séance de 2 h compte 4 h pour le personnel.
- Dessous : les séances, dans l'ordre, filtrées par état avec leur nombre. Puis les participants et les groupes.
- **Changer** : le nom et les heures toujours. Le reste tant qu'aucune séance n'a commencé. Le type tant qu'il n'y a aucune séance. Le formulaire ferme les autres champs et dit pourquoi.
- **Supprimer** : refusé s'il reste des séances à venir, avec leurs dates.

### P4 : Nouvelle activité

1. **Quoi ?** Le type, choisi sur des cartes avec leur icône.
2. **Pour qui ?** L'année, les classes, le site, puis seulement ce que le type demande : module, groupes ou entreprises. Une entreprise absente s'ajoute ici.
3. **Nom et heures**, puis un résumé avant de créer. Ensuite, l'app propose « Planifier des séances ».

- Le module vient du programme d'une des classes choisies.
- **Sorties** : on peut créer l'activité, mais l'API refuse ses séances tant que le budget n'est pas accordé. L'app l'explique. Accorder un budget est dans le module FIN.

### P5 : Une séance, et la planification

**Planifier**, depuis P3 :

- Une date, un début, une fin, les intervenants, et une note.
- **« Répéter chaque semaine »** jusqu'à une date. L'app montre toutes les dates et on peut en enlever une. 60 séances au plus par envoi.
- **Tout est enregistré, ou rien.** Si des dates sont refusées, l'app montre lesquelles et pourquoi : « 12 janvier : X1 a déjà Anglais, de 8 h à 10 h ». Elle propose de les enlever, puis de renvoyer.
- **Choisir un intervenant** demande `PERSONNEL.VOIR`. Sans ce droit, le champ est fermé et l'app dit pourquoi. Une activité sans présence, comme une rencontre PDD, se planifie quand même.
- **Signatures** : une seule par défaut, qui vaut toute la séance. On peut en mettre plusieurs. L'app vérifie que leur somme égale la durée : 3 h + 1 h = 4 h.
- Si le type dit « l'étudiant signe seul », un bâtiment et les heures de chaque signature sont demandés. S'il n'y a pas de bâtiment, l'app propose d'en créer un dans la structure.

**Agir sur une séance** :

| État | Actions |
|---|---|
| Pas commencée | Déplacer ou changer (`SESSION.CREER`). Annuler avec un motif (`SESSION.ANNULER`) |
| Commencée ou finie | Corriger avec un motif (`CORRIGER_SESSION`). Marquer « non tenue » avec un motif (`SESSION.ANNULER`, ou un intervenant jusqu'à un jour après) |
| Annulée ou non tenue | Aucune. Le motif est visible pour le personnel seulement |

- La confirmation dit que les personnes concernées seront prévenues, sauf pour une année prévue.
- **Un étudiant ou un parent** voit la même page en lecture seule : ni bouton, ni motif d'annulation, ni lien vers l'activité, car le serveur la leur refuse.
- **Séance introuvable** : l'étudiant a peut-être changé de groupe depuis. L'app le dit et propose son emploi du temps.

### P6 : Programme d'une classe

- **Élément principal** : une **carte en deux semestres**. Chaque UE est un bloc, avec ses modules dedans. Sa taille suit ses crédits (Q1).
- X1 suit les semestres 1 et 2, X2 les semestres 3 et 4, etc. C'est vrai pour **toutes** les lignes de la base. L'app propose donc ces deux-là d'abord, et laisse les autres disponibles.
- En X4 et X5, une étiquette dit quelle dominante suit l'UE. « Toute la classe » sinon.
- **Ajouter** une UE du catalogue, **changer** son semestre ou ses dominantes, **remplacer** par la nouvelle version ou une autre UE, **supprimer** du programme.
- **« Ancienne version »** : une étiquette sur l'UE, avec « Remplacer ». L'app propose d'abord les UE qui ont le même numéro, avec leurs modules, et c'est l'utilisateur qui choisit. Sur une année fermée, l'étiquette n'apparaît pas : garder l'ancienne version y est normal.
- **Téléphone** : un semestre sous l'autre, avec des barres de crédits.
- Un étudiant ouvre directement « Mon programme », en lecture seule.

### P7 : Catalogue

- **Élément principal** : une **barre en parties** : modules avec crédits, et modules sans crédits. Appuyer sur « sans crédits » filtre la liste : 95 modules à compléter, avec « Enregistrer et passer au suivant ».
- Deux onglets : UE et modules. Recherche dans chacun.
- **Avant de fixer un crédit**, l'app prévient : dans une UE, il ne changera plus.
- **Changer les modules d'une UE** crée une version. Une comparaison montre les modules ajoutés et enlevés. L'app rappelle que les programmes actuels gardent l'ancienne, avec un lien pour les mettre à jour un par un.

### P8 : Types d'activité

- Une carte par type, avec ce qu'il demande en icônes et en mots : module, groupes, coût, entreprise, budget, présence.
- Un type déjà utilisé : seul son nom change. Celui des soutenances ne se supprime pas.

### P9 : Groupes de Prosit

- **Élément principal** : le **tableau des groupes**, une colonne par groupe, et une colonne « Sans groupe » avec leur nombre.
- On coche des étudiants, puis « Déplacer vers » (Q2). Rien ne part avant « Enregistrer ».
- **« Enregistrer » envoie tous les groupes modifiés en une fois** : tout est enregistré, ou rien. On peut donc échanger deux étudiants sans risque. Un refus nomme chaque étudiant, et le tableau garde ce qui a été préparé.
- Un groupe vaut pour toute l'année, ou pour certaines UE.
- Après sa première séance, un groupe peut accueillir quelqu'un, mais personne ne peut le quitter. L'app l'explique.
- **Téléphone** : un groupe à la fois, choisi en haut.

### États, identiques partout

Squelette de la vraie forme, vide avec l'action à faire, erreur avec « Réessayer », refus expliqué avec la saisie gardée, hors ligne sans donnée privée et envois bloqués, confirmation seulement après la réponse du serveur.

## 4. Navigation

- **Nouvelle entrée du menu « Emploi du temps »**, pour tous.
- **Nouvelle entrée « Enseignement »** : Activités, Programmes, Catalogue, Types d'activité, selon les droits. Un étudiant y voit « Mon programme ».
- P1 → P5 → P3. P2 → P3 → planifier. P6 → P9, et P6 → P7 pour une UE.
- **Accueil** : la **prochaine séance** devient l'élément principal pour qui en a une, avec le ruban du jour dessous (Q3). Un raccourci par enfant pour un parent.
- **Fiche d'une personne** : « Voir l'emploi du temps » pour un étudiant. Chaque séance qui bloque la fin d'un contrat ouvre P5.
- **Parcours d'un étudiant et page d'une promotion** : un lien vers le programme de la classe.

## 5. Composants

**Réutilisés** : modèle de page, étapes, choix avec dessins, liste avec recherche, barre en parties, tableau, pagination, panneau, confirmation, barre du bas, avis de règle, étiquette d'état, états vide et erreur, squelette, fil d'Ariane.

**Complétés** : l'étiquette d'état reçoit les états d'une séance. Le modèle d'un parcours garde le numéro de la classe dans l'année, déjà donné par l'API.

| Nouveau, dans `shared/ui` | Niveau | Sert à |
|---|---|---|
| Barre à repère | Atome | P2 |
| Anneaux | Molécule | P3 |
| Bande de jours | Molécule | P1 |
| Pile d'initiales | Molécule | P3, P5, P9 |
| Comparaison avant et après | Molécule | P7, P5 |
| Ruban du jour, grille de la semaine, vue en couloirs | Organismes | P1, accueil |
| Panneau « prochaine séance » | Organisme | Accueil |
| Carte en deux colonnes | Organisme | P6 |
| Tableau de groupes | Organisme | P9 |

Les calculs de position (blocs, trous, séances côte à côte) sont dans des fichiers à part, testés.

| Nouveau, dans `features/teaching` | Niveau |
|---|---|
| Carte d'activité, carte de séance, carte de type, bloc d'UE, lignes de signatures | Molécules |
| Formulaires (activité, séance et série, UE, module, type, groupe, motif), détail d'une séance | Organismes |

**Dans `core/sessions`** : le modèle d'une séance, sa vérification et ses textes, car l'accueil et ce module s'en servent. **Dans `core/http`** : la lecture d'une erreur garde aussi le conflit d'horaire.

**Aucune bibliothèque à ajouter.** `@angular/cdk` et `@angular/aria` sont déjà là.

## 6. Données

**Existe**, vérifié dans `openapi.json` (adresses après `/api/v1`) :

| Sujet | Appels |
|---|---|
| Modules | `GET` et `POST /modules`, `PUT /modules/{id}`, `POST /modules/{id}/archive` |
| UE | `GET` et `POST /teaching-units`, `GET` et `PUT /teaching-units/{id}`, `POST` sur `/versions` et `/archive` |
| Programme | `GET` et `POST /placements/{id}/programme`, `PUT /placements/{id}/programme/{unitId}`, `POST` sur `/replace` et `/archive` |
| Types | `GET` et `POST /activity-types`, `PUT /activity-types/{id}`, `POST /activity-types/{id}/archive` |
| Activités | `GET` et `POST /activities`, `GET` et `PUT /activities/{id}`, `POST /activities/{id}/archive`, `GET /activities/{id}/participants` |
| Heures | `GET /activities/{id}/hours`, `GET /hours/activities` |
| Séances | `GET` et `POST /activities/{id}/sessions`, `GET` et `PUT /sessions/{id}`, `POST` sur `/cancel` et `/not-held` |
| Emplois du temps | `GET /me/timetable`, `GET /students/{id}/timetable`, `GET /timetable`, `GET /timetable/overlaps` : 92 jours au plus |
| Groupes | `GET` et `POST /placements/{id}/groups`, `PUT /groups/{id}`, `POST /groups/{id}/archive`. **Nouveau** : `PUT /placements/{id}/groups/members`, 50 groupes et 100 étudiants par groupe au plus |
| Entreprises | `GET` et `POST /companies`, `GET /business-sectors` |
| Déjà lus | Années, classes d'une année, sites, bâtiments, semestres, dominantes, personnel, étudiants d'une année, enfants |

**Manque** : rien. Réponses du backend, commit `5b856bc` :

| N° | Demande | Réponse | Ce que fait l'app |
|---|---|---|---|
| B1 | Dire quels champs sont toujours présents | **Fait**, pour les 22 réponses | Un champ obligatoire absent est une erreur. Peuvent être vides : les crédits, le code et le titre anglais, le total d'heures, le module, et les noms de personnes |
| B2 | Laisser un étudiant et ses parents lire une séance | **Fait** | P5 s'ouvre pour eux, sans le motif |
| B3 | Séparer les informations d'un conflit | **Fait**, sous le nom `overlap` | L'app écrit sa propre phrase, dans la langue de l'utilisateur |
| B4 | Enregistrer plusieurs groupes en une fois | **Fait** | Un seul envoi, avec seulement les groupes modifiés |
| B5 | Dire si une UE a une version plus récente | **Fait en partie** : `archived`. Pas le numéro de la suivante | L'étiquette vient de là. L'utilisateur choisit la nouvelle version |
| B6 | Donner la liste des intervenants à qui planifie | **Pas de code**, décision du backend | Le champ demande `PERSONNEL.VOIR` |

Pour connaître l'état d'une séance, l'app lit `state`. Le champ `cancelled` n'est pas marqué comme toujours présent.

## 7. Règles et cas particuliers

| Cas | Ce que fait l'app |
|---|---|
| Heure affichée | Toujours l'**heure de l'école**, même pour un parent à l'étranger (Q4) |
| Enseignant ou classe déjà pris | Refus `SESSION_OVERLAP` : l'app nomme l'autre activité, son heure et qui est pris. Jamais le nom d'un étudiant |
| Intervenant sans contrat ce jour-là | Refus `HOST_WITHOUT_CONTRACT`, avec la date en faute |
| Séance qui passe minuit | Impossible : une sortie de trois jours a trois séances |
| Séance dans le passé | Refusée : on planifie avant le début |
| Deux séances de la même activité à la même heure | Refus `SESSION_TIME_TAKEN`. Une séance annulée ou non tenue ne compte pas : on peut en planifier une autre à la même heure |
| La séance commence pendant que je la modifie | Refus `SESSION_STARTED`. La page relit et montre les bonnes actions |
| Corriger une séance finie | Motif obligatoire. Impossible de la déplacer dans le futur |
| Marquer « non tenue » alors qu'une signature a été ouverte | Refus `SIGNATURE_ALREADY_OPENED` expliqué |
| Réponse perdue pendant l'envoi d'une série | Jamais renvoyée toute seule. L'app relit les séances d'abord |
| UE déjà enseignée | On ne peut plus la déplacer ni la retirer. Sa **nouvelle version** peut encore la remplacer, si elle garde les modules déjà enseignés |
| Deux UE avec le même numéro | Refusées pour les mêmes étudiants. 11 numéros sont en double dans le catalogue : l'app montre toujours les modules à côté |
| Deux classes de semestres différents dans une activité | Accepté. Le module vient d'une seule des classes |
| Classes de deux départements | Refus `ACTIVITY_CLASSES_DIFFER`. L'app ne propose que celles du même département |
| Déplacer un étudiant d'un groupe à l'autre | Un seul envoi avec les deux groupes. Le serveur regarde le résultat final |
| Quitter un groupe qui a déjà eu une séance | Refus `GROUP_ALREADY_STARTED`, même pour aller dans un autre groupe : ses séances passées disparaîtraient |
| Groupe de toute l'année et groupe d'une UE | Un étudiant ne peut pas être dans les deux : « toute l'année » couvre toutes les UE. L'app le dit à la création |
| Quelqu'un change les groupes pendant que je prépare | L'app relit avant d'enregistrer. Si les groupes ont changé, elle le dit et n'envoie rien, comme pour les droits d'un rôle |
| Intervenant sans nom dans la base | Dans un conflit, le serveur écrit « null null ». L'app écrit « Nom inconnu » à la place |
| Étudiant parti ou arrivé en cours d'année | Le serveur calcule. L'app n'ajoute rien |
| Emploi du temps trop grand | Refus `TIMETABLE_TOO_LARGE` : l'app demande un filtre |
| Année prévue | Visible seulement par ceux qui la préparent. Personne n'est prévenu |

## 8. Notifications

| Événement (NOT-03) | Qui la reçoit | Page ouverte |
|---|---|---|
| Séances planifiées : un seul message pour toute une série | Étudiants et intervenants | La séance |
| Séance déplacée | Les mêmes, et l'intervenant retiré | La séance |
| Séance annulée | Étudiants et intervenants | La séance |

Le backend les envoie déjà. Ce module prépare la page P5. La route `/open` et le centre de notifications sont dans le module NOT. L'étudiant peut maintenant ouvrir la séance. Les parents ne reçoivent pas ces messages : ils voient l'emploi du temps de leur enfant.

## 9. Hypothèses et points ouverts

| Point | Ce qu'il dit | Ce que fait le plan |
|---|---|---|
| A9 | Une activité a lieu sur un seul site, pour les étudiants de ce site | Un seul site par activité |
| A10 | Les heures des signatures font la durée de la séance | Vérifié dans le formulaire |
| A12 | Chaque intervenant est crédité | Heures du personnel séparées sur P3 |
| O2 | Combien de signatures, et combien de temps ? L'école en discute | Réglable par séance, une par défaut |
| O8 | **Qui a quel droit ?** | Aujourd'hui, **seul l'Administrateur peut planifier**. « Responsable des appréciations » tient le programme. Les pilotes et le Responsable de formation n'ont aucun droit ici. À régler dans « Rôles ». **Donner `SESSION.CREER` demande de donner aussi `PERSONNEL.VOIR` sur toute l'école**, donc de montrer l'annuaire du personnel : à décider avec l'école |

## 10. Hors périmètre

- Signer, ouvrir une signature, fixer les statuts, heures de chaque enseignant : module PRS. Avant lui, les « heures faites » resteront à 0 pour cette année.
- Groupes de projet et évaluations : module EVA.
- Demander ou accorder le budget d'une sortie : module FIN.
- Copier le programme d'une année à l'autre : la spécification ne le demande pas et l'API n'a pas d'appel pour cela (Q5).
- Jours fériés, salles, export vers un agenda : absents de la spécification.

## 11. Ordre de travail

Chaque étape fonctionne et peut être relue seule.

| | Étape | Résultat visible |
|---|---|---|
| ☑ 1 | **Préparation** : droits, menu, adresses, modèles, vérification des réponses, `core/sessions` | « Enseignement » apparaît |
| ☑ 2 | **P7 Catalogue** : UE, modules, crédits manquants, versions | On complète les 95 crédits |
| ☑ 3 | **P6 Programme**, lecture | Les 5 classes, et « Mon programme » |
| ☑ 4 | **P6 Changer** : ajouter, déplacer, remplacer, supprimer | Un programme modifié |
| ☑ 5 | **P8 Types d'activité** | Les 14 types et leur comportement |
| ☑ 6 | **P4 et P3** : créer, lire, changer, supprimer une activité | « Anglais, 40 h » existe |
| ☑ 7 | **P5 Planifier** : une séance, une série, les refus | L'anglais de chaque semaine |
| ☑ 8 | **P5 Agir** : déplacer, annuler, non tenue, corriger | Une séance annulée reste visible |
| ☑ 9 | **P1 Emploi du temps** : ruban, semaine, liste, détail | Chacun voit sa semaine |
| ☑ 10 | **P1 Autres vues** : classe, département, site, couloirs, chevauchements | Comparer X1 à X5 |
| ☑ 11 | **P2 Activités** : heures, filtres, recherche | Les retards en premier |
| ☑ 12 | **P9 Groupes** | Une classe répartie |
| ☑ 13 | **Accueil et liens** : prochaine séance, fiche, parcours, promotion | L'accueil répond « quoi maintenant ? » |
| ☑ 14 | **Contrôles finaux** : lint, tests, build, 360 px, clavier, deux langues, hors ligne, faux serveur | Tout passe |
| ☑ 15 | **`LEARNED_CONCEPT.md`** du module, et mise à jour des précédents | Tu peux expliquer ton code |

**Les écritures se testeront sur un faux serveur, avec des données inventées.** Dans la vraie base, planifier une séance prévient de vraies personnes, et rien ne s'efface.

### Écarts avec le plan, première partie

| Prévu | Fait | Pourquoi |
|---|---|---|
| `core/sessions` à l'étape 1 | Repoussé à l'étape 7 | Rien ne s'en sert encore : ce serait du code mort |
| Lecture du conflit d'horaire dans `core/http` à l'étape 1 | Repoussée à l'étape 7 | Même raison |
| Une étiquette « dominante » | Le mot « spécialité » | C'est le mot déjà utilisé dans l'app. Certains messages du serveur disent encore « dominante » |
| Appuyer sur les deux parties de la barre du catalogue | Seule « sans crédits » se choisit | L'API ne sait pas filtrer les modules qui ont des crédits |
| Verrou visible d'avance sur un type utilisé | Visible après le premier refus | L'API ne dit pas d'avance qu'un type est utilisé. Le formulaire prévient avant |
| Rien de prévu | La fiche d'une spécialité est passée de `features/structure` à `core` | Le programme en a besoin aussi, et une partie de l'app n'a pas le droit d'en importer une autre |

### Écarts avec le plan, deuxième partie

| Prévu | Fait | Pourquoi |
|---|---|---|
| La liste des activités à l'étape 11 | Une première version simple : recherche, année, classe, type | Sans elle, on ne pourrait pas ouvrir une activité. Les barres d'heures et « les retards en premier » restent à l'étape 11 |
| Séance introuvable : proposer l'emploi du temps | L'app propose l'accueil | L'emploi du temps arrive à l'étape 9. Le lien sera changé à ce moment |
| Le mot « prévenir » dans une question de confirmation | La phrase est écrite en haut du panneau, avant le motif | Une seule étape au lieu de deux |
| Une réponse perdue : relire les séances | L'app relit les séances et bloque aussi le bouton | On ne risque pas d'enregistrer deux fois |
| Les participants toujours visibles sur l'activité | Cachés à un ancien intervenant | Le serveur les lui refuse. Le reste de la page s'ouvre quand même |
| Rien de prévu | La fiche d'un bâtiment est passée de `features/structure` à `core` | Une séance où l'étudiant signe seul en a besoin aussi |

**À savoir :** si deux membres du personnel portent le même nom, la liste des intervenants ne permet pas de les distinguer.

### Écarts avec le plan, troisième partie

| Prévu | Fait | Pourquoi |
|---|---|---|
| « Comparer les classes » partout | Seulement pour un département, ou si l'école n'en a qu'un de visible | Une séance ne dit pas son département. Deux départements peuvent avoir chacun une classe X1 |
| Toutes les activités d'une année | 500 au plus. Au-delà, l'app le dit | Pour mettre les retards en premier, il faut tout lire avant de trier |
| « Temps libre » entre deux séances | Seulement pour une personne ou une classe | Pour un département ou un site, « libre » ne veut rien dire |
| Les séances qui bloquent, sur la fiche d'une personne | À l'heure de l'école, avec un lien vers la séance | Même règle que partout (Q4). `LocalTimePipe`, devenu inutile, est supprimé |
| Rien de prévu | La fiche d'un enfant est passée de `features/home` à `core` | L'emploi du temps d'un parent en a besoin aussi |
| Rien de prévu | Sur l'accueil, l'app lit d'abord 7 jours, puis jusqu'à 92 jours si la semaine est vide | Moins de données sur un petit réseau |

**Les crédits ne comptent pas dans les notes.** Le backend calcule la lettre d'un module avec ses évaluations et leurs coefficients, puis celle de l'UE avec les lettres de ses modules. Un crédit manquant ne bloque donc aucune note. Le texte du catalogue, qui laissait croire le contraire, est corrigé. À retenir pour le module EVA.

**À savoir :** tout a été testé sur un faux serveur, avec des données inventées. Rien n'a été essayé avec le vrai backend.

## 12. Questions pour le développeur

Approuver le plan accepte les réponses recommandées.

| N° | Question | Réponse recommandée |
|---|---|---|
| Q1 | Le guide veut des UE **plus ou moins grandes selon leurs crédits**. Mais 26 des 49 UE de cette année n'ont pas de total connu. Que faire ? | **Une taille minimale et les mots « Crédits à compléter »**, avec un lien vers le catalogue pour qui peut les remplir. Jamais un nombre inventé |
| Q2 | Le guide parle de **glisser** les étudiants d'un groupe à l'autre. Le faire ? | **Non : des cases et « Déplacer vers »**, comme pour les résultats du module 4. Cela marche au doigt et au clavier, et on déplace cinq étudiants d'un coup. Tout part ensuite en un seul envoi |
| Q3 | L'accueil montre aujourd'hui l'**année ouverte** dans le panneau sombre. Un seul panneau sombre est permis par page. Lequel garder ? | **La prochaine séance pour qui en a une**, et l'année en petit dessous. Sans séance à venir, l'accueil ne change pas |
| Q4 | Un parent peut vivre dans un autre pays. Quelle heure montrer ? | **L'heure de l'école**, avec les mots « heure de Douala » si son appareil est réglé autrement. Une seule heure évite les erreurs |
| Q5 | Le programme de 2027-2028 sera vide : il faudra remettre environ 50 UE à la main. Prévoir une **copie de l'année précédente** ? | **Pas maintenant.** Ce n'est pas dans la spécification. Pose la question à l'école : si elle le veut, il faudra un appel du backend |
| Q6 | Ce module est le plus gros : 9 pages. Le livrer en une fois ? | **En trois parties, avec un arrêt pour que tu relises** : étapes 1 à 5, puis 6 à 8, puis 9 à 15 |
