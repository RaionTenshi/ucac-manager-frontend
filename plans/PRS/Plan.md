# Plan du module PRS : séances et présence

**État : approuvé.** La première partie (étapes 1 à 7) est codée et attend ta relecture. Plan du 1er janvier 2027, à partir de `openapi.json` et du code du backend, commit `90281d4`, qui répond à nos demandes.

## 1. Résumé

- **Ce que fait le module** : l'enseignant ouvre une signature, l'étudiant appuie sur « Je suis présent », puis l'enseignant vérifie les statuts. Chacun consulte ensuite les présences et les heures.
- **Pour qui** : étudiants et intervenants d'abord, sur leur téléphone. Parents et administration pour consulter.
- **Deux mots à ne pas confondre** : une **signature** est un moment où l'on signe, et une séance peut en avoir plusieurs. Le **statut** est le résultat final de la séance : Présent, En retard, Absent ou Justifié.
- **Backend** : rien ne bloque et rien n'est en attente. Les réponses sont dans `BACKEND_REQUEST.md`.

**Vraies données** (comptées en lecture seule, sans lire de fiche) :

| Sujet | Nombre | Conséquence |
|---|---|---|
| Présences enregistrées | **0** | Toutes les pages seront vides au début. L'état vide doit être soigné |
| Séances passées | 318, toutes en 2024 | Elles n'ont aucun statut. L'app ne dit jamais que tout le monde y était absent |
| Types d'activité | 10 avec l'enseignant, 4 sans présence, **0 où l'étudiant signe seul** | La signature avec la position ne se testera que sur un faux serveur |
| Bâtiments | 0 | Même raison |
| Rôles qui ont un droit de présence | **Seulement l'Administrateur** | Les pilotes ne verront rien tant que leurs droits ne sont pas réglés (O8) |

## 2. Exigences

| Exigence | Ce qu'elle demande | Où | Test qui le prouve |
|---|---|---|---|
| PRS-01 | Une séance a une ou plusieurs signatures. Leurs heures font sa durée | Fait dans PRG. Affiché sur P1 et P2 | Déjà testé |
| PRS-02 | L'enseignant de la séance ouvre la signature, et lui seul. L'étudiant signe en appuyant une fois, sans code. Dans une séance « signée seul », la signature s'ouvre et se ferme toute seule | P1, P2 | Un appui envoie une seule demande. L'administrateur qui n'anime pas n'a pas le bouton |
| PRS-03 | Quand l'étudiant signe seul, les heures prévues sont près du début et de la fin | Fait dans PRG, à la planification | Déjà testé |
| PRS-04 | Trop loin, ou position absente : refus, et l'app dit pourquoi | P1 + backend | Trois refus, trois explications. Sans position, rien ne part |
| PRS-05 | Chaque signature est Présent ou Absent. Pendant la séance, l'enseignant peut la changer | P2 | Le changement s'affiche seulement après la réponse du serveur |
| PRS-06 | À la fin, un statut par étudiant, proposé d'après les signatures. Définitif un jour après | P2 | Seuls les statuts changés par l'enseignant sont envoyés. Après un jour, plus de bouton |
| PRS-07 | Quand l'étudiant signe seul, le statut est automatique. Une personne autorisée peut le corriger | P2 + backend | L'intervenant ne peut pas le changer |
| PRS-08 | « Justifié » demande un droit et un motif. Possible après le délai, tant que l'année est ouverte | P2 | Motif vide refusé. Bouton absent sans le droit |
| PRS-09 | Le statut décide des heures comptées. Présent compte les heures des signatures **ouvertes** | **Backend**. Affiché sur P3 | L'app affiche les heures reçues, elle ne les calcule pas |
| PRS-10 | Ouvrir une signature crédite l'enseignant. Personne ne tape d'heures | **Backend**. Dit sur P2, affiché sur P5 | Aucun champ d'heures |
| PRS-11 | Tous les intervenants sont crédités. Quand l'étudiant signe seul, ils le sont de la durée prévue | **Backend**. Affiché sur P5 | – |
| PRS-12 | Sans aucune signature ouverte, la séance devient « non tenue » après un jour | **Backend**. P2 prévient avant | L'avertissement apparaît si rien n'est ouvert |
| PRS-13 | L'étudiant voit sa présence. Les personnes autorisées voient les taux et les heures par étudiant, classe, module et période, et les heures du personnel | P3, P4, P5 | Un taux inconnu n'est jamais « 0 % » |
| PRS-14 | On garde l'heure et le résultat du contrôle, jamais la position | P1 + backend | La position n'est ni affichée, ni gardée, ni écrite dans l'adresse |

