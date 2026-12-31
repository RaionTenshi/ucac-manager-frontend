# Plan du module YEA : années scolaires et parcours des étudiants

31 décembre 2026. Écrit à partir de `docs/api/openapi.json` et du code du backend. **Mis à jour le même jour avec le commit `c504701`.**

**Statut : approuvé le 31 décembre 2026**, avec les réponses recommandées aux cinq questions.

**Ce que la mise à jour change** (le backend a répondu aux quatre demandes) :

| Sujet | Avant | Maintenant |
|---|---|---|
| Résultat « à confirmer » (B1) | Visible seulement pour celui qui peut fermer l'année | Visible sur chaque ligne, pour tout le personnel qui lit les résultats. Un filtre existe |
| Nombres par promotion (B2) | L'app lisait toutes les lignes et comptait | Un seul appel donne les nombres, avec les noms des promotions et des classes. Y1 et Y2 montrent l'avancement de chaque promotion |
| Champs toujours présents (B3) | L'app devait deviner | C'est écrit dans `openapi.json` |
| Classe supprimée (B4) | À vérifier | **Laissé tel quel**, décision prise côté backend. Limite connue, section 7 |
| Confirmer un groupe | « Garde le résultat actuel » | Précisé, section 7 : un envoi par résultat, et un départ peut aussi être à confirmer |

Statut des étapes : ☐ à faire · ☑ fait

## 1. Résumé

- **Ce que fait le module** : créer une année, décider le résultat de chaque étudiant, fermer l'année, préparer la suivante, puis l'ouvrir. Il gère aussi les départs, les retours et les PFI, et montre le parcours complet d'un étudiant.
- **Pour qui** : l'administration surtout. Un étudiant voit son propre parcours, un parent celui de ses enfants.
- **Vraies données** (comptées, sans lire de fiche) : 12 années, dont 2026-2027 ouverte. **354 étudiants y sont inscrits, et aucun résultat n'est décidé.** 106 sont en X4 et X5, et **aucun n'a encore de PFI** cette année. L'année 2027-2028 n'existe pas encore.
- **Backend** : rien ne bloque et rien n'est en attente. Les réponses sont dans `BACKEND_REQUEST.md`.

## 2. Exigences

| Exigence | Ce qu'elle demande | Où | Test qui le prouve |
|---|---|---|---|
| YEA-01 | Une année a un début et une fin. Deux années ne se chevauchent pas. États : prévue, ouverte, fermée | Y1 | Dates qui se chevauchent : refusées dans le formulaire, puis par le serveur |
| YEA-02 | Une seule année ouverte. Une année fermée ne se rouvre jamais | Y1, Y3, Y4 | Aucun bouton « Rouvrir ». Ouvrir est bloqué si une autre année est ouverte |
| YEA-03 | Fermer et ouvrir sont deux actions séparées. Ce qui est préparé reste caché jusqu'à l'ouverture | Y1, Y3, Y4 + backend | Une année prévue est « introuvable » pour les autres |
| YEA-04 | Refuser la fermeture si un résultat manque, nommer les étudiants, prévenir pour les notes non publiées | Y3 | Le bouton reste fermé avec un seul étudiant sans résultat. Les notes préviennent sans bloquer |
| YEA-05 | Après la fermeture, tout est définitif | Y2, Y3, Y5 | Aucun bouton d'action sur une année fermée |
| YEA-06 | Une seule ligne par étudiant et par année : promotion, classe, site, dominante, résultat | Y2, Y5 | Refus « déjà inscrit » expliqué |
| YEA-07 | Cinq résultats : inscrit, admis, redouble, diplômé, parti | Y2 | « Diplômé » proposé seulement dans la dernière classe, « Admis » jamais dans celle-ci |
| YEA-08 | Proposer un résultat à partir des notes, puis confirmer un par un ou en groupe | Y2, **en partie** | Décision pour un étudiant ou un groupe. **Pas de proposition** : l'école n'a pas donné la règle (O7) |
| YEA-09 | Un nouvel import de notes remet le résultat « à confirmer » | Y2, Y3, Y5 | L'étiquette suit la ligne reçue. Confirmer renvoie le même résultat, avec un envoi par résultat |
| YEA-10 | Fermer prépare l'année suivante. Si elle n'existe pas, une action séparée le fait plus tard | Y3, Y4 | Les deux chemins sont testés |
| YEA-11 | Noter un départ, avec la date et le motif | Y5 | Date future ou hors de l'année refusée. Motif obligatoire |
| YEA-12 | Un étudiant parti peut revenir, avec la même fiche | Y5 | Retour la même année, et réinscription une autre année |
| YEA-13 | En X4 et X5, un PFI donne la dominante. On peut le changer, et l'ancien est gardé | Y2, Y5 | Choix absent en X1, X2, X3. L'ancien PFI est gardé par le backend dans le journal |
| YEA-14 | Lire tout le parcours, année par année | Y5 | Redoublement, départ et retour sont visibles |

