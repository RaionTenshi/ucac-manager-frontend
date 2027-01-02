# Plan du module EVA : évaluations et notes

**État : en attente de ton feu vert pour coder.** Règle de la « bis » confirmée le 2 janvier 2027. Plan du 2 janvier 2027, à partir de `openapi.json` et du code du backend, commit `90281d4`.

## 1. Résumé

- **Ce que fait le module** : on crée les évaluations d'un module, on importe leurs notes depuis Excel, on vérifie, puis on publie. L'étudiant voit alors ses lettres.
- **Pour qui** : le Responsable des notes d'abord, sur ordinateur et sur téléphone. Puis les étudiants, leurs parents, et le personnel autorisé.
- **Trois mots à ne pas confondre** : le **coefficient** est le poids d'une évaluation dans son module, et il compte dans le calcul. Les **crédits** d'une UE ne comptent dans **aucune** note. Une **session** est ici une session d'examen (normale, rattrapage), pas une séance de cours.
- **L'app ne calcule aucune lettre.** Le backend calcule tout, l'app affiche.
- **Backend** : rien ne bloque, **sauf la session « bis »** (B6). Six demandes sont dans `BACKEND_REQUEST.md`.

**Vraies données** (comptées en lecture seule, sans lire de fiche) :

| Sujet | Nombre | Conséquence |
|---|---|---|
| Évaluations de l'année ouverte | **0**, pour 49 modules au programme | Les pages seront vides au début. L'état vide guide vers la première création |
| Évaluations anciennes | 135, toutes de 2023-2024, **sans aucune note** | Lisibles seulement. Un coefficient peut être vide : l'app écrit « non renseigné », jamais « 0 » |
| Étudiants de l'année sans e-mail | 4 sur 354 | Un fichier Moodle reconnaît l'étudiant par son e-mail. Leur ligne sera refusée |
| Étudiants de l'année sans matricule | 1 sur 354 | Dans les autres fichiers, l'e-mail peut le remplacer |
| Rôle « Responsable des notes » | Peut importer, exporter et publier, mais **pas voir** ni créer | À régler dans « Rôles » avant de commencer (section 9, O8) |

## 2. Exigences

| Exigence | Ce qu'elle demande | Où | Test qui le prouve |
|---|---|---|---|
| EVA-01 | Retirée : une évaluation n'est pas une activité planifiée | – | Aucune date, durée ou présence dans le formulaire |
| EVA-02 | Créer les évaluations des modules de l'année ouverte, avec un type, un coefficient et « à valider obligatoirement » | N2, N3 | Le formulaire envoie ces valeurs. Aucun bouton si l'année est fermée |
| EVA-03 | Types : CCTL, projet, magistral, lettre directe, comportement (Cpt) | N2 | Chaque type montre seulement ses champs |
| EVA-04 | Chaque niveau se calcule depuis celui du dessous. E existe seulement pour le résultat final | **Backend**. Affiché sur N5, N6 | L'app affiche les lettres reçues. E n'est jamais proposé sur une évaluation |
| EVA-05 | Les règles de calcul sont fixes | **Backend** | Aucun réglage de calcul dans l'app |
| EVA-06 | Mêmes résultats que l'algorithme actuel de l'école | **Backend et école** | Comparaison déjà testée côté backend. **L'école doit signer** (section 9) |
| EVA-07 | Après un rattrapage, le meilleur résultat compte et les deux restent visibles. Pas de rattrapage pour le Cpt | N4, N6 | Les deux lettres sont là, la meilleure porte un mot. Le Cpt ne propose que la session normale |
| EVA-08 | Importer les notes depuis Excel, avec un modèle vide pour chaque type | N4 | Le bon modèle se télécharge. Seul un `.xlsx` est accepté |
| EVA-09 | Une seule erreur, et rien n'est enregistré. Toutes les erreurs sont listées avec leur ligne | N4 | Avec des erreurs, « Importer » n'existe pas. La ligne et la cause sont affichées |
| EVA-10 | Les notes entre coéquipiers sont saisies dans l'app par les étudiants | N7 | Seules les notes changées partent. Le groupe publié est en lecture seule |
| EVA-11 | Une note seule ne se modifie pas. On importe de nouveau tout le fichier, et l'ancien est gardé | N3, N4 | Aucun champ de note. L'historique propose chaque ancien fichier |
| EVA-12 | Avant un second import, montrer les étudiants dont le résultat change | N4 | « B devient C » est affiché avant la confirmation |
| EVA-13 | Les notes restent cachées jusqu'à la publication. Un nouvel import les cache encore | N1, N3, N4 | L'app publie exactement l'import affiché. L'avertissement apparaît si les notes étaient publiées |
| EVA-14 | L'étudiant voit ses notes publiées, jusqu'au détail | N6 | UE, module, évaluation, compétence, question |
| EVA-15 | Voir les notes de tous, par module, UE, semestre ou classe, et les exporter vers Excel | N5 | Le fichier a les mêmes filtres que l'écran |