### Autres règles concernées

| Exigence | Ce qu'elle demande | Où |
|---|---|---|
| ACC-10 | Animer une séance suffit pour gérer sa présence, jusqu'à un jour après. Ensuite, lecture seule | P2 |
| ACC-15, ACC-16 | Un parent voit la présence de ses enfants. Un ancien étudiant voit la sienne | P3 |
| GEN-04 | Corriger après le délai demande un droit et un motif | P2 |
| GEN-06 | On écrit la présence seulement dans l'année ouverte | P2 |
| GEN-08 | Un refus dit quelle règle l'empêche | Partout |
| SEC-07 | Dix essais de signature par minute au plus | P1 + backend |
| QLT-02, QLT-03 | Signer est pensé pour le téléphone. Toute une classe signe dans la même minute | P1 |

### Situations « terminé quand »

| Situation | Où |
|---|---|
| Séance de 4 h, signatures de 3 h et 1 h. Un étudiant fait seulement la première et reste « En retard » : 3 heures | P2, P3 |
| Un étudiant dont le téléphone était éteint est mis Présent par l'enseignant : 4 heures, **si les deux signatures ont été ouvertes** | P2, P3 |
| Avec un enseignant, l'étudiant signe en appuyant une fois, sans code | P1 |
| Un étudiant chez lui ne peut pas signer une séance « signée seul » | P1 |
| Un enseignant qui a ouvert seulement la première signature est crédité de 3 heures | P5 |

## 3. Pages

| Droit | Ce qu'il permet |
|---|---|
| Aucun, mais **animer la séance** | Ouvrir, pointer, fixer les statuts pendant la séance et jusqu'à un jour après |
| `PRESENCE.VOIR` | Lire les présences des étudiants de sa portée, et les motifs |
| `PRESENCE.MODIFIER` | Fixer un statut pendant le délai d'un jour |
| `PRESENCE.CORRIGER` | Corriger un statut, même après le délai, avec un motif |
| `PRESENCE.JUSTIFIER` | Justifier une absence ou un retard, avec un motif |
| `ENSEIGNEMENT.VOIR_HEURES` | Voir les heures du personnel |

| Page | Adresse | Qui la voit | Question | Action principale |
|---|---|---|---|---|
| P1 Signer | `/sign` | L'étudiant | « Suis-je bien noté présent ? » | « Je suis présent » |
| P2 Présence d'une séance | `/sessions/:id/presence` | Ses intervenants, et `PRESENCE.VOIR` | « Qui est là ? » | Ouvrir la signature, puis vérifier |
| P3 Présence d'un étudiant | `/presence/me`, `/presence/students/:personId` | L'étudiant, ses parents, et `PRESENCE.VOIR` | « Combien d'heures me sont comptées ? » | Choisir un jour |
| P4 Présence des classes | `/presence`, `/presence/classes/:placementId` | `PRESENCE.VOIR` | « Qui décroche, et dans quel module ? » | Ouvrir un étudiant |
| P5 Heures du personnel | `/hours`, `/hours/me` | `VOIR_HEURES`. Chaque intervenant voit les siennes | « Les heures prévues sont-elles faites ? » | Changer la période |

**Maquette utilisée** : `Admin_attendance_view.png`, pour P2 et pour les cartes de séance.