### Autres règles concernées

| Exigence | Ce qu'elle demande | Où |
|---|---|---|
| GEN-06 | On prépare une année prévue, on fait vivre une année ouverte, on n'écrit rien dans une année fermée | Partout : les boutons suivent l'état de l'année |
| GEN-08 | Un refus dit quelle règle l'empêche | Avis de règle, déjà construit |
| GEN-09 | Deux personnes en même temps ne cassent rien | Le serveur protège. L'app relit après chaque action |
| ACC-15, ACC-16 | Un parent voit ses enfants. Un ancien étudiant garde son historique | Y5 |
| SEC-03 | Le serveur vérifie tout. Un nom n'est jamais dans l'adresse | Partout : les adresses ne contiennent que des numéros |

### Situations « terminé quand »

| Situation | État |
|---|---|
| Un seul étudiant sans résultat empêche la fermeture, et l'app le nomme | **Oui**, sur Y3 |
| Après la fermeture, les admis et les redoublants sont déjà placés dans l'année suivante. Les diplômés et les partis n'ont pas de ligne | **Oui**, visible sur Y4 |
| Un étudiant parti en 2025 revient en 2027 avec la même fiche | **Oui**, sur Y5 |

## 3. Pages

| Droit | Ce qu'il permet | Portée |
|---|---|---|
| `ANNEE.CREER` | Créer une année, corriger ses dates | Toute l'école |
| `ANNEE.OUVRIR_CLOTURER` | Fermer et ouvrir | Toute l'école |
| `PROGRESSION.CREER_RENTREE` | Préparer l'année suivante | Toute l'école |
| `PROGRESSION.VOIR` | Voir les résultats et les parcours | Selon le rôle |
| `PROGRESSION.MODIFIER_STATUT` | Décider un résultat, noter un départ ou un retour | Selon le rôle |
| `PROGRESSION.MODIFIER_PFI` | Choisir un PFI | Selon le rôle |
| `ETUDIANT.MODIFIER` | Réinscrire un étudiant | Selon le rôle |

Aucune maquette ne montre ces pages : **toutes sont nouvelles**, dans le style des trois premiers modules.

| Page | Adresse | Qui la voit | Question à laquelle elle répond | Action principale |
|---|---|---|---|---|
| Y1 Années | `/years` | Un des six premiers droits | « Où en est l'école dans son calendrier ? » | L'étape suivante de l'année |
| Y2 Résultats | `/years/:yearId/results` | `PROGRESSION.VOIR` | « Que devient chaque étudiant ? » | Décider les résultats choisis |
| Y3 Fermer l'année | `/years/:yearId/close` | `ANNEE.OUVRIR_CLOTURER` | « Peut-on fermer cette année ? » | Fermer |
| Y4 Préparer et ouvrir | `/years/:yearId/prepare` | `PROGRESSION.CREER_RENTREE` ou `ANNEE.OUVRIR_CLOTURER` | « La rentrée est-elle prête ? » | Préparer, puis ouvrir |
| Y5 Parcours | `/years/students/:personId` | `PROGRESSION.VOIR`, l'étudiant, ses parents | « Quel chemin cet étudiant a-t-il fait ? » | Selon la situation |