### Autres règles concernées

| Exigence | Ce qu'elle demande | Où |
|---|---|---|
| PRG-16, PRG-17 | Un projet a ses propres groupes. Un étudiant est dans un seul groupe par projet et par session. Les étudiants ne les créent pas | N3 |
| ACC-11 | Animer une séance ne donne pas le droit d'importer | Seuls les droits de la section 3 ouvrent N1 à N5 |
| ACC-15, ACC-16 | Un parent voit les notes publiées de ses enfants. Un ancien étudiant garde les siennes | N6 |
| YEA-04 | La fermeture d'une année prévient des notes non publiées | Déjà fait. Chaque ligne mènera à N3 |
| YEA-09 | Un nouvel import renvoie un résultat annuel déjà confirmé « à confirmer » | **Backend**. N4 prévient |
| GEN-06 | On écrit seulement dans l'année ouverte | Partout |
| GEN-08 | Un refus dit quelle règle l'empêche | Partout |
| SEC-06 | Les fichiers reçus sont contrôlés : type, taille, macros | N4 pour le type et la taille, **backend** pour le reste |

### Situations « terminé quand »

| Situation | Où |
|---|---|
| L'école signe la comparaison avec son algorithme | **Hors de l'app** |
| Un fichier avec une note trop haute ne change rien et montre la bonne ligne | N4 |
| Un CCTL corrigé met à jour les compétences, le CCTL et l'UE, et renvoie un résultat annuel confirmé « à confirmer » | N4, N5, puis la page des résultats de l'année |
| Un étudiant ne voit rien avant la publication | N6 |

## 3. Pages

| Droit | Ce qu'il permet |
|---|---|
| `EVALUATION.VOIR` | Voir les évaluations et les notes de sa portée, **même cachées** |
| `EVALUATION.CREER`, `.MODIFIER`, `.DESACTIVER` | Créer, changer, supprimer une évaluation |
| `EVALUATION.IMPORTER` | Modèle, vérification, import, historique et anciens fichiers |
| `NOTES.PUBLIER` | Rendre les notes visibles |
| `EVALUATION.EXPORTER` | Exporter vers Excel |
| `GROUPE.VOIR`, `.CREER`, `.MODIFIER` | Groupes de projet |
| Aucun | L'étudiant, l'ancien étudiant et le parent : notes publiées seulement |

| Page | Adresse | Qui la voit | Question | Action principale |
|---|---|---|---|---|
| N1 Évaluations à traiter | `/evaluations` | `EVALUATION.VOIR` | « Que reste-t-il à importer et à publier ? » | Publier |
| N2 Évaluations d'un module | `/evaluations/modules/:lineId` | `EVALUATION.VOIR` | « De quoi la note de ce module est-elle faite ? » | Ajouter une évaluation |
| N3 Une évaluation | `/evaluations/:evaluationId` | `EVALUATION.VOIR` | « Où en est cette évaluation ? » | Importer, puis publier |
| N4 Importer des notes | `/evaluations/:evaluationId/import`, `/evaluations/modules/:lineId/import` | `EVALUATION.VOIR` et `EVALUATION.IMPORTER` | « Mon fichier est-il bon, et que va-t-il changer ? » | Importer |
| N5 Notes d'une classe | `/notes`, `/notes/classes/:placementId` | `EVALUATION.VOIR` | « Comment va la classe ? » | Exporter |
| N6 Notes d'un étudiant | `/notes/me`, `/notes/students/:personId` | L'étudiant, ses parents, `EVALUATION.VOIR` | « Où en suis-je ? » | Ouvrir une UE |
| N7 Notes entre coéquipiers | `/notes/teammates` | L'étudiant d'un groupe concerné | « Qui dois-je encore noter ? » | Enregistrer |

