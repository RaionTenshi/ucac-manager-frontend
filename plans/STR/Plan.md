# Plan du module 1 : socle de l'application et structure de l'école (STR)

État : **approuvé le 30 décembre 2026**, avec les réponses recommandées.
Rédigé le 30 décembre 2026, à partir de la spécification 1.3 et de l'API du backend (commit `8100dac`).
Mis à jour le même jour : le backend a répondu aux demandes B1 à B4. La suppression et la correction d'un placement entrent donc dans ce plan.

Statut des étapes : ☐ à faire · ☑ fait

## 1. Résumé

- **Le socle** : la connexion, le menu, les deux langues, les couleurs et les composants de base. Tous les modules suivants s'en servent.
- **La structure (STR)** : les sites, départements, classes, promotions, spécialités et bâtiments de l'école.
- **Pour qui** : aujourd'hui, seul le rôle Administrateur a les droits sur la structure. Un autre rôle pourra les recevoir plus tard, sans changer le code.
- **Backend** : tout ce dont le module a besoin existe. Il reste une demande de texte, non bloquante (B5 dans `BACKEND_REQUEST.md`).

## 2. Exigences

### Structure

| Exigence | Ce qu'elle demande | Où | Test qui le prouve |
|---|---|---|---|
| STR-01 | Gérer les sites (Douala au départ) | Pages P1 et P3 | Création et modification d'un site ; fuseau horaire refusé par le serveur |
| STR-02 | Gérer les départements (X au départ) | Pages P1 et P2 | Création et renommage ; nom déjà pris |
| STR-03 | Gérer les classes : département, niveau, cycle | Page P2 | Création ; niveau déjà pris ; niveau non modifiable ensuite |
| STR-04 | Gérer les promotions d'un département | Pages P2 et P4 | Création et renommage ; nom déjà pris |
| STR-05 | Chaque année, une promotion est dans une seule classe et monte d'un niveau par an | Pages P2 et P4 | Calcul de la classe attendue ; refus d'un saut de niveau ; refus d'une classe déjà occupée ; correction et retrait d'un placement, et leur refus |
| STR-06 | Gérer les spécialités et dire quelles classes en ont (X4 et X5) | Pages P5 et P2 | Création ; sigle déjà pris ; case « a des spécialités » d'une classe |
| STR-07 | Gérer les bâtiments : position et rayon de signature | Page P3 | Validation de la latitude, de la longitude et du rayon ; calcul du cercle |

### Règles générales mises en place par le socle

| Exigence | Ce qu'elle demande | Où | Test |
|---|---|---|---|
| ACC-01 | Keycloak gère la connexion ; l'app ne voit jamais le mot de passe | `core/auth` | Retour à la bonne page après connexion ; session expirée |
| SEC-01 | Le serveur vérifie tout ; cacher un bouton n'est qu'un confort | Backend. L'app affiche les boutons selon les droits | Calcul des droits avec et sans la bonne portée |
| GEN-01 | Rien n'est effacé, on archive | Bouton « Supprimer » sur P1 à P5, qui appelle l'archivage du serveur | L'élément disparaît après la réponse du serveur ; un refus montre ce qui l'utilise encore |
| GEN-06 | On ne place une promotion que dans une année prévue ou ouverte | Formulaire de P4 + backend | Les années fermées ne sont pas proposées |
| GEN-08 | Un refus dit quelle règle l'empêche, dans la langue de l'utilisateur | Composant « avis de règle » | Le message du serveur est affiché tel quel |
| QLT-01 | Tout existe en français et en anglais, au choix | `core/i18n` | Les deux fichiers ont les mêmes clés ; en-tête de langue envoyé |
| QLT-02 | Fonctionne sur téléphone et ordinateur, installable | Toutes les pages, PWA | Vérification à la main à 360 px |

### Situations « terminé quand » de la spécification

| Situation | État |
|---|---|
| Un département, ses classes et ses promotions sont créés, **puis supprimés** sans abîmer les années passées | Oui : classes et promotions d'abord, puis le département. Les années passées restent lisibles |
| L'app refuse une classe d'un autre département, ou un saut de niveau | Oui : le formulaire ne le propose pas, et le refus du serveur est affiché |

**Le module STR peut donc être terminé en entier avant de commencer USR.**

## 3. Pages