### Y1 : Années

- **Élément principal** : le **panneau sombre** de l'année ouverte : son nom, ses dates, « Jour 122 sur 365 » et une barre d'avancement.
- Dessous, une **frise** des années, de 2015 à la prochaine : fermée, ouverte ou prévue. Chaque état a une icône et un mot, pas seulement une couleur. Appuyer sur une année montre ses dates et ses liens.
- **L'étape suivante est écrite** : « Créer 2027-2028 », « Décider les résultats », « Fermer », « Préparer » ou « Ouvrir ». C'est le seul bouton principal.
- **Où en sont les résultats** : sous l'étape, une petite barre par promotion de l'année ouverte, « X2031 en X1 : 40 décidés sur 110 ». Appuyer ouvre Y2 sur cette promotion. Seulement avec `PROGRESSION.VOIR`. Si le droit est limité à certaines promotions, le titre dit « Tes promotions », car les nombres ne couvrent pas toute l'école.
- **Nouvelle année** : un panneau avec deux dates. L'app propose la suite logique : du 1er septembre 2027 au 31 août 2028. « Corriger les dates » n'existe que pour une année jamais ouverte.
- **Téléphone** : la frise est verticale. **Grand écran** : horizontale, l'année ouverte au centre.

### Y2 : Résultats

- On choisit une promotion en haut : X2031 en X1, X2030 en X2, etc. Chacune montre combien d'étudiants restent à décider. Les noms arrivent avec les nombres : la page marche donc **sans** `REFERENTIEL.VOIR`. L'année, la promotion et les filtres sont dans l'adresse.
- **Élément principal** : un **diagramme** qui part de la classe et se sépare vers Admis, Redoublent, Diplômés, Partis et « À décider ». Chaque branche porte son nombre. Appuyer dessus filtre les étudiants. Un tableau dit la même chose. Les nombres viennent du serveur. Un résultat absent de la réponse vaut 0.
- **Décider** : cocher des étudiants, puis choisir le résultat dans la barre du bas. L'app confirme : « 62 étudiants de X1 : Admis ». Tout est enregistré, ou rien. Si le serveur refuse, l'app nomme chaque étudiant et la raison.
- On peut revenir à « Inscrit » tant que l'année est ouverte. « Parti » n'est pas dans ce choix : un départ a besoin d'une date et d'un motif, sur Y5.
- **« À confirmer »** : une étiquette sur chaque ligne, et un filtre avec son nombre.
  - Tout le personnel qui lit la page le voit. Le bouton « Confirmer » n'existe que pour ceux qui ont `PROGRESSION.MODIFIER_STATUT`.
  - Un import de notes remet à confirmer **tous les étudiants déjà décidés de la promotion**. Un bouton « Tout confirmer » évite donc de cocher une centaine de cases.
  - La confirmation dit ce qui sera gardé : « 62 Admis, 5 Redoublent, 1 Parti ». On peut aussi changer un résultat au lieu de le confirmer.
- **X4 et X5** : le PFI est écrit sous chaque nom, avec un filtre « Sans PFI ». On choisit un PFI dans un panneau, rangé par dominante, puis « Enregistrer et passer au suivant » (Q3).
- **Année fermée** : la même page, en lecture seule.
- **Téléphone** : une seule liste, filtrée par le diagramme. **Grand écran** : des colonnes, une par résultat.

### Y3 : Fermer l'année

- **Élément principal** : la **liste de contrôle**, avec son verdict en haut.

| Contrôle | Effet |
|---|---|
| Étudiants sans résultat | **Bloque**. Leurs noms, et un lien vers leur promotion |
| Résultats à confirmer | **Bloque**. Même chose |
| Notes non publiées | Prévient. La liste des évaluations. « Après la fermeture, on ne pourra plus les importer ni les publier » |
| Séances pas finies | Prévient, avec leur nombre |
| Date de fin pas encore atteinte | Prévient : « Cette année finit le 31 août 2027 » |
| Année suivante absente | Prévient : « Fermer marche quand même. Crée 2027-2028 avant pour que la rentrée se prépare toute seule » |