**Maquettes utilisées** : `Add_CCTL.png` pour N4 et `Get_CCTL.png` pour N6. N1, N2, N3, N5 et N7 sont **nouvelles**.

| Sur les maquettes | Ce que je fais |
|---|---|
| « Ajout CCTL » en trois étapes, avec trois grandes cartes de session | Gardé, pour **tous** les types. Sur une page entière et non dans une petite fenêtre : la liste des erreurs peut être longue |
| Sessions « Normale, Rattrapage, Bis » | Normale, **Normale bis**, Rattrapage, Conditionnelle. La « bis » apparaîtra quand le backend la donnera (B6). Ce n'est pas un rattrapage |
| Bouton « General / Détails » | Gardé : « Lettres » ou « Détail des questions » |
| Tableau Compétence, Note, Total, Lettre | Compétence, questions et lettre. **Pas de total** : un CCTL ne se calcule pas avec la somme des points, le chiffre serait trompeur |
| Listes UE, session, année, CCTL, puis une loupe | Remplacées par le choix de l'année et du semestre. Les UE sont déjà à l'écran |
| Menu CCTL, General, Magistral, Project | Remplacé par des pages par tâche. Le type est une étiquette |
| Loupe entourée de rouge vif | Cette couleur n'existe pas dans nos règles. Non reprise |

### N1 : Évaluations à traiter

- **Élément principal** : trois colonnes, **À importer → Cachées → Publiées**, avec leur nombre en très grand.
- Une carte par évaluation et par session : nom, type, UE et module, classe, date de l'import.
- **Publier** : on coche une ou plusieurs cartes cachées. Un panneau montre, pour chacune, la classe, la session et **qui verra quoi**. Il dit aussi qu'un message part, et qu'on ne peut pas « dépublier ».
- Filtres : année et classe, dans l'adresse.
- **Téléphone** : une colonne à la fois, avec un choix en haut. **Grand écran** : trois colonnes côte à côte.

### N2 : Évaluations d'un module

- **Élément principal** : une **barre en parties** : le poids de chaque évaluation dans le module, selon son coefficient.
- Dessous : une carte par évaluation, avec type, coefficient, « obligatoire » et état de chaque session.
- L'app rappelle la règle : une évaluation obligatoire doit avoir au moins B, et au moins la moitié des CCTL et magistraux aussi. Sinon le module est E.
- **Il manque un import** : « Le module n'a pas encore de lettre », avec la liste de ce qui manque.
- **Ajouter** : un panneau qui change selon le type.

| Type | Ce qu'on remplit en plus |
|---|---|
| CCTL | Si besoin, les magistraux qu'il remplace au rattrapage. Son coefficient est alors 0, mis par l'app |
| Magistral | Rien. Chaque compétence est une évaluation, et un seul fichier les remplit toutes |
| Projet | Ses parties : soutenance, livrable, notes entre coéquipiers. Une partie peut compter dans un autre module du même semestre |
| Lettre directe | Rien |
| Comportement (Cpt) | Rien. Un seul par module |

### N3 : Une évaluation

- **Élément principal** : le **chemin de chaque session** : à importer, cachée, publiée, avec les dates.
- Actions : importer, publier, modifier, supprimer.
- **Projet** : ses parties et ses groupes. Les groupes utilisent le tableau de groupes déjà fait pour les classes.
- **Notes entre coéquipiers** : un tableau par groupe, « qui a donné quoi à qui », et les notes manquantes. Écrit en clair : « Ces notes ne comptent pas. Seul le personnel les lit. »
- **Historique** : tous les imports, avec la date, l'auteur, l'import actuel et le fichier à télécharger.

### N4 : Importer des notes

Trois étapes, comme sur la maquette.

| Étape | Ce que l'on voit |
|---|---|
| 1. Session | Une grande carte par session que donne le backend : trois aujourd'hui, quatre avec « Normale bis » (B6). Une session impossible est fermée et dit pourquoi |
| 2. Fichier | Le modèle à télécharger, avec les étudiants déjà écrits, et un dessin des colonnes attendues pour ce type. Puis la zone où déposer le fichier |
| 3. Vérification | **Rien n'est encore enregistré.** Soit les erreurs, soit les effets |