| Sur la maquette | Ce que je fais |
|---|---|
| Anneau « 2 / 4 étudiants présents » | Gardé, en grand sur P2 et en petit sur les cartes de séance d'une activité. Sur une carte, il apparaît quand les statuts sont enregistrés, donc après la séance |
| « View attendance » | Gardé : « Voir la présence », sur la page d'une activité et d'une séance |
| « Open », « Close » | « Ouvrir » est gardé. « Fermer » est retiré : une signature se ferme seule à l'heure choisie (décision B3) |
| « Reopen » | Retiré : une signature ne s'ouvre qu'une fois. L'enseignant pointe les absents à la main |
| Code à six chiffres | Retiré : la spécification interdit les codes (PRS-02) |

P1, P3, P4 et P5 sont **nouvelles**.

### P1 : Signer

- **Élément principal** : un très grand bouton rond « Je suis présent », dans un anneau qui montre le temps restant.
- Au-dessus : le nom de l'activité. En dessous : un point par signature de la séance, avec ses heures et son état : faite et à quelle heure, manquée, ou pas encore ouverte.
- **Un appui signe.** Aucune confirmation. L'anneau se ferme, une coche se dessine et l'heure apparaît, **après** la réponse du serveur.
- **Quand l'étudiant signe seul** : un texte explique pourquoi la position est demandée, **avant** la question du navigateur. Des ondes partent du bouton pendant le contrôle.
- **Refus** :

| Cause | Ce que dit l'app |
|---|---|
| Trop loin | Se rapprocher du bâtiment, puis réessayer |
| Position refusée par l'utilisateur | Comment l'autoriser dans le téléphone |
| Position introuvable | Activer la localisation, aller près d'une fenêtre |
| Signature fermée | Voir l'enseignant, qui peut le pointer |
| Marqué absent par l'enseignant | Voir l'enseignant pendant la séance |
| Trop d'essais | Attendre une minute |

- **Rien à signer** : la prochaine séance, et un bouton « Actualiser ».
- **Réponse perdue** : l'app propose « Vérifier ». C'est sans risque : signer deux fois rend toujours la première signature.
- **Grand écran** : même page, centrée.

### P2 : Présence d'une séance

Une seule page, qui change selon le moment.

| Moment | Ce que l'on voit | Ce que l'intervenant fait |
|---|---|---|
| Avant le début | L'heure de début et la liste des étudiants | Rien. L'app dit quand il pourra ouvrir |
| **Pendant** | Panneau sombre : « 24 sur 31 », temps restant, grand bouton | Ouvrir la signature suivante. Appuyer sur un étudiant pour le marquer présent ou absent |
| **Après, un jour** | Les statuts proposés, **les exceptions d'abord** : absents, retards, puis présents repliés | Changer quelques statuts, puis enregistrer |
| Après un jour | Les statuts définitifs | Lecture seule |

- **Centre** : le **mur des étudiants**. Une case par étudiant, toujours avec son nom. Elle s'allume avec une coche quand il signe.
- Un filtre « Pas encore signé » et une recherche.
- **Ouvrir** : l'app dit ce que la signature vaut, par exemple « 3 h pour les étudiants et les intervenants ». Durée au choix : 5, 10, 15 ou 30 minutes, et 10 par défaut. L'app prévient qu'on ne pourra ni la fermer plus tôt, ni la rouvrir.
- **Un étudiant a signé puis est parti** : l'intervenant le marque absent, même quand la signature est fermée, tant que la séance dure.
- **Si rien n'est ouvert** : un avertissement dit que la séance deviendra « non tenue » et qu'aucune heure ne sera comptée.
- **Le mur se met à jour tout seul** pendant la séance (Q2).
- **Vérifier** : « Ces statuts deviennent définitifs demain à 10 h ». L'app envoie **seulement ce que l'enseignant a changé** : les autres suivent les signatures.
- **Justifier et corriger** : dans un panneau, avec un motif. Une comparaison montre l'ancien et le nouveau statut.
- **Un motif peut parler de santé** : il reste caché derrière « Voir le motif ». Le serveur ne le donne pas à un simple intervenant.
- **Téléphone** : deux colonnes de cases, bouton principal en bas. **Grand écran** : panneau à gauche, mur à droite.