- Le bouton « Fermer l'année » reste bloqué tant qu'un contrôle bloque. La confirmation nomme l'année, dit que **c'est définitif**, et demande de cocher « J'ai compris » (Q2).
- Après : un résultat clair, et la suite : « Voir la rentrée 2027-2028 », ou « Créer l'année suivante ».

### Y4 : Préparer et ouvrir

- **Élément principal** : la liste de contrôle de la rentrée, avec un total : « Prête », ou « 12 étudiants sans place ».
- Deux causes sont séparées : **la promotion n'a pas de classe** (lien vers la page de la structure), ou **l'inscription manque** (bouton « Préparer »).
- **Cas des redoublants de X1** : ils rejoignent la promotion suivante. Si X2032 n'est pas encore créée et placée en X1, ils n'ont pas de place. La page l'explique.
- **Préparer** peut être relancé sans risque : il ajoute seulement ce qui manque. Le résultat dit combien de placements et d'inscriptions ont été ajoutés.
- **Les classes de l'année** : chaque promotion à côté de sa classe, pour vérifier d'un coup d'œil. Il faut `REFERENTIEL.VOIR`.
- **Ouvrir** : la confirmation dit que l'année devient visible pour tous. S'il reste des étudiants sans place, il faut cocher « Ouvrir quand même », avec leur nombre.
- Après l'ouverture, une phrase rappelle de choisir les PFI de X4 et X5 : ce n'est possible que dans une année ouverte.

### Y5 : Parcours d'un étudiant

- **Élément principal** : l'**escalier** de X1 à X5 déjà construit, avec le chemin fait. **Redoubler** est une boucle sur la même marche. **Partir puis revenir** est un trou entre deux marches.
- Dessous, une carte par année : classe, promotion, site, PFI, résultat, départs et retours. Le personnel voit aussi « À confirmer », avec un lien vers Y2. Pour l'étudiant et ses parents, le serveur répond toujours « non ».
- Les mots restent neutres : c'est une page personnelle, pas un jugement.

| Action | Quand elle existe |
|---|---|
| Noter un départ | Année ouverte, étudiant « Inscrit ». Si un résultat est déjà décidé, l'app dit de le remettre d'abord à « Inscrit » |
| Noter un retour | Parti pendant l'année ouverte. Il revient dans la même classe |
| Réinscrire | Parti une année passée. On choisit l'année, la promotion et le site |
| Choisir ou changer le PFI | Année ouverte, en X4 ou X5, pas parti |

- Une **erreur de départ** se corrige par un retour le même jour. Le formulaire le dit, car un départ ne s'efface pas.
- **L'étudiant et ses parents** voient la page sans bouton (Q4 pour les motifs).

### États, identiques partout

Comme aux modules précédents : squelette de la vraie forme, vide avec l'action à faire, erreur avec « Réessayer », refus expliqué avec la saisie gardée, hors ligne sans donnée privée et envois bloqués, confirmation seulement après la réponse du serveur.

## 4. Navigation

- **Nouvelle entrée du menu, « Années »** : Années, et Résultats de l'année ouverte.
- Y1 → Y2, Y3, Y4 selon l'année. Y3 → Y2 pour chaque étudiant qui bloque. Y2 → Y5 par le nom. Y3 → Y4 après la fermeture.
- Y4 → les promotions (module STR), par un simple lien.
- **Fiche d'une personne** (module USR) : un lien « Voir le parcours » (Q5). Y5 a le lien inverse.
- **Accueil** : un raccourci « Années » pour l'administration, « Mon parcours » pour un étudiant, et un raccourci par enfant pour un parent.

## 5. Composants

**Réutilisés** : modèle de page, panneau de formulaire, confirmation, liste de contrôle, barre d'avancement, barre du bas, case à cocher, liste avec recherche, étiquette d'état, avis de règle, fil d'Ariane, états vide et erreur, squelette, tableau.

**Complétés** : l'escalier accepte plusieurs passages, une boucle et un trou ; la liste de contrôle accepte un point qui prévient sans bloquer, et un lien ; la confirmation accepte une case à cocher obligatoire.