- **Avec des erreurs** : un dessin du fichier, avec une ligne par erreur : son numéro, la colonne et la cause. On corrige dans Excel, puis on dépose le fichier de nouveau.
- **Sans erreur**, élément principal : la **liste des changements**, « avant → après », les résultats de module d'abord.
- Aussi, avant de confirmer : les étudiants **absents du fichier, qui auront D**, les personnes non attendues, et les notes négatives comptées 0.
- Si les notes étaient publiées : « Les étudiants ne les verront plus jusqu'à la prochaine publication. »
- Après l'import : « Notes importées, encore cachées », avec le bouton « Publier ».
- **Attente** : le serveur met 5 à 8 secondes pour une grande classe, à la vérification puis à l'import. L'app dit qu'elle travaille et bloque le double envoi.
- **Téléphone** : même chemin, une carte par changement.

### N5 : Notes d'une classe

- **`/notes`** : les classes de l'année.
- **Une classe**, élément principal : des **barres de A à E**, avec le nombre d'étudiants par lettre, pour l'UE ou le module choisi. Jamais de moyenne ni de pourcentage.
- Dessous : le tableau des étudiants, avec la colonne des noms toujours visible. Une colonne par UE, qui s'ouvre sur ses modules, puis ses évaluations.
- Une note cachée porte un signe et le mot « cachée ». Une case vide dit « pas de note », jamais D.
- Filtres : semestre, UE, module, dans l'adresse. Appuyer sur une barre montre les étudiants de cette lettre.
- **Exporter** donne un fichier Excel avec les mêmes filtres.
- **Téléphone** : une carte par étudiant avec ses lettres d'UE. Le tableau défile dans son cadre.

### N6 : Notes d'un étudiant

- **Élément principal** : une page de semestre, comme un album. Chaque UE est un panneau avec sa **lettre en très grand**.
- **Ouvrir une UE** : ses modules, leurs évaluations, puis l'**échelle de lettres** des compétences : A, B, C, D, avec la lettre obtenue remplie. Une ligne par compétence, bien alignées.
- **Détail des questions** : les points reçus sur le maximum. Sans réponse : « sans réponse, compte 0 ».
- **Rattrapage** : les deux lettres côte à côte. La meilleure porte le mot « retenue ».
- **Bis** (après B6) : les deux lettres côte à côte. Celle de la bis porte le mot « remplace la première », même si elle est plus basse.
- **Pas de résultat** : « Pas encore de résultat ». L'app ne dit jamais que des notes cachées existent.
- **E** : avec une icône et le mot « Échec ».
- Aucun classement, aucune comparaison avec la classe, aucun pourcentage.
- Le personnel autorisé voit la même page, avec les notes cachées signalées.
- **Parent** : la même page, avec le choix de l'enfant. **Ancien étudiant** : ses années passées.
- **Téléphone** : une UE par ligne. **Grand écran** : des panneaux de tailles différentes.

### N7 : Notes entre coéquipiers

- **Élément principal** : un coéquipier par carte, avec quatre grands boutons A, B, C, D.
- En haut : « Ces notes ne changent aucun résultat. Vos coéquipiers ne les voient pas. Le personnel peut les lire. »
- Modifiable jusqu'à la première publication du projet, puis en lecture seule.

### États, identiques partout

Squelette de la vraie forme, vide avec une explication, erreur avec « Réessayer », refus expliqué avec la saisie gardée. Hors ligne, aucune donnée privée, et les actions sont bloquées avec la raison.

## 4. Navigation

- **Nouvelle entrée du menu « Notes »** : « À traiter » et « Classes » pour le personnel. « Mes notes » et « Notes entre coéquipiers » pour l'étudiant.
- **Programme d'une classe** : chaque module mène à ses évaluations (N2).
- N1 → N3 → N4 → publier. N5 → N6.
- **Fermeture d'une année** : chaque note non publiée mène à N3.
- **Fiche d'un étudiant** : lien vers ses notes.
- **Accueil** :

| Rôle | Ce qui s'ajoute |
|---|---|
| Responsable des notes | Les évaluations par état, le dernier import, celles prêtes à publier |
| Étudiant | Ses lettres d'UE du semestre, et un rappel si des coéquipiers restent à noter |
| Parent | Les lettres publiées de chaque enfant |

## 5. Composants

**Réutilisés** : modèle de page, zone de dépôt de fichier, suite d'étapes, barre en parties, tableau, tableau de groupes, panneau de saisie, panneau de détail, grand nombre, étiquette d'état, section à déplier, choix à deux boutons, confirmation, avis de règle, liste de points à vérifier, états vide et erreur, squelette.