### P3 : Présence d'un étudiant

- **Élément principal** : un grand nombre, les **heures comptées**, sur les heures de ses séances.
- À côté : le taux, puis les nombres de présences, retards et absences. **Les absences justifiées sont à part** : elles ne comptent pas contre l'étudiant.
- **Calendrier coloré** : plus il y a d'heures comptées dans un jour, plus la case est foncée. Un jour avec une absence porte aussi un signe, jamais la couleur seule.
- **Téléphone** : un mois à la fois, avec des cases assez grandes pour le doigt. **Grand écran** : toute l'année ; on choisit un mois, puis un jour.
- **Choisir un jour** montre ses séances, leur statut et leurs heures. Ouvrir une séance montre chaque signature : faite ou non, à quelle heure, et si la position a été vérifiée.
- Une vue en liste existe aussi, pour les lecteurs d'écran.
- Année et mois dans l'adresse. Jamais un nom.
- **Parent** : même page, en lecture seule, avec le choix de l'enfant.

### P4 : Présence des classes

- **`/presence`** : une barre par classe, **le taux le plus bas en premier**.
- **Une classe**, élément principal : le **tableau coloré** des étudiants par semaine. La colonne des noms reste visible. Chaque case donne aussi son pourcentage.
- Dessous : une barre par **module**, le taux le plus bas en premier.
- **Période** au choix : toute l'année, un mois, ou deux dates.
- Une case vide veut dire « rien d'enregistré », pas « absent ». Une semaine seulement justifiée porte la lettre « J ».
- **Téléphone** : une carte par étudiant, avec son taux et ses dernières semaines. Le tableau complet défile dans son cadre.

### P5 : Heures du personnel

- **Élément principal** : des **barres à repère**. Le repère est le prévu, la barre est le fait.
- **`/hours`** : une ligne par personne. On la déplie pour voir ses activités.
- **`/hours/me`** : les heures de l'intervenant, avec un grand total.
- Période : le mois en cours par défaut.
- L'app dit d'où vient le chiffre : « Les heures viennent des signatures ouvertes. »
- **Aucun montant en francs ici** : c'est le module FIN.

### États, identiques partout

Squelette de la vraie forme, vide avec une explication, erreur avec « Réessayer », refus expliqué avec la saisie gardée. Hors ligne, aucune donnée privée, et signer est bloqué avec la raison.

## 4. Navigation

- **Nouvelle entrée du menu « Présence »** : Classes, Heures du personnel et Mes heures, selon les droits. Un étudiant y voit « Ma présence ».
- **Accueil, étudiant** : quand une signature est ouverte, le panneau sombre devient le bouton « Je suis présent », qui ouvre P1. Dessous, ses heures comptées.
- **Accueil, intervenant** : pendant sa séance, le panneau ouvre P2. Dessous, les séances dont les statuts peuvent encore changer, avec l'heure limite, puis ses heures du mois.
- **Accueil, parent** : la présence de chaque enfant.
- **Une séance** : « Signer », « Gérer la présence » ou « Voir la présence », selon la personne.
- **Emploi du temps d'un étudiant** : chaque séance finie montre son statut, comme le demande le guide.
- **Fiche d'une personne** : lien vers sa présence, ou vers ses heures.
- P4 → P3 → une séance → P2.

## 5. Composants

**Réutilisés** : modèle de page, panneau « prochaine séance », anneaux, barre à repère, barre en parties, étiquette d'état, comparaison avant et après, panneau de saisie, tableau, recherche, avis de règle, états vide et erreur, squelette. Aussi la lecture de la position, déjà écrite pour les bâtiments, et les horloges de `core/calendar`.

**Complétés** : la lecture de la position dira **pourquoi** elle échoue (refusée, introuvable, trop longue). Le panneau de l'accueil accepte une action de signature.

| Nouveau, dans `shared/ui` | Niveau | Sert à |
|---|---|---|
| Anneau de temps restant | Molécule | P1, P2 |
| Grand bouton rond | Molécule | P1 |
| Grand nombre | Molécule | P3, P5 |
| Mur de personnes | Organisme | P2 |
| Calendrier coloré | Organisme | P3 |
| Tableau coloré | Organisme | P4 |
| Barres classées | Organisme | P4 |