**Déplacé** : la lecture d'un parcours sert à deux modules. Elle passe de `features/people` à `core/progressions`. Les `LEARNED_CONCEPT.md` concernés seront mis à jour.

| Nouveau, dans `shared/ui` | Niveau | Sert à |
|---|---|---|
| Frise d'étapes | Organisme | Y1 |
| Diagramme de répartition (calcul dans un fichier à part, testé) | Organisme | Y2 |

| Nouveau, dans `features/years` | Niveau |
|---|---|
| Carte d'une année, ligne d'un étudiant, carte d'une année de parcours | Molécules |
| Panneau de l'année ouverte, colonnes de résultats, formulaires (année, départ et retour, réinscription, PFI) | Organismes |

**Aucune bibliothèque à ajouter.** Le diagramme a cinq branches au plus : un dessin SVG suffit.

## 6. Données

**Existe**, vérifié dans `openapi.json` (adresses après `/api/v1`) :

| Sujet | Appels |
|---|---|
| Années | `GET` et `POST /academic-years`, `GET` et `PUT /academic-years/{id}` |
| Fermer | `GET /academic-years/{id}/closing-check`, `POST /academic-years/{id}/close` |
| Rentrée | `GET /academic-years/{id}/preparation`, `POST /academic-years/{id}/prepare`, `POST /academic-years/{id}/open` |
| Résultats | `GET /academic-years/{yearId}/progressions` (filtres `promotionId`, `result` et **`toConfirm`**), `PUT /academic-years/{yearId}/results` |
| Nombres, **nouveau** | `GET /academic-years/{yearId}/result-counts` : promotion, classe, résultat, nombre. Même droit et mêmes étudiants que la liste |
| Un étudiant | `GET /students/{personId}/progressions`, `POST` sur `/departure`, `/return` et `/enrolments`, `PUT /students/{personId}/training-path` |
| PFI | `GET /training-paths` |
| Enfants d'un parent | `GET /me/children` |
| Déjà lus | Promotions, classes, sites, placements d'une année |

**Manque** : rien. Réponses du backend, commit `c504701` :

| N° | Demande | Réponse | Ce que fait l'app |
|---|---|---|---|
| B1 | Dire, sur chaque ligne, si le résultat est « à confirmer » | **Fait** : champ `toConfirm` et filtre | L'étiquette vient de la ligne. Le nombre du filtre est le `total` de la liste filtrée |
| B2 | Donner les nombres par promotion et par résultat | **Fait** : `result-counts`, avec les noms | Un appel pour Y1 et pour le haut de Y2. Y2 lit ensuite les lignes de la promotion choisie : 1 ou 2 appels |
| B3 | Dire quels champs sont toujours présents dans 8 réponses | **Fait** | Un champ obligatoire absent est une erreur. Peuvent être vides : l'année préparée après une fermeture, le nom de la session d'une évaluation, le nom et le prénom d'un étudiant |
| B4 | Ne pas compter une classe supprimée | **Laissé tel quel** | Voir section 7 |

Après chaque décision, l'app relit la liste **et** les nombres, pour qu'ils soient toujours d'accord.

## 7. Règles et cas particuliers