| Complété | Pourquoi |
|---|---|
| Dessin des erreurs d'un fichier | Il est dans `features/people` pour l'import des étudiants. Les notes en ont besoin aussi : il passe dans `shared/ui`, sans changer l'import des étudiants |

| Nouveau, dans `shared/ui` | Niveau | Sert à |
|---|---|---|
| Échelle de lettres | Molécule | N6, N7 |
| Barres de lettres | Molécule | N5 |
| Lettres avant et après | Molécule | N4 |
| Colonnes d'états | Organisme | N1 |
| Panneau d'une lettre | Organisme | N6 |

| Nouveau, ailleurs | Contenu |
|---|---|
| `features/evaluations` | N1 à N4, les formulaires, les groupes de projet |
| `features/notes` | N5 à N7 |
| `core/http` | Le téléchargement d'un fichier protégé : modèle, ancien import, export Excel. Rien de tel n'existe encore dans l'app |
| `core/notes` | Les lettres, les états, les types et la lecture des notes, utilisés par les deux et par l'accueil |

Les calculs d'affichage (regrouper les changements, compter les lettres, choisir la lettre retenue) sont dans des fichiers à part, testés.

**Aucune bibliothèque à ajouter.**

## 6. Données

**Existe**, vérifié dans `openapi.json` (adresses après `/api/v1`) :

| Sujet | Appels |
|---|---|
| Liste par état | `GET /evaluations` (année obligatoire, classe, état, pages) |
| Évaluations d'un module | `GET` et `POST /programme-lines/{lineId}/evaluations` |
| Une évaluation | `GET` et `PUT /evaluations/{id}`, `PUT /evaluations/{id}/parts`, `POST /evaluations/{id}/archive` |
| Modèle, vérification, import | `GET /evaluations/{id}/template`, `POST /evaluations/{id}/imports/check`, `POST /evaluations/{id}/imports` |
| Historique | `GET /evaluations/{id}/imports`, `GET /evaluations/{id}/imports/{importId}/file` |
| Magistral, tout le module | Les cinq mêmes appels sous `/programme-lines/{lineId}/lecture-notes` |
| Publier | `POST /evaluations/publish` |
| Sessions d'examen | `GET /exam-sessions` |
| Groupes de projet | `GET` et `POST /evaluations/{id}/groups`, `PUT /project-groups/{id}/members`, `POST /project-groups/{id}/archive` |
| Notes entre coéquipiers | `GET /me/peer-notes`, `PUT /me/peer-notes/{groupId}`, `GET /evaluations/{id}/peer-notes` |
| Notes d'une classe | `GET /notes`, `GET /notes/export` |
| Notes d'un étudiant | `GET /me/notes`, `GET /students/{personId}/notes` |
| Déjà lus | Programme d'une classe, semestres, années, classes, enfants |

**Manque**. Seule B6 bloque quelque chose : la session « bis ». Détails dans `BACKEND_REQUEST.md` :

| N° | Demande | En attendant |
|---|---|---|
| B1 | Dire quels champs sont toujours présents dans les réponses | D'après le code du backend, l'app refuse une réponse sans ses champs essentiels |
| B2 | Dire quand un D vient d'une **absence** | L'app affiche D sans explication |
| B3 | Dire, à la vérification, combien de résultats annuels retourneront « à confirmer » | Un avertissement général |
| B4 | Dire si une évaluation est **verrouillée** | L'app essaie, et affiche le refus du serveur |
| B5 | Donner la **date de publication** | L'accueil montre le semestre le plus récent, pas « les dernières notes » |
| B6 | Gérer la session « **Normale bis** ». La base la prévoit, le backend ne la propose pas | Un nouvel import quand toute la classe recompose. Rien pour quelques étudiants |

## 7. Règles et cas particuliers