| Nouveau, ailleurs | Contenu |
|---|---|
| `features/presence` | Les cinq pages, les statuts à vérifier, les formulaires « justifier » et « corriger » |
| `core/presence` | Les statuts et leur aspect, les totaux et la signature à faire : l'accueil et l'emploi du temps s'en servent aussi |

Les calculs (jours du calendrier, exceptions d'abord, temps restant) sont dans des fichiers à part, testés.

**Aucune bibliothèque à ajouter.**

## 6. Données

**Existe**, vérifié dans `openapi.json` (adresses après `/api/v1`) :

| Sujet | Appels |
|---|---|
| Signer | `GET /me/signatures`, `POST /me/signatures/{signatureId}` |
| Feuille de présence | `GET /sessions/{id}/presence` |
| Ouvrir, pointer | `POST /sessions/{id}/signatures/{number}/open`, `PUT /sessions/{id}/signatures/{number}/students/{studentId}` |
| Statuts | `PUT /sessions/{id}/statuses` (300 étudiants au plus), `POST /sessions/{id}/students/{studentId}/justification` |
| À vérifier | `GET /me/sessions-to-check` |
| Un étudiant | `GET /me/presence`, `GET /students/{personId}/presence`. **Nouveau** : `GET /students/{personId}/sessions/{sessionId}/presence` |
| Cartes de séance | **Nouveau** : `GET /activities/{activityId}/presence-counts`, avec les mêmes pages que la liste des séances |
| Une classe | `GET /presence/summary` par étudiant, classe ou module, `GET /presence/weeks` |
| Heures | `GET /me/hours`, `GET /staff/hours` |
| Déjà lus | Séances, années, classes d'une année, enfants, parcours |

**Manque** : rien. Réponses du backend, commit `90281d4` :

| N° | Demande | Réponse | Ce que fait l'app |
|---|---|---|---|
| B1 | Dire quels champs sont toujours présents | **Fait**, pour les 14 réponses et les 3 nouvelles | Un champ obligatoire absent est une erreur. Peuvent être vides : les noms, le matricule, le statut, le taux, le titre d'un module |
| B2 | Donner à un étudiant **ses** signatures d'une séance | **Fait** | P1 et P3 montrent chaque signature |
| B3 | Fermer une signature avant l'heure | **Pas de code**, décision du 1er janvier : la base refuse de changer une ouverture | Durée choisie à l'ouverture, et correction à la main |
| B4 | Donner le nombre de présents par séance | **Fait**, dans un appel à part | L'app lit les deux listes et les réunit |
| B5 | Donner le titre anglais des modules dans les rapports | **Fait** | Le titre suit la langue. En français s'il manque |

## 7. Règles et cas particuliers

| Cas | Ce que fait l'app |
|---|---|
| **Présent, mais une signature n'a pas été ouverte** | Seules les heures des signatures **ouvertes** comptent. La spécification le dit maintenant aussi (PRS-09). L'app affiche le chiffre du serveur |
| Étudiant arrivé dans la classe après une séance | Le serveur ne donne aucun statut pour ses signatures. L'app dit « pas encore inscrit », jamais « absent » |
| Carte de séance sans nombre | Rien n'est enregistré, ou la personne n'a pas le droit de le voir. L'anneau est absent, jamais « 0 présent » |
| Nombre sur une carte | Il compte seulement les étudiants que la personne a le droit de voir |
| Étudiant sans nom dans la base | Dans le tableau par semaine, le serveur écrit « null null ». L'app écrit « Nom inconnu » |
| « En retard » sans aucune signature | Ce statut compte zéro heure. L'app le dit avant d'enregistrer |
| Ouvrir avant le début ou après la fin | Impossible. Le bouton est fermé et dit pourquoi |
| Ouverture près de la fin | La signature se ferme au plus tard avec la séance |
| Ouvrir une signature déjà ouverte par un collègue | Refus `SIGNATURE_ALREADY_OPENED`. L'app relit et montre la signature en cours |
| Pointer un étudiant après la fin | Plus possible. On change son statut à la place |
| Fixer les statuts trop tôt | Possible après l'ouverture de la dernière signature, ou à la fin |
| Statut pas encore enregistré | Le serveur l'écrit quelques minutes après la fin. En attendant, l'app montre le statut proposé, avec le mot « proposé » |
| L'enseignant a tout vérifié | Le serveur ne le retient pas. La séance reste dans la liste jusqu'à l'heure limite. L'app dit donc « modifiable jusqu'à… », jamais « pas vérifié » |
| Absence justifiée | L'intervenant ne peut pas la changer |
| Justifier un présent, ou justifier d'avance | Refusé par le serveur, et expliqué |
| Justifier une deuxième fois la même absence | Le premier motif reste affiché. Le nouveau est dans le journal |
| Séance de deux classes | Une personne qui n'a qu'une classe dans sa portée ne voit que ses étudiants |
| Séance annulée, non tenue ou sans présence | Aucun bouton. L'app le dit |
| Année fermée | Lecture seule |
| Changement de spécialité après une séance | La présence reste dans les rapports, mais l'étudiant n'est plus sur l'ancienne feuille |
| Le délai d'un jour passe pendant que je modifie | Refus `PRESENCE_LOCKED`. L'app relit la page |
| Horloge du téléphone fausse | Le temps restant est une indication. C'est le serveur qui décide |
| Aucune séance comptée | Taux « inconnu », jamais 0 % |

## 8. Notifications

| Événement (NOT-03) | Qui la reçoit | Page ouverte |
|---|---|---|
| Une signature « signée seul » va bientôt s'ouvrir, dix minutes avant | Les étudiants | La séance, qui propose « Signer » |

- Le backend l'envoie déjà. La route `/open` et le centre de notifications sont dans le module NOT.
- **Quand l'enseignant ouvre une signature, aucun message ne part** : la spécification n'en demande pas. Il le dit à la classe, et l'accueil change tout seul.

## 9. Hypothèses et points ouverts

| Point | Ce qu'il dit | Ce que fait le plan |
|---|---|---|
| A10 | Les heures des signatures font la durée de la séance | Déjà vérifié à la planification |
| A11 | Statut définitif après un jour. Justifier reste possible | Suivi |
| A12, A13 | Chaque intervenant est crédité. Rien d'ouvert : séance « non tenue » | Fait par le serveur, expliqué sur P2 |
| A14 | Les positions sont vérifiées, pas gardées | Suivi |
| O2 | Combien de temps une signature reste-t-elle ouverte ? L'école en discute | Réglable à chaque ouverture, 10 minutes par défaut. Elle ne se ferme pas avant l'heure (Q1) |
| O8 | Qui a quel droit ? | À régler dans « Rôles ». Un pilote a besoin de `PRESENCE.VOIR` et `PRESENCE.JUSTIFIER` sur sa promotion. Un rôle n'est pas nécessaire pour animer |
| O13 | Le serveur aura-t-il une adresse sécurisée, en « https » ? | **Nécessaire pour essayer sur un vrai téléphone.** Sur ton ordinateur, `localhost` suffit |

## 10. Hors périmètre

- Notes et évaluations : module EVA. **La présence ne change aucune note**, et l'app ne le laissera jamais croire.
- Montants dus aux vacataires : module FIN.
- Centre de notifications et route `/open` : module NOT. Journal : module AUD.
- Plan ou carte du bâtiment, export Excel des présences : absents de la spécification.
- Signer hors ligne : interdit. Une signature compte seulement quand le serveur la reçoit.

## 11. Ordre de travail

Chaque étape fonctionne et peut être relue seule.

| | Étape | Résultat visible |
|---|---|---|
| | **Première partie : signer et animer** | |
| ☑ 1 | **Préparation** : droits, menu, adresses, `core/presence`, vérification des réponses | « Présence » apparaît |
| ☑ 2 | **P1 Signer**, avec un enseignant | Un appui, une coche |
| ☑ 3 | **P1 Position** : explication, contrôle, refus | Un étudiant trop loin est refusé |
| ☑ 4 | **P2 Pendant** : ouvrir, mur, pointer | « 24 sur 31 » monte tout seul |
| ☑ 5 | **P2 Après** : statuts proposés, exceptions d'abord | Trois noms à vérifier, pas trente |
| ☑ 6 | **P2 Justifier et corriger** | Une absence justifiée, avec son motif |
| ☑ 7 | **Accueil et séance** : panneau de signature, séances à vérifier, liens | On signe depuis l'accueil |
| | **Deuxième partie : consulter** | |
| ☑ 8 | **P3 Présence d'un étudiant** | Le calendrier de l'année |
| ☑ 9 | **P4 Classes** : tableau par semaine, modules, période | On voit qui décroche |
| ☑ 10 | **P5 Heures du personnel** et « Mes heures » | Prévu et fait, côte à côte |
| ☑ 11 | **Liens** : emploi du temps, cartes de séance, fiche, accueil du parent | Le statut sur chaque séance finie, et l'anneau sur chaque carte |
| ☑ 12 | **Contrôles finaux** : lint, tests, build, 360 px, clavier, deux langues, hors ligne, une classe de 100 qui signe sur un faux serveur | Tout passe |
| ☑ 13 | **`LEARNED_CONCEPT.md`** du module, et mise à jour des précédents | Tu peux expliquer ton code |

**Les écritures se testeront sur un faux serveur, avec des données inventées.** Dans la vraie base, une présence ne s'efface pas et crée de vraies heures.

### Écarts pendant le travail

- **Noms « nonrenseigne »** : demandé avec ton accord. Ils sont traités comme vides partout, à la lecture des réponses du serveur.
- **Formulaire de motif** : il était dans `features/teaching`. La présence s'en sert aussi, donc il est passé dans `shared/ui`.
- **Sorties signées seul** : le serveur ne donne aucune « ouverture », car elles sont prévues d'avance. La feuille les calcule à partir des heures prévues, et n'annonce jamais « non tenue » à tort.
- **Accueil du personnel** : il montre les séances encore modifiables, pas « non vérifiées », car le serveur ne sait pas si quelqu'un a déjà vérifié.
- **« Combien de présents » par séance** : le serveur répond par un simple tableau, sans total. L'app lit donc la même page que celle de la liste des séances.
- **Ma présence** : la page s'ouvre sur le dernier mois qui a quelque chose. Au début d'un mois, celui d'aujourd'hui serait vide.
- **Heures du personnel** : elles viennent des signatures ouvertes, ou de la durée de la séance quand les étudiants signent seuls. Le texte de la page le dit. Elles montrent l'année ouverte, sans choix d'une autre année.
- **Titre dans les deux langues** : il était dans `features/teaching`. La présence s'en sert aussi, donc il est passé dans `shared/pipes`.

## 12. Questions pour le développeur

Approuver le plan accepte les réponses recommandées.

| N° | Question | Réponse recommandée |
|---|---|---|
| Q1 | Une signature ouverte ne se ferme **pas avant l'heure** : c'est décidé côté backend. Quelles durées proposer ? | **5, 10, 15 et 30 minutes**, avec 10 par défaut. Le serveur accepte de 1 à 60 |
| Q2 | L'écran doit voir les signatures arriver. Le serveur ne prévient pas l'app : elle doit redemander. À quel rythme ? | **Toutes les 5 secondes pour l'enseignant, toutes les 15 secondes pour l'étudiant**, seulement pendant une séance et si l'écran est allumé. Plus souvent userait la batterie et le forfait |
| Q3 | Un étudiant peut-il voir qui d'autre est présent ? | **Non.** Le serveur ne le lui donne pas, et la spécification ne le demande pas |
| Q4 | Livrer en une fois ? | **En deux parties, avec un arrêt pour que tu relises** : étapes 1 à 7, puis 8 à 13 |