| Cas | Ce que fait l'app |
|---|---|
| Fermer une année | Jamais renvoyé tout seul. Si la réponse se perd, l'app relit l'état de l'année avant de proposer quoi que ce soit |
| Quelqu'un ferme l'année pendant que je décide | Refus `NO_OPEN_YEAR` expliqué. La page passe en lecture seule |
| Une année oubliée entre deux | Refus `YEAR_SKIPPED` : une promotion monte d'une classe par an, sans trou |
| Corriger les dates d'une année déjà préparée | Refus `YEAR_DATES_IN_USE` expliqué |
| Préparer avant la fermeture de l'année d'avant | Bouton fermé, avec la raison |
| Groupe de plus de 200 étudiants | Impossible au serveur. L'app travaille par promotion : 110 étudiants au plus aujourd'hui |
| Résultat contraire à une inscription future | Refus `LATER_ENROLMENT_EXISTS` : l'app nomme l'étudiant |
| Départ | Jamais dans le futur, et dans l'année ouverte. 200 signes au plus pour le motif |
| Confirmer un groupe qui a plusieurs résultats | L'API accepte **un seul résultat par envoi**. L'app fait un envoi par résultat, l'un après l'autre. Chaque envoi est tout ou rien, mais pas l'ensemble : si l'un échoue, l'app s'arrête, dit ce qui est confirmé et ce qui reste, puis relit |
| Un départ à confirmer | Un étudiant parti peut aussi être « à confirmer ». Confirmer renvoie « Parti » : c'est le seul cas où l'app envoie ce résultat ici |
| « Admis » ou « Diplômé » ? | L'app cherche une classe plus haute dans la liste des classes, ce qui demande `REFERENTIEL.VOIR`. Sans ce droit, elle propose les deux, et le serveur refuse le mauvais choix (`WRONG_LEVEL`) |
| Dernière classe supprimée (B4) | Si X5 était supprimée un jour, le serveur refuserait encore « Diplômé » en X4. L'app expliquerait le refus. Aucune classe n'est supprimée aujourd'hui |
| Second départ après un retour | Accepté, mais pas avant la date du retour |
| Retour la même année | « Noter un retour », pas « Réinscrire ». L'app ne montre que la bonne action |
| Réinscription | Seulement les promotions qui ont une classe dans l'année choisie |
| PFI | 28 choix. Certains ont une version 1.0 ou 2.0, d'autres non. Les noms viennent de la base, montrés tels quels dans les deux langues |
| Droit limité à une promotion | On voit et on décide seulement ses étudiants |
| Décider sans `PROGRESSION.VOIR` | Impossible, car la page a besoin de lire la liste. Les deux droits vont ensemble |
| Nom ou prénom inconnu dans la base | « Nom inconnu », comme au module 2. Dans un refus, le serveur écrit alors « null null » : l'app retrouve l'étudiant par sa place dans l'envoi, ou relit la liste de contrôle avant fermeture, et n'affiche pas ce texte |

## 8. Notifications

La spécification (NOT-03) et l'API n'ont **aucun événement** pour ce module. Rien n'est ajouté.

## 9. Hypothèses et points ouverts

| Point | Ce qu'il dit | Ce que fait le plan |
|---|---|---|
| A1 | Le reste de l'app marche sans année ouverte | L'accueil et Y1 disent ce qui manque, sans bloquer le reste |
| A6 | Les notes non publiées préviennent sans bloquer | Y3 |
| A7 | Un nouvel import remet le résultat à confirmer | Y2 et Y3 |
| A8 | Les règles des versions 1.0 et 2.0 sont dans un document de l'école | L'app laisse choisir. Elle ne calcule pas la version |
| O7 | **Avec quels résultats un étudiant est-il admis, redoublant ou diplômé ?** L'école n'a pas répondu | Pas de proposition. Les personnes décident |
| O8 | Qui a quel droit ? | Aujourd'hui, seuls l'Administrateur et « Responsable des appréciations » peuvent voir et décider. À régler dans C6 |

## 10. Hors périmètre

- Proposer un résultat à partir des notes : attend O7 et le module EVA.
- Rouvrir une année, ou annuler une année prévue : l'API ne le permet pas. On peut seulement corriger ses dates.
- Créer ou placer une promotion : module STR, déjà fait.
- Lire l'ancien PFI et qui l'a changé : le journal (module AUD).
- Publier les notes (EVA), gérer les séances (PRG).
- Des statistiques d'une année à l'autre : la spécification n'en demande pas ici.

## 11. Ordre de travail

Chaque étape fonctionne et peut être relue seule.