| Cas | Ce que fait l'app |
|---|---|
| Crédits d'une UE | Jamais montrés dans un calcul, ni ici ni ailleurs |
| UE de plusieurs modules | Chaque module a le même poids. Un module à E donne une UE à E. Un module sans lettre, et l'UE n'a pas de lettre |
| Étudiant sans note dans un import normal | Il reçoit D. L'app le nomme **avant** de confirmer |
| **Évaluation « bis »** : remplacement en session normale, après une erreur ou un souci technique | **Toute la classe recompose** : possible tout de suite. On importe le nouveau fichier dans la session normale, il remplace l'ancien, qui reste dans l'historique. **Seulement quelques étudiants** : il faut la session « Normale bis » (B6). Sans elle, un fichier partiel donnerait D à tous les autres |
| Étudiant qui a composé A **et** A bis | La lettre de la bis compte, **même plus basse**. Les deux restent visibles |
| Rattrapage après une bis | La meilleure lettre entre la bis et le rattrapage compte. Sans bis, entre A et le rattrapage |
| Étudiant absent à A, puis à la bis | Il garde le D de A |
| Créer une deuxième évaluation nommée « A bis » | À éviter : elle compterait **en plus** de A, et ceux qui ne l'ont pas faite auraient D |
| Étudiant absent d'un fichier de rattrapage | Sa première lettre reste |
| Étudiant parti, ou d'une autre spécialité | Non attendu : pas de D |
| **Étudiant X4 sans PFI** | Pour une UE réservée à une spécialité, il n'est pas attendu. Il faut renseigner les PFI avant d'importer, comme pour les séances |
| Lettre directe | A, B, C ou D dans le fichier. Jamais E |
| Comportement (Cpt) au rattrapage | Impossible. La carte de session est fermée et dit pourquoi |
| CCTL qui remplace un magistral | Seulement dans une session de rattrapage. Il n'apparaît pas « à importer » |
| Changer le coefficient ou « obligatoire » | Refusé quand des notes du module sont publiées ou qu'un résultat annuel est décidé. Le nom reste modifiable |
| Évaluation sans aucun import | Toujours modifiable et supprimable |
| Ajouter une évaluation après une publication | Possible, mais **la lettre du module disparaît** jusqu'au nouvel import. L'app prévient avant |
| Retirer une partie d'un projet | Impossible. Après un import, on ne peut pas non plus en ajouter une, sauf les notes entre coéquipiers |
| Supprimer une évaluation | L'élément disparaît des listes et les lettres du module changent. L'app le dit |
| Le fichier ou les notes ont changé depuis la vérification | Refus `IMPORT_NOT_CONFIRMED`. L'app revient à la vérification |
| Un collègue a importé pendant que je publie | Refus `IMPORT_CHANGED`. Rien n'est publié, l'app relit |
| Plusieurs évaluations publiées ensemble | Toutes ou aucune |
| Fichier trop gros | 1 Mo et 500 étudiants au plus. L'app vérifie la taille avant l'envoi |
| Ancien fichier introuvable | Refus `IMPORT_FILE_LOST`, expliqué |
| Déplacer un étudiant d'un groupe de projet à un autre | Deux appels : il sort, puis il entre. Si le second échoue, l'app dit qu'il est sans groupe |
| Groupe qui a déjà des notes entre coéquipiers | Personne ne peut en sortir |
| Second import d'un projet déjà publié | Les notes entre coéquipiers restent fermées |
| Personnel qui étudie aussi dans la classe | Le serveur cache ses propres notes. L'app n'ajoute rien |
| Étudiant qui ouvre une adresse du personnel | Page « accès refusé » |
| Année fermée ou en préparation | Lecture seule |
| Fichier choisi | Gardé en mémoire le temps de l'import, jamais enregistré sur l'appareil |

## 8. Notifications

| Événement (NOT-03) | Qui la reçoit | Page ouverte |
|---|---|---|
| Des notes sont publiées | Les étudiants qui ont une note, et leurs parents | N6, sur l'évaluation |

- Le backend l'envoie déjà. Le texte donne le nom de l'évaluation, jamais la lettre.
- La route `/open` et le centre de notifications sont dans le module NOT. N6 saura s'ouvrir sur une évaluation.

## 9. Hypothèses et points ouverts