Droits utilisés : `REFERENTIEL.VOIR` (voir), `REFERENTIEL.CREER` (créer et placer), `REFERENTIEL.MODIFIER` (modifier), `REFERENTIEL.SUPPRIMER` (supprimer, ou retirer un placement).
Une *portée* dit jusqu'où va un droit : une promotion, un département, un site ou toute l'école.

### Pages du socle

| Page | Adresse | Pour qui | Question à laquelle elle répond | Source du design |
|---|---|---|---|---|
| S1 Bienvenue | `/welcome` | Non connecté | « Où est-ce que je me connecte ? » Un bouton vers Keycloak | Nouvelle |
| S2 Accueil | `/` | Tout compte actif | « Où en est l'année ? » | `dashboard_start.png` |
| S3 Messages | `/forbidden`, `/account-disabled`, page introuvable | Tous | « Pourquoi je ne vois rien ? » | Nouvelle |

**S2 Accueil.** On garde le titre « Bonjour, Franck » et la phrase de la maquette. J'ajoute en dessous un panneau sombre avec l'année ouverte et son avancement (dates données par l'API), puis des raccourcis vers les modules disponibles. Le reste de l'accueil grandira avec chaque module.

### P1 : Vue d'ensemble de l'école

- **Adresse** : `/structure` · **Droit** : `REFERENTIEL.VOIR`
- **Question** : « Comment l'école est-elle organisée, et quelle promotion est dans quelle classe cette année ? »
- **Action principale** : ouvrir un département. Créer un site ou un département est secondaire et demande une portée « toute l'école ».
- **Design** : nouvelle page, dans le style de `Admin_attendance_view.png`.
- **Élément principal (hero)** : un arbre visuel de l'école. Une branche « Départements » mène aux classes : niveau, promotion actuelle, présence de spécialités. Une branche « Sites » mène aux bâtiments.
- **Écart avec le guide de design** : il dessine l'arbre « site → département → classes ». Or ni la spécification ni l'API ne relient un département à un site. Je ne l'invente pas : ce sont deux branches séparées.
- **Téléphone** : l'arbre devient vertical, une branche après l'autre. **Grand écran** : l'arbre va de gauche à droite.

### P2 : Un département

- **Adresse** : `/structure/departments/:departmentId` · **Droit** : `REFERENTIEL.VOIR`
- **Question** : « Où en est chaque promotion dans le parcours X1 à X5 ? »
- **Action principale** : créer une promotion. Autres : créer ou modifier une classe, renommer le département.
- **Design** : nouvelle page.
- **Hero** : un **chemin de niveaux** (des marches de X1 à X5), avec chaque promotion debout sur sa marche de l'année choisie. Un choix d'année permet de regarder le passé.
- **Ensuite** : les classes en cartes (niveau, cycle, spécialités), puis les promotions sans classe cette année : anciennes, ou jamais placées.
- **Téléphone** : marches empilées, la plus haute en haut. **Grand écran** : escalier horizontal.

### P3 : Un site et ses bâtiments

- **Adresse** : `/structure/sites/:siteId` · **Droit** : `REFERENTIEL.VOIR`
- **Question** : « Où les étudiants peuvent-ils signer leur présence ? »
- **Action principale** : ajouter un bâtiment. Autre : modifier le site (nom, fuseau horaire).
- **Design** : nouvelle page.
- **Hero** : une carte par bâtiment, avec un cercle dessiné à l'échelle du rayon et une barre d'échelle en mètres. Dans le formulaire, le cercle grandit et rétrécit pendant la saisie.
- **Pas de vraie carte géographique** : elle demanderait un service extérieur, donc ton accord.
- **Page vide au départ** : la sauvegarde ne contient **aucun bâtiment**. L'écran vide explique à quoi ils servent et propose d'ajouter le premier.
- **Téléphone** : une carte par ligne. **Grand écran** : deux ou trois par ligne.

### P4 : Une promotion

- **Adresse** : `/structure/departments/:departmentId/promotions/:promotionId` · **Droit** : `REFERENTIEL.VOIR`
- **Question** : « Quel chemin cette promotion a-t-elle suivi, et où va-t-elle ensuite ? »
- **Action principale** : placer la promotion dans une classe pour une année. Autres : corriger ou retirer un placement fait par erreur, renommer, supprimer.
- **Design** : nouvelle page.
- **Hero** : le même chemin de niveaux, avec l'année écrite sur chaque marche parcourue.
- **Téléphone** : chemin vertical. **Grand écran** : chemin horizontal, historique à côté.

### P5 : Les spécialités

- **Adresse** : `/structure/specialties` · **Droit** : `REFERENTIEL.VOIR`
- **Question** : « Quelles spécialités existent, et dans quelles classes choisit-on la sienne ? »
- **Action principale** : créer une spécialité (portée « toute l'école »).
- **Design** : nouvelle page.
- **Hero** : les classes sur le chemin de niveaux, avec celles qui ouvrent les spécialités mises en avant, puis une carte par spécialité avec son sigle en très grand.
- **Précision** : une classe « a » ou « n'a pas » de spécialités. L'API ne permet pas de choisir lesquelles classe par classe.
- **Téléphone** : cartes l'une sous l'autre. **Grand écran** : trois par ligne.

### États, identiques pour P1 à P5

| État | Ce que l'utilisateur voit |
|---|---|
| Chargement | Un squelette de la vraie forme (marches, arbre, cercles) |
| Vide | Un petit dessin, une phrase et l'action à faire |
| Erreur | Ce qui s'est passé et un bouton « Réessayer » |
| Refusé | Page S3, ou un avis de règle dans le formulaire. La saisie est gardée |
| Hors ligne | Un bandeau, aucune donnée privée, actions désactivées avec la raison |
| Réussite | Une confirmation courte, seulement après la réponse du serveur |

Les créations et modifications se font dans un panneau : plein écran sur téléphone, sur le côté sur ordinateur. Si on ferme avec des changements non enregistrés, l'app prévient.

### Supprimer, sur P1 à P5

- Le bouton « Supprimer » se trouve dans la page ou la carte de l'élément. Il n'apparaît qu'avec `REFERENTIEL.SUPPRIMER`. Pour un site, un département ou une spécialité, la portée doit être « toute l'école ».
- Une confirmation nomme l'élément et dit : « Cet élément n'apparaîtra plus dans l'app ». C'est **définitif** : le serveur n'a pas d'appel pour revenir en arrière.
- Si le serveur refuse, l'app liste ce qui utilise encore l'élément, par exemple « 2 classes : X1, X2 ».
- Une année passée montre encore l'élément, avec la mention « Supprimé ».

## 4. Navigation

- **Menu des maquettes** : barre latérale bordeaux, bouton hamburger, titre, photo. Sur téléphone, le menu s'ouvre depuis le hamburger.
- **Entrées dans ce module** : « Tableau de bord » et « Structure ». Notes, Matériel, Présence et Documents apparaîtront avec leur module : pas de lien vers une page qui n'existe pas.
- « Structure » n'apparaît que si l'utilisateur a `REFERENTIEL.VOIR`. Sous-menu : Vue d'ensemble, Spécialités.
- **Chemins** : P1 → P2 → P4, et P1 → P3. Un fil d'Ariane (la liste des pages parentes) permet de remonter.
- **Menu du profil** : nom, langue, déconnexion.
- **Écarts avec les maquettes** :

| Maquette | Ce que je propose | Raison |
|---|---|---|
| Texte noir sur l'entrée active du menu | Texte bordeaux | Le tableau des couleurs impose cette couleur pour un élément choisi |
| Photo de profil | Initiales | L'API ne fournit aucune photo |
| Cloche | Ajoutée avec le module Notifications | Un bouton qui n'ouvre rien serait trompeur (question Q4) |
| Titre « Student » sur toutes les pages, même celles de l'administrateur | Titre de la section ouverte | Voir question Q5 |

## 5. Composants

Il n'y a rien à réutiliser : le bouton d'origine (`shared/components/atoms/button`) est déjà supprimé dans ton dossier de travail, et `app.ts` l'importe encore. **L'app ne peut donc pas compiler aujourd'hui.** L'étape 1 règle ce point.

| Niveau | Nouveaux composants dans `shared/ui` |
|---|---|
| Atomes | bouton, icône, champ texte, liste de choix, case à cocher, étiquette d'état, avatar à initiales, squelette, cercle à l'échelle |
| Molécules | champ de formulaire (nom, aide, erreur), avis de règle, état vide, état d'erreur, fil d'Ariane, message de confirmation |
| Organismes | barre latérale, barre du haut, panneau de formulaire, demande de confirmation, chemin de niveaux, bandeau hors ligne, bandeau de mise à jour |
| Modèles de page | cadre de l'app, page de liste, page de détail, page de message |

| Composants propres à `features/structure` | Niveau |
|---|---|
| Carte de classe, carte de bâtiment, carte de spécialité, carte de promotion | Molécules |
| Arbre de l'école ; formulaires de site, département, classe, promotion, placement, spécialité, bâtiment | Organismes |

**Icônes** : famille **Phosphor**, comme dans ton Figma (licence MIT, gratuite). J'ai vérifié que celles du menu et de la structure existent. Seules les icônes utilisées sont copiées dans un fichier `public/icons.svg`. Aucune bibliothèque n'est ajoutée.

## 6. Données

**Modèles** : utilisateur connecté, droit, année, site, département, classe, promotion, placement (une promotion dans une classe pour une année), spécialité, bâtiment, erreur de l'API.

Toutes les adresses commencent par `/api/v1`.

| Besoin | Appel | État |
|---|---|---|
| Utilisateur et droits | `GET /me` | Existe |
| Langue | `PUT /me/language` | Existe |
| Années | `GET /academic-years` | Existe |
| Sites | `GET`, `POST /sites` · `GET`, `PUT /sites/{id}` | Existe |
| Bâtiments | `GET`, `POST /sites/{siteId}/buildings` · `GET`, `PUT .../{buildingId}` | Existe |
| Départements | `GET`, `POST /departments` · `GET`, `PUT /departments/{id}` | Existe |
| Classes | `GET`, `POST /departments/{departmentId}/classes` · `GET`, `PUT .../{classId}` | Existe |
| Promotions | `GET`, `POST /departments/{departmentId}/promotions` · `GET`, `PUT .../{promotionId}` | Existe |
| Classes d'une promotion, par année | `GET /promotions/{promotionId}/placements` | Existe |
| Toutes les classes d'une année | `GET /academic-years/{academicYearId}/placements` | Existe (B2) |
| Placer une promotion, ou corriger sa classe | `PUT /promotions/{promotionId}/placements/{academicYearId}` | Existe |
| Spécialités | `GET`, `POST /specialties` · `GET`, `PUT /specialties/{id}` | Existe |
| Retirer un placement | `POST /promotions/{promotionId}/placements/{academicYearId}/withdraw` | Existe (B3) |
| Supprimer (archiver) un élément | `POST` sur l'adresse de l'élément, suivie de `/archive`, pour les six éléments | Existe (B1) |

P1, P2 et P5 lisent les classes d'une année en un seul appel. L'exception `rxResource` prévue avant n'est plus utile.
**Élément supprimé dans une année passée** : les listes ne le donnent plus. L'app le lit alors par son identifiant, et son champ `archivedAt` (date de suppression) est rempli.

**Données réelles utiles pour les essais** (sauvegarde du 29 décembre) : 1 site, 1 département, 5 classes, 14 promotions, 5 spécialités, 0 bâtiment, 12 années dont 2026-2027 ouverte. Aucune année prévue. X2022 n'a aucun placement, et X2018 à X2021 commencent en X3 : le chemin de niveaux doit supporter ces trous.

## 7. Règles et cas particuliers

| Cas | Ce que fait l'app | Code du serveur |
|---|---|---|
| Nom déjà utilisé | Message sous le champ | `NAME_ALREADY_USED` |
| Fuseau horaire inconnu | Choix dans une liste, donc rare | `TIME_ZONE_UNKNOWN` |
| Deux classes au même niveau | Message sous le champ | `LEVEL_ALREADY_USED` |
| Changer le niveau d'une classe | Champ verrouillé, avec la raison | `CLASS_RULE_VIOLATED` |
| Cycle qui redescend | Avis de règle | `CLASS_RULE_VIOLATED` |
| Sigle déjà utilisé | Message sous le champ | `ACRONYM_ALREADY_USED` |
| Classe d'un autre département | Jamais proposée | `PLACEMENT_WRONG_DEPARTMENT` |
| Saut de niveau | Seule la classe attendue peut être choisie | `PLACEMENT_SKIPS_LEVEL` |
| Classe déjà occupée cette année | Affichée, non sélectionnable, avec le nom de la promotion | `PLACEMENT_ALREADY_EXISTS` |
| Année fermée | Non proposée | `NO_OPEN_YEAR` |
| Compte non actif | Page S3 | `ACCOUNT_DISABLED` |
| Supprimer un élément encore utilisé | Avis de règle avec la liste de ce qui l'utilise | `ITEM_IN_USE` |
| Modifier un élément supprimé entre-temps | Avis de règle, puis relecture des données | `ITEM_ARCHIVED` |
| Corriger ou retirer un placement déjà utilisé (étudiants, programme, groupes...) | Avis de règle avec ce qui en dépend | `PLACEMENT_IN_USE` |

- **Corriger un placement** demande `REFERENTIEL.CREER` et `REFERENTIEL.MODIFIER`. Si la promotion est aussi placée dans une autre année, il faut d'abord retirer ses placements, puis la replacer : l'app l'explique.
- **Limites de saisie** (API) : site 50 caractères, département 100, classe 50, promotion 50, spécialité 70, sigle 10, bâtiment 100 ; cycle 1 ou 2 ; rayon supérieur à 0 ; latitude de -90 à 90 ; longitude de -180 à 180.
- Une promotion renommée entre-temps ou une double pression : le bouton se bloque pendant l'envoi, et la page relit les données après chaque enregistrement.
- **Session** : le jeton (la preuve de connexion) dure 5 minutes et se renouvelle tout seul. Il reste en mémoire, jamais dans le stockage du navigateur. Après 30 minutes sans activité, il faut se reconnecter ; on revient sur la même page.

## 8. Notifications

Aucun événement de la structure ne déclenche de notification. La cloche, les messages push et la page `/open` viendront avec le module NOT.

## 9. Hypothèses et points ouverts

| Point | Ce qu'il dit | Ce que fait le plan |
|---|---|---|
| A9 | Une activité a lieu sur un seul site | Aucun effet ici. Confirme que le site ne dépend pas du département |
| O8 | Qui a quel droit ? | Rien n'est écrit en dur : les droits viennent de `GET /me`. Aujourd'hui, seul l'administrateur voit la structure |
| O13 | Le serveur aura-t-il une adresse HTTPS ? | Nécessaire pour installer l'app sur un téléphone. En attendant, essais sur `localhost` |

## 10. Hors périmètre

- Personnes et contrats (USR) : plan suivant.
- Créer, ouvrir ou fermer une année (YEA) ; créer un compte ou un rôle (ACC).
- Notifications et messages push (NOT).
- Mode sombre : préparé par les couleurs, pas activé.
- Vraie carte géographique.
- Semestres : l'API les donne, mais aucune exigence STR ne les demande.

## 11. Ordre de travail

Chaque étape fonctionne et peut être relue seule.

| | Étape | Résultat visible |
|---|---|---|
| ☑ 1 | **Remise en ordre** : installation, passage de SCSS à CSS, fichier des couleurs, polices servies par l'app (plus par Google), chemins `@core`, `@shared`, `@features`, TypeScript plus strict, ESLint, icônes | L'app compile, les contrôles passent |
| ☑ 2 | **Langues** : français et anglais, changement immédiat, formats de date et de nombre | On change de langue sans recharger |
| ☑ 3 | **Composants de base** : atomes et molécules de la section 5 | Un bouton, un champ et leurs états |
| ☑ 4 | **Connexion** : Keycloak, `GET /me`, droits, erreurs centralisées | On se connecte et on se déconnecte |
| ☑ 5 | **Cadre et accueil** : menu, barre du haut, S1, S2, S3 | L'app ressemble aux maquettes |
| ☑ 6 | **PWA** : installation, écran hors ligne, mise à jour ; réglages de `nginx.conf` | L'app s'ouvre sans réseau, sans donnée privée |
| ☑ 7 | **P1 Vue d'ensemble**, avec création d'un site et d'un département, et leur suppression | L'arbre de l'école |
| ☑ 8 | **P2 Département** : chemin de niveaux, classes, promotions, suppression | Les promotions sur leurs marches |
| ☑ 9 | **P4 Promotion** : historique, placement, correction, retrait, suppression | Une promotion est placée, puis corrigée |
| ☑ 10 | **P3 Site et bâtiments**, avec suppression | Le cercle à l'échelle |
| ☑ 11 | **P5 Spécialités**, avec suppression | Les cartes et les classes concernées |
| ☑ 12 | **Contrôles finaux** : lint, tests, build, 360 px, clavier, deux langues | Tout passe |
| ☑ 13 | **`LEARNED_CONCEPT.md`** : les bases et tous les concepts du module, en français | Tu peux expliquer ton code |

**Point d'attention pour l'étape 6** : `nginx.conf` garde aujourd'hui tous les fichiers `.js` pendant un an. Le fichier de la PWA (`ngsw-worker.js`) ne doit pas l'être, sinon les utilisateurs resteraient bloqués sur une vieille version.

**Ce que je te demande de faire pour l'étape 4** : démarrer le backend. Son fichier `.env` n'existe pas encore, et je ne modifie pas ce dossier. Dans le dossier du backend, copie `.env.example` vers `.env`, remplis ses trois lignes, puis lance `docker compose up -d --build`.

### Ce qui a changé pendant le travail

| Sujet | Ce qui était prévu | Ce qui est fait, et pourquoi |
|---|---|---|
| P1 | Tout l'arbre d'un coup | Seuls le département et le site ouverts sont chargés : l'API donne les classes et les bâtiments parent par parent |
| Années passées | Nom des éléments supprimés | Sur P2, le nom s'affiche si la personne a le droit `REFERENTIEL.SUPPRIMER`, que l'API exige pour ces listes. Sinon, elle lit « Classe supprimée » ou « Promotion supprimée » |
| P2 | - | « Promotions sans classe cette année-là » mélange les promotions sorties et celles jamais placées |
| Supprimer un site ou un département | - | Se fait sur sa propre page, puis l'app revient à la vue d'ensemble |
| Listes | - | 100 éléments au maximum, avec un message s'il y en a plus |
| Hors ligne | Écran hors ligne | Au démarrage, aucune donnée privée. Si le réseau tombe pendant l'utilisation, ce qui est affiché reste lisible, un bandeau prévient et les enregistrements sont bloqués |
| Composants | Page de liste et page de détail ; deux bandeaux ; carte de promotion | Un seul modèle de page et un seul bandeau suffisent. La carte de promotion n'était pas utile |
| Dossiers | - | `src/app/shell` contient le cadre de l'app. Les années sont dans `core`, car l'accueil et la structure s'en servent |
| PWA | `@angular/pwa` | Seul `@angular/service-worker` est installé. Les fichiers sont écrits à la main |
| Icône de l'app | - | Provisoire : « UI » en blanc sur bordeaux. À remplacer par le logo officiel |

**Avant la mise en ligne :** les adresses de l'API et de Keycloak sont celles de ton ordinateur (`localhost`), dans `src/app/app.config.ts` **et** dans `nginx.conf`. Il faudra changer les deux.

### Bibliothèques à ajouter

| Bibliothèque | Pourquoi | Prévue par nos règles |
|---|---|---|
| `keycloak-js` | Connexion | Oui |
| `@angular/pwa` (installe `@angular/service-worker`) | App installable | Oui |
| `@fontsource/lora`, `@fontsource/crimson-text` | Polices sans Google | Oui |
| `angular-eslint`, avec `eslint` et `typescript-eslint` | Contrôle du code | Oui |
| `@angular/aria` | Menus accessibles au clavier | Oui |

## 12. Questions pour le développeur

Approuver le plan accepte les réponses recommandées.

| N° | Question | Réponse recommandée |
|---|---|---|
| Q1 | *Réglée* : la suppression existe côté backend. | Plus rien à décider |
| Q2 | Pour un bâtiment, faut-il un bouton « Utiliser ma position », en plus de la saisie de la latitude et de la longitude ? Le navigateur demande alors l'autorisation. | **Oui**, seulement quand on appuie dessus. Recopier des coordonnées à la main est une source d'erreurs |
| Q3 | Transloco (la bibliothèque des langues) est installé en version d'essai `9.0.0-alpha`. La version stable est `8.4.1`. Laquelle garder ? | **La version stable**, si elle passe les contrôles avec Angular 22. Une version d'essai peut changer sans prévenir |
| Q4 | La cloche des maquettes peut-elle attendre le module Notifications ? | **Oui** |
| Q5 | Que veut dire « Student » en haut de toutes les maquettes, même celles de l'administrateur ? | **Afficher le titre de la section ouverte**, par exemple « Structure » |
| Q6 | *Réglée* : l'appel unique existe, donc plus d'exception `rxResource`. | Plus rien à décider |
| Q7 | Quelle langue avant la connexion ? Aujourd'hui, le code affiche l'anglais par défaut. | **Celle du navigateur**, sinon le français. Après la connexion, celle du compte |