| | Étape | Résultat visible |
|---|---|---|
| ☑ 1 | **Préparation** : droits, menu, adresses, modèles, vérification des réponses, déplacement du parcours dans `core` | « Années » apparaît |
| ☑ 2 | **Y1 Années** : panneau, avancement par promotion, frise, créer, corriger les dates | On voit les 12 années et ce qui reste à décider |
| ☑ 3 | **Y2 Résultats**, lecture : promotion, diagramme, colonnes, étiquette et filtre « À confirmer » | Une année passée se relit |
| ☑ 4 | **Y2 Décider** : un étudiant, un groupe, confirmer, tout confirmer | Une promotion décidée |
| ☑ 5 | **Y5 Parcours**, lecture : escalier, boucle, trou, cartes. Liens depuis la fiche et l'accueil | Un redoublement se voit |
| ☑ 6 | **Y5 Actions** : départ, retour, réinscription | Un étudiant part et revient |
| ☑ 7 | **PFI**, sur Y2 et Y5 | Une dominante apparaît |
| ☑ 8 | **Y3 Fermer** : contrôles, confirmation, résultat | L'app nomme ceux qui bloquent |
| ☑ 9 | **Y4 Préparer et ouvrir** | La rentrée est prête |
| ☑ 10 | **Contrôles finaux** : lint, tests, build, 360 px, clavier, deux langues, faux serveur | Tout passe |
| ☑ 11 | **`LEARNED_CONCEPT.md`** du module, et mise à jour des précédents | Tu peux expliquer ton code |

### Écarts avec le plan

Le module est fini le 31 décembre 2026. Aucune page ajoutée, aucune exigence retirée. Quelques détails ont changé pendant le travail :

| Prévu | Fait | Pourquoi |
|---|---|---|
| Choisir la promotion en haut de Y2 | Une liste de choix, qui dit combien il reste à décider | Elle tient sur un téléphone, quel que soit le nombre de promotions |
| Une seule liste sur téléphone | Les étudiants restent groupés par résultat, les uns sous les autres. Le diagramme filtre | On voit le résultat de chacun sans le répéter sur chaque ligne |
| Panneau de l'année ouverte dans `features/years` | Composant partagé `period-panel` | L'accueil avait déjà le même : il est maintenant écrit une seule fois |
| Préparer : un bouton | Une confirmation avant l'envoi | L'action crée des inscriptions pour toute l'école |
| Une année qui laisse un trou : refus du serveur | Y3 et Y4 le disent avant l'envoi | L'utilisateur n'a pas à essayer pour l'apprendre |
| Une adresse par année pour Y2 | Aussi `/years/results`, sans numéro : l'année ouverte | Le menu ne connaît pas le numéro de l'année ouverte |

**Toutes les écritures se testeront sur le faux serveur.** Fermer une année ne s'annule pas : ne l'essaie pas dans ton Docker avec la vraie base, sauf si tu peux la restaurer.

## 12. Questions pour le développeur

Approuver le plan accepte les réponses recommandées.

| N° | Question | Réponse recommandée |
|---|---|---|
| Q1 | Le guide veut **des colonnes** pour les résultats. Sur un téléphone, elles seraient trop étroites. Que faire ? | **Une liste filtrée sur téléphone, des colonnes sur grand écran.** On déplace les étudiants avec des cases et un bouton, sans glisser : cela marche aussi au clavier |
| Q2 | Fermer une année est **définitif**. Une simple confirmation suffit-elle ? | **Non : ajouter une case « J'ai compris que c'est définitif ».** C'est rapide, et cela évite un appui par erreur |
| Q3 | L'API choisit le PFI **d'un étudiant à la fois**, et 106 étudiants attendent. Comment aller vite ? | **« Enregistrer et passer au suivant »**, dans l'ordre de la liste. Un PFI est un choix personnel : pas d'action de groupe |
| Q4 | L'API donne le **motif d'un départ** à l'étudiant et à ses parents aussi. Faut-il le montrer ? | **Non : seulement les dates pour eux**, et le motif pour ceux qui ont `PROGRESSION.VOIR`. Un motif peut être délicat. La fiche du module 2 suivra la même règle. Ce n'est pas une protection : l'API l'envoie quand même |
| Q5 | Ajouter un lien « Voir le parcours » change **la fiche d'une personne** et l'accueil, déjà approuvés. D'accord ? | **Oui.** Les actions restent sur Y5, donc la fiche ne se remplit pas de boutons |