| Point | Ce qu'il dit | Ce que fait le plan |
|---|---|---|
| A6 | Des notes non publiées préviennent à la fermeture, sans la bloquer | Déjà fait |
| A7 | Un nouvel import renvoie un résultat confirmé « à confirmer » | Suivi, et annoncé sur N4 |
| A15, A16, A17 | Pas de rattrapage pour le Cpt, coéquipiers notés dans l'app, effets montrés avant un second import | Suivi |
| O4 | Les types d'évaluation sont-ils définitifs ? | Ceux de la spécification et du backend |
| O5 | Quel résultat pour un absent ? | Le backend donne D, justifié ou non. À confirmer par l'école |
| O6, EVA-06 | L'école doit accepter les différences avec ses anciens fichiers | D'après les tests du backend, **19 lettres sur 1 038** changent : 18 étudiants de l'UE 2.1 passent de B à E, un de l'UE 9.4 passe de D à E. **L'école doit signer avant la vraie utilisation** |
| Session « bis » | Absente de la spécification | Règle confirmée : la bis remplace la première lettre. **À ajouter dans la spécification**, près de EVA-07 |
| O7 | Aucune règle pour proposer un résultat annuel | Pas de proposition |
| O8 | Qui a quel droit ? | À régler dans « Rôles ». Le Responsable des notes a besoin en plus de `EVALUATION.VOIR`, `.CREER`, `.MODIFIER` et de `REFERENTIEL.VOIR` pour la liste des classes |
| O9 | Anciennes notes | Aucune dans la base. L'app n'en invente pas |

## 10. Hors périmètre

- Bulletins et relevés : module DOC.
- Moyennes, rangs, pourcentages et comparaisons entre étudiants : absents de la spécification.
- Modifier une seule note à la main : interdit (EVA-11).
- Proposition de résultat annuel (O7).
- Le module des présences n'est pas touché. **La présence ne change aucune note.**

## 11. Ordre de travail

Chaque étape fonctionne et peut être relue seule.

| | Étape | Résultat visible |
|---|---|---|
| | **Première partie : créer, importer, publier** | |
| ☐ 1 | **Préparation** : droits, menu, adresses, `core/notes`, vérification des réponses, pièces communes de l'import déplacées | « Notes » apparaît, l'import des étudiants marche comme avant |
| ☐ 2 | **N2 Évaluations d'un module** : lire, ajouter, modifier, supprimer | La barre des poids se remplit |
| ☐ 3 | **N3 Une évaluation** : sessions, parties, historique | On voit où elle en est |
| ☐ 4 | **N4 Session, modèle, fichier et erreurs** | Une note trop haute montre sa ligne, rien ne change |
| ☐ 5 | **N4 Effets et confirmation** | « B devient C », puis l'import |
| ☐ 6 | **N1 À traiter et publier** | Trois colonnes, et une publication groupée |
| | **Deuxième partie : consulter et projets** | |
| ☐ 7 | **N6 Notes d'un étudiant** | Les grandes lettres et l'échelle |
| ☐ 8 | **N5 Notes d'une classe** et export | Les barres de A à E et le fichier Excel |
| ☐ 9 | **Groupes de projet** sur N3 | On forme les équipes |
| ☐ 10 | **N7 Notes entre coéquipiers**, et leur lecture sur N3 | Un étudiant note son équipe |
| ☐ 11 | **Accueil et liens** : programme, fiche, fermeture de l'année | Tout se rejoint |
| ☐ + | **Session « Normale bis »**, dès que B6 est faite. Ne retarde pas les autres étapes | Quelques étudiants recomposent, les autres gardent leur lettre |
| ☐ 12 | **Contrôles finaux** : lint, tests, build, 360 px, clavier, deux langues, hors ligne, une classe de 100 | Tout passe |
| ☐ 13 | **`LEARNED_CONCEPT.md`** du module, et mise à jour des précédents | Tu peux expliquer ton code |

**Les écritures se testeront sur un faux serveur, avec des données inventées.** Dans la vraie base, un import et une publication ne s'effacent pas, et une publication envoie de vrais messages.

## 12. Questions pour le développeur

Approuver le plan accepte les réponses recommandées.

| N° | Question | Réponse recommandée |
|---|---|---|
| Q1 | L'étudiant voit-il ses points, question par question ? | **Oui**, la spécification demande le détail (EVA-14). Mais sans total ni pourcentage : seule la lettre est le résultat |
| Q2 | Pour un étudiant qui a composé A **et** A bis, quelle lettre compte ? | **Répondu le 2 janvier 2027** : celle de la bis, même si elle est plus basse. Ceux qui n'ont pas fait la bis gardent A |
| Q3 | Publier plusieurs évaluations en une fois ? | **Oui**, après un panneau qui montre chaque classe concernée |
| Q4 | Sur la page d'une classe, montrer les notes encore cachées ? | **Oui, au personnel autorisé seulement**, avec le mot « cachée ». Il doit pouvoir vérifier avant de publier |
| Q5 | Livrer en une fois ? | **En deux parties, avec un arrêt pour que tu relises** : étapes 1 à 6, puis 7 à 13 |
