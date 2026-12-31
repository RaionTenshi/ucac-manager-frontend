# Ce que j'ai appris : le socle et la structure de l'école (STR)

Prends ton temps : lis une idée, ouvre le fichier indiqué, puis reviens. Si une phrase n'est pas claire, demande-moi : je corrigerai ce fichier.

## 1. Ce que fait ce module

Imagine qu'on construit une école. Avant d'y mettre des élèves, il faut un terrain, une porte d'entrée et des salles.

- **Le socle** est le terrain et la porte. On se connecte, on voit un menu, on choisit sa langue, et l'app s'ouvre même sans Internet pour dire ce qui se passe.
- **La structure** est le plan des salles. L'administrateur y décrit les sites, les bâtiments, les départements, les classes, les promotions et les spécialités.
- Chaque année, une **promotion** monte d'une classe, comme sur un escalier. L'app dessine cet escalier et refuse de sauter une marche.
- Rien n'est jamais effacé : un élément supprimé disparaît des listes, mais les années passées restent lisibles.

## 2. Les concepts

### Les fondations

#### 1. L'application web

**C'est quoi ?** Imagine un restaurant. La salle, avec ses tables et son menu, c'est ce que tu vois. La cuisine, tu ne la vois pas, mais c'est elle qui prépare les plats. Une application web est pareille : le *frontend* (la salle) s'affiche dans le navigateur, et le *backend* (la cuisine) garde les données et vérifie les règles. Ce projet est la salle.

**Pourquoi on en a besoin ici ?** Le navigateur appartient à l'utilisateur : il peut tout y modifier. Les données et les règles importantes doivent donc rester en cuisine. Sans cette séparation, n'importe qui pourrait se donner des droits.

**Où le trouver ?**
- `src/index.html`, ligne 14 : la seule page du projet : Angular la remplit.

**Le code expliqué :** (`src/index.html`, à partir de la ligne 14)

```html
<app-root>
  <!-- Visible pendant le démarrage, puis remplacé par l'app. -->
  <p class="p-10 text-center font-title text-3xl font-semibold text-primary">Ucac-Icam</p>
</app-root>
```

- `<app-root>` est une boîte presque vide. Angular y met toute l'application.
- Le texte `Ucac-Icam` se voit pendant le démarrage. Ensuite, Angular le remplace.

**Le piège à éviter :** croire qu'un bouton caché protège quelque chose. Seule la cuisine (le serveur) protège.

#### 2. Le démarrage du projet

**C'est quoi ?** Le matin, avant d'ouvrir l'école, on allume les lumières, puis on ouvre les classes. Une application a aussi une liste de choses à préparer avant de se montrer.

**Pourquoi on en a besoin ici ?** Il faut connaître la langue et savoir si quelqu'un est déjà connecté avant d'afficher un écran. Sinon, l'écran changerait sous les yeux de l'utilisateur.

**Où le trouver ?**
- `src/main.ts`, ligne 5 : la première ligne exécutée.
- `src/app/app.config.ts`, ligne 6 : la liste des préparatifs.

**Le code expliqué :** (`src/app/app.config.ts`, à partir de la ligne 69)

```ts
provideAppInitializer(() => inject(ActiveLanguage).start()),
provideAppInitializer(() => inject(LoginSession).start()),
```

- `provideAppInitializer` veut dire : « fais ceci avant le premier affichage ».
- La première ligne charge les textes de la langue.
- La seconde demande à Keycloak si l'utilisateur est déjà connecté.

**Le piège à éviter :** mettre ici un travail qui peut durer sans fin. C'est pourquoi les deux préparatifs ont un temps maximum.

#### 3. Les grands dossiers

**C'est quoi ?** Dans une maison, on ne range pas les casseroles dans la salle de bain. Ici, `core` est le compteur électrique (une seule fois pour toute la maison), `shared` est la boîte à outils (utile partout), et chaque dossier de `features` est une pièce.

**Pourquoi on en a besoin ici ?** Avec des centaines de fichiers, on doit deviner où chercher. Et si une pièce dépendait d'une autre, casser l'une casserait l'autre.

**Où le trouver ?**
- `eslint.config.js`, ligne 41 : la règle qui surveille `core`.

**Le code expliqué :** (`eslint.config.js`, à partir de la ligne 48)

```js
files: ['src/app/shared/**/*.ts'],
rules: forbidImports(
  String.raw`^@core/|^@features/|^\.\.?/(.*/)?(core|features)/`,
  "shared ne connaît que shared : il doit rester réutilisable partout dans l'app.",
),
```

- `files` dit quels fichiers sont surveillés : tout le dossier `shared`.
- `forbidImports` interdit d'y utiliser `core` ou `features`.
- La phrase est le message que tu verras si tu te trompes.

**Le piège à éviter :** ajouter un composant qui parle de « promotion » dans `shared`. Il doit aller dans `features/structure`.

#### 4. Le composant

**C'est quoi ?** Une brique de Lego. Elle a une forme, elle fait une chose, et on l'emboîte avec d'autres. Un composant est un morceau d'écran, avec sa classe (ce qu'il sait) et son fichier HTML (ce qu'il montre).

**Pourquoi on en a besoin ici ?** Sans briques, le même bouton serait écrit cinquante fois. Changer sa couleur demanderait cinquante corrections.

**Où le trouver ?**
- `src/app/shared/ui/atoms/progress-bar/progress-bar.ts`, ligne 17 : un petit composant complet.
- `src/app/shared/ui/organisms/period-panel/period-panel.html`, ligne 3 : l'endroit où on le pose.

**Le code expliqué :** (`src/app/shared/ui/molecules/empty-state/empty-state.ts`, à partir de la ligne 6)

```ts
@Component({
  selector: 'app-empty-state',
  imports: [Icon],
  templateUrl: './empty-state.html',
  host: { class: 'flex flex-col items-center gap-4 px-4 py-10 text-center' },
})
export class EmptyState {
  readonly icon = input.required<IconName>();
  readonly message = input.required<string>();
}
```

- `@Component` annonce une brique.
- `selector` est son nom dans le HTML : `<app-empty-state>`.
- `imports` est la liste des autres briques dont elle se sert.
- `templateUrl` dit où est son fichier HTML.
- `host` donne les classes de la boîte qui l'entoure.
- `icon` et `message` sont ce que le parent doit lui donner. `required` veut dire obligatoire.

**Le piège à éviter :** oublier d'ajouter une brique dans `imports`. Le HTML ne la reconnaît alors pas.

#### 5. Le template

**C'est quoi ?** Une lettre à trous : « Bonjour ____ ». Le texte est écrit d'avance, et on remplit les trous. Le template est le fichier HTML du composant, avec des trous que la classe remplit.

**Pourquoi on en a besoin ici ?** On veut écrire l'écran une fois, puis le remplir avec les vraies données de chacun.

**Où le trouver ?**
- `src/app/features/home/pages/home/home.html`, ligne 2 : le salut avec le prénom.

**Le code expliqué :** (`src/app/features/structure/components/molecules/specialty-card/specialty-card.html`, à partir de la ligne 1)

```html
<p class="font-title text-5xl font-bold break-words text-primary">{{ specialty().acronym }}</p>
<h3 class="grow text-lg break-words">{{ specialty().name }}</h3>
```

- `{{ ... }}` est un trou : Angular y écrit la valeur.
- `specialty()` est la spécialité donnée par le parent, et `.acronym` est son sigle.
- `<h3>` est un titre de niveau 3 : un lecteur d'écran l'annonce comme un titre.

**Le piège à éviter :** écrire un calcul compliqué dans les trous. Il va dans la classe, avec un `computed` (expliqué plus bas).

#### 6. Le service et l'injection

**C'est quoi ?** À l'école, il y a un seul secrétariat. Chaque classe ne crée pas le sien : elle va le voir. Un service est ce secrétariat. L'*injection* est la façon de le demander.

**Pourquoi on en a besoin ici ?** Le compte connecté doit être le même partout. Si chaque page créait le sien, l'une dirait « connecté » et l'autre non.

**Où le trouver ?**
- `src/app/core/auth/services/current-account.ts`, ligne 25 : le service du compte.
- `src/app/features/home/pages/home/home.ts`, ligne 37 : une page qui le demande.

**Le code expliqué :** (`src/app/features/home/pages/home/home.ts`, à partir de la ligne 37)

```ts
private readonly account = inject(CurrentAccount);
private readonly api = inject(HomeApi);
private readonly years = this.api.yearsResource();
```

- `inject(CurrentAccount)` demande le secrétariat du compte. Angular donne toujours le même.
- `private` : seule cette classe s'en sert.
- La deuxième ligne demande le service des appels de l'accueil. La troisième lance la lecture des années.

**Le piège à éviter :** appeler `inject` dans une fonction lancée plus tard, comme un clic. Il marche seulement pendant la création de la classe.

#### 7. La route

**C'est quoi ?** Les panneaux d'un hôpital : « Radiologie, couloir 2 ». La route relie une adresse à une page.

**Pourquoi on en a besoin ici ?** On doit pouvoir garder une adresse, l'envoyer, ou recharger la page sans revenir au début.

**Où le trouver ?**
- `src/app/app.routes.ts`, ligne 11 : toutes les routes.
- `src/app/features/structure/structure.routes.ts`, ligne 6 : celles de la structure.

**Le code expliqué :** (`src/app/features/structure/structure.routes.ts`, à partir de la ligne 38)

```ts
path: 'sites/:siteId',
title: 'structure.site',
canMatch: [numericIdsGuard],
canDeactivate: [openPanelGuard],
loadComponent: () => import('./pages/site-detail/site-detail').then((m) => m.SiteDetail),
```

- `path` est l'adresse. `:siteId` est une case à remplir : dans `sites/1`, elle vaut 1.
- `title` est la clé du titre de l'onglet.
- `canMatch` refuse une adresse comme `sites/abc`.
- `canDeactivate` empêche de partir en perdant une saisie.
- `loadComponent` va chercher le fichier de la page.

**Le piège à éviter :** mettre une route `**` (tout le reste) avant les autres. Elle les attraperait toutes.

#### 8. Le chargement à la demande

**C'est quoi ?** Dans une bibliothèque, on ne rentre pas chez soi avec tous les livres. On prend celui qu'on lit. Le *lazy loading* télécharge le code d'une page seulement quand on l'ouvre.

**Pourquoi on en a besoin ici ?** Avec un réseau lent, tout télécharger d'un coup ferait attendre longtemps.

**Où le trouver ?**
- `src/app/app.routes.ts`, ligne 41 : la structure, chargée à part.

**Le code expliqué :** (`src/app/app.routes.ts`, à partir de la ligne 41)

```ts
loadChildren: () =>
  import('@features/structure/structure.routes').then((m) => m.structureRoutes),
```

- `loadChildren` veut dire : ces routes sont dans un autre fichier.
- `import(...)`, avec des parenthèses, télécharge ce fichier au moment voulu.
- `.then` prend ce qui nous intéresse dedans quand il est arrivé.

**Le piège à éviter :** importer la même page en haut d'un autre fichier : elle repart alors dans le premier téléchargement.

#### 9. Le design atomique

**C'est quoi ?** En chimie, des atomes forment des molécules, qui forment des organismes. Ici : un bouton (atome), un champ avec son nom et son erreur (molécule), un menu (organisme), puis un modèle de page et enfin la page.

**Pourquoi on en a besoin ici ?** On sait où ranger chaque brique, et une petite brique ne dépend jamais d'une grande.

**Où le trouver ?**
- `src/app/shared/ui/atoms/button/button.ts`, ligne 16 : un atome.
- `src/app/shared/ui/molecules/form-field/form-field.ts`, ligne 17 : une molécule.
- `src/app/shared/ui/organisms/level-path/level-path.ts`, ligne 26 : un organisme.
- `src/app/shared/ui/templates/content-page/content-page.ts`, ligne 9 : un modèle de page.

**Le code expliqué :** (`src/app/shared/ui/atoms/button/button.variants.ts`, à partir de la ligne 3)

```ts
export const BUTTON_VARIANT_CLASSES: Readonly<Record<ButtonVariant, string>> = {
  primary: 'bg-primary text-on-primary',
  outline: 'border border-primary bg-surface text-primary',
  danger: 'bg-danger text-on-danger',
};
```

- C'est la liste des aspects possibles d'un bouton.
- `Record<ButtonVariant, string>` oblige à remplir une ligne par aspect.
- `primary` est le bouton principal, `outline` les autres, `danger` la suppression.

**Le piège à éviter :** copier un composant pour changer une couleur. On lui ajoute plutôt un aspect.

### Angular au quotidien

#### 10. Le signal

**C'est quoi ?** Un tableau dans la classe où est écrit un nombre. Toute la classe le regarde. Quand la maîtresse le change, tout le monde le voit. Un signal est une boîte qui contient une valeur et que l'écran surveille.

**Pourquoi on en a besoin ici ?** Quand on ouvre le menu du téléphone, l'écran doit changer tout de suite. Avec une variable ordinaire, rien ne préviendrait l'écran.

**Où le trouver ?**
- `src/app/shared/ui/templates/app-frame/app-frame.ts`, ligne 27 : le menu est-il ouvert ?

**Le code expliqué :** (`src/app/shared/ui/templates/app-frame/app-frame.ts`, à partir de la ligne 27)

```ts
protected readonly menuOpened = signal(false);
protected readonly sidebarShown = signal(true);

protected toggleSidebar(): void {
  this.sidebarShown.update((shown) => !shown);
}
```

- `signal(false)` crée la boîte et y met « faux » : le menu est fermé.
- `readonly` : on ne remplace pas la boîte, mais on peut changer ce qu'elle contient.
- `.update(...)` calcule la nouvelle valeur à partir de l'ancienne.
- `!shown` veut dire « le contraire » : montré devient caché.

**Le piège à éviter :** oublier les parenthèses. `menuOpened` est la boîte, `menuOpened()` est ce qu'il y a dedans.

#### 11. Le `computed`

**C'est quoi ?** Le total sur un ticket de caisse. Tu n'écris pas le total toi-même : il se recalcule quand un prix change. Un `computed` est une valeur calculée à partir de signaux.

**Pourquoi on en a besoin ici ?** Le nom affiché dépend du prénom et du nom. Le copier à la main ferait deux vérités qui finiraient par se contredire.

**Où le trouver ?**
- `src/app/shell/shell.ts`, ligne 42 : le nom dans le menu du profil.
- `src/app/features/structure/pages/department-detail/department-detail.ts`, ligne 133 : qui est où cette année-là.

**Le code expliqué :** (`src/app/features/home/pages/home/home.ts`, à partir de la ligne 80)

```ts
protected readonly openYear = computed(() => {
  const year = currentYearOf(valueOf(this.years) ?? []);
  return year?.state === 'OPEN' ? { ...year, progress: progressOf(year, new Date()) } : null;
});
```

- `currentYearOf(...)` choisit l'année à montrer.
- `valueOf(this.years) ?? []` : la liste des années, ou une liste vide si elle n'est pas encore là.
- `year?.state` : lit l'état, sans planter si `year` est vide.
- `{ ...year, progress }` : une copie de l'année avec l'avancement en plus.

**Le piège à éviter :** changer un autre signal à l'intérieur. Un `computed` calcule, il n'agit pas.

#### 12. Le `linkedSignal`

**C'est quoi ?** Un formulaire déjà rempli avec ton ancienne adresse, que tu peux corriger au stylo. La valeur vient d'ailleurs, mais tu as le droit de la changer.

**Pourquoi on en a besoin ici ?** Pour modifier un site, on part de son nom actuel. Un `computed` serait impossible à corriger, et un `signal` serait vide.

**Où le trouver ?**
- `src/app/features/structure/components/organisms/name-form/name-form.ts`, ligne 40 : le nom de départ.

**Le code expliqué :** (`src/app/features/structure/components/organisms/name-form/name-form.ts`, à partir de la ligne 40)

```ts
private readonly values = linkedSignal(() => ({ name: this.initial() }));
protected readonly fields = form(this.values, (path) => {
  requiredText(path.name, () => this.longest());
});
```

- `linkedSignal` part de `initial()`, donné par la page.
- `form(...)` branche les champs sur cette valeur.
- `requiredText` ajoute les règles : obligatoire, et pas trop long.

**Le piège à éviter :** changer la valeur de départ pendant la saisie : tout serait remis à zéro. La page donne donc une copie qui ne bouge pas.

#### 13. L'`effect`

**C'est quoi ?** Une alarme de porte : dès que la porte s'ouvre, elle sonne. Un `effect` est une action lancée quand un signal change.

**Pourquoi on en a besoin ici ?** Si la session s'arrête pendant qu'on lit une page privée, il faut quitter cette page. C'est une action, pas une valeur à calculer.

**Où le trouver ?**
- `src/app/app.ts`, ligne 39 : la sortie des pages privées.
- `src/app/core/i18n/services/translated-title.ts`, ligne 17 : le titre de l'onglet.

**Le code expliqué :** (`src/app/app.ts`, à partir de la ligne 39)

```ts
effect(() => {
  const status = this.account.status();
  if (status === 'anonymous' && wasReady) {
    // La session s'est arrêtée pendant l'utilisation : les pages privées se ferment.
    void this.router.navigate(['/welcome'], { queryParams: { returnUrl: this.router.url } });
  }
  wasReady = status === 'ready';
});
```

- `status` lit l'état du compte. L'effet se relance quand il change.
- `wasReady` retient si on était connecté juste avant.
- `navigate` ouvre la page de bienvenue et garde l'adresse à retrouver.

**Le piège à éviter :** s'en servir pour copier un signal dans un autre. Pour cela, il y a `computed`.

#### 14. `input` et `output`

**C'est quoi ?** Un distributeur de boissons. Tu mets une pièce (l'entrée), il rend une boisson (la sortie). `input` est ce que le parent donne au composant, `output` ce que le composant lui annonce.

**Pourquoi on en a besoin ici ?** Le composant ne sait pas qui l'utilise. On peut donc le poser n'importe où.

**Où le trouver ?**
- `src/app/shared/ui/molecules/choice-switch/choice-switch.ts`, ligne 14 : annonce le choix.
- `src/app/features/access/pages/welcome/welcome.html`, ligne 17 : la page écoute.

**Le code expliqué :** (`src/app/features/access/pages/welcome/welcome.html`, à partir de la ligne 13)

```html
<app-choice-switch
  [label]="'language.label' | transloco"
  [options]="languages"
  [value]="language()"
  (choose)="chooseLanguage($event)"
/>
```

- Les crochets `[ ]` donnent une valeur au composant.
- Les parenthèses `( )` écoutent ce qu'il annonce.
- `$event` est ce qu'il a annoncé : ici, la langue choisie.

**Le piège à éviter :** confondre crochets et parenthèses. Crochets : ça entre. Parenthèses : ça sort.

#### 15. `@if`, `@for`, `@switch`

**C'est quoi ?** `@if` est un videur : il laisse entrer ou non. `@for` est une photocopieuse : une copie par élément. `@switch` est un aiguillage : une seule voie est prise.

**Pourquoi on en a besoin ici ?** Une page montre un squelette, puis des données, ou une erreur. Et le nombre de bâtiments n'est pas connu d'avance.

**Où le trouver ?**
- `src/app/features/structure/pages/site-detail/site-detail.html`, ligne 57 : une carte par bâtiment.
- `src/app/features/structure/pages/site-detail/site-detail.html`, ligne 118 : quel panneau ouvrir.

**Le code expliqué :** (`src/app/features/structure/pages/specialty-list/specialty-list.html`, à partir de la ligne 52)

```html
@for (specialty of view.specialties.items; track specialty.id) {
  <app-specialty-card [specialty]="specialty">
```

- Pour chaque spécialité de la liste, Angular fait une carte.
- `track specialty.id` donne une étiquette à chaque carte. Si la liste change, Angular sait lesquelles garder.
- Plus bas, `@empty` dit quoi montrer si la liste est vide.

**Le piège à éviter :** utiliser le rang (`$index`) comme étiquette d'une liste qui change. Les cartes se mélangent.

#### 16. Le pipe

**C'est quoi ?** Une machine à traduire posée sur un tuyau : un mot entre, un autre sort. Un pipe transforme une valeur juste avant de l'afficher.

**Pourquoi on en a besoin ici ?** La date « 2026-10-01 » doit devenir « 1 octobre 2026 » en français et « 1 October 2026 » en anglais.

**Où le trouver ?**
- `src/app/shared/pipes/local-date-pipe.ts`, ligne 14 : les dates.
- `src/app/shared/pipes/field-error-pipe.ts`, ligne 27 : les erreurs de formulaire.

**Le code expliqué :** (`src/app/shared/pipes/field-error-pipe.ts`, à partir de la ligne 30)

```ts
transform(field: FieldState<unknown>, serverMessage: string | null = null): string | null {
  const error = field.touched() ? field.errors()[0] : undefined;
  if (!error) {
    return serverMessage;
  }
  // Les limites (min, max, maxLength) sont des propriétés de l'erreur : le texte s'en sert.
  return this.transloco.translate(ERROR_KEYS[error.kind] ?? 'forms.invalid', { ...error });
}
```

- `field.touched()` : l'utilisateur est-il déjà passé par ce champ ?
- S'il n'y a pas d'erreur, on montre celle du serveur, s'il y en a une.
- `ERROR_KEYS[error.kind]` trouve le texte qui correspond à la sorte d'erreur.
- `{ ...error }` donne au texte les limites, par exemple 50 caractères.

**Le piège à éviter :** un pipe garde son résultat si sa valeur ne change pas. Ici, `pure: false` l'oblige à recalculer quand la langue change.

#### 17. La directive

**C'est quoi ?** Un autocollant qu'on colle sur un objet pour lui donner un pouvoir. La directive ajoute un comportement à une balise HTML qui existe déjà.

**Pourquoi on en a besoin ici ?** On veut garder un vrai champ du navigateur, avec son clavier et son accessibilité, et changer seulement son aspect.

**Où le trouver ?**
- `src/app/shared/ui/atoms/text-input/text-input.ts`, ligne 11 : l'aspect d'un champ.
- `src/app/shared/directives/modal-dialog.ts`, ligne 23 : l'ouverture d'une fenêtre.

**Le code expliqué :** (`src/app/shared/ui/atoms/text-link/text-link.ts`, à partir de la ligne 4)

```ts
@Directive({
  selector: 'a[appTextLink]',
  host: {
    class:
      'inline-flex min-h-11 min-w-11 items-center gap-2 font-semibold text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
  },
})
```

- `selector: 'a[appTextLink]'` : seulement sur un lien `<a>` qui porte ce mot.
- `host.class` : les classes ajoutées au lien.

**Le piège à éviter :** oublier de l'ajouter dans `imports`. Il n'y a parfois aucune erreur : le lien reste sans style.

#### 18. La projection de contenu

**C'est quoi ?** Un cadre photo. Le cadre est toujours le même, et tu mets la photo que tu veux. `<ng-content>` est le trou du cadre.

**Pourquoi on en a besoin ici ?** Le panneau de formulaire est le même pour un site, une classe ou un bâtiment. Seul le formulaire dedans change.

**Où le trouver ?**
- `src/app/shared/ui/organisms/form-panel/form-panel.html`, ligne 25 : le trou du panneau.
- `src/app/shared/ui/templates/content-page/content-page.html`, ligne 11 : un trou réservé aux boutons.

**Le code expliqué :** (`src/app/shared/ui/organisms/top-bar/top-bar.html`, à partir de la ligne 1)

```html
<div class="flex justify-start"><ng-content select="[menu]" /></div>
<p class="truncate text-center font-title text-xl lg:text-2xl">{{ title() }}</p>
<div class="flex justify-end"><ng-content select="[profile]" /></div>
```

- Il y a deux trous, avec chacun son étiquette : `[menu]` et `[profile]`.
- `select` dit ce qui a le droit d'entrer dans ce trou.
- Au milieu, le titre est écrit par la barre elle-même.

**Le piège à éviter :** croire que le contenu appartient au cadre. Il appartient à la page qui le pose, et c'est elle qui le contrôle.

### TypeScript

#### 19. Le type et l'interface

**C'est quoi ?** La fiche d'inscription de l'école : nom, date de naissance, classe. Une *interface* est cette fiche : elle dit quelles cases existent et ce qu'on y met.

**Pourquoi on en a besoin ici ?** Si tu écris `site.nom` au lieu de `site.name`, TypeScript le dit avant même de lancer l'app.

**Où le trouver ?**
- `src/app/core/school-structure/models/site.ts`, ligne 1 : la fiche d'un site.

**Le code expliqué :** (`src/app/core/school-structure/models/site.ts`, à partir de la ligne 1)

```ts
export interface Site {
  readonly id: number;
  readonly name: string;
  /** Par exemple « Africa/Douala ». */
  readonly timeZone: string;
  readonly deleted: boolean;
}

export type SiteValues = Pick<Site, 'name' | 'timeZone'>;
```

- `readonly` : on lit la case, on ne la change pas.
- `string` est du texte, `number` un nombre, `boolean` un oui ou non.
- `Pick<Site, 'name' | 'timeZone'>` prend seulement deux cases de la fiche : celles qu'on remplit dans le formulaire.

**Le piège à éviter :** croire que TypeScript vérifie ce que le serveur envoie. Les fiches disparaissent quand l'app tourne.

#### 20. L'union de valeurs

**C'est quoi ?** Un feu tricolore : rouge, orange ou vert, et rien d'autre. Une union liste les seules valeurs permises.

**Pourquoi on en a besoin ici ?** L'état d'une année est prévu, ouvert ou fermé. Une faute de frappe comme « OPNE » est refusée.

**Où le trouver ?**
- `src/app/core/academic-years/models/academic-year.ts`, ligne 1 : l'état d'une année.
- `src/app/features/structure/pages/site-detail/site-detail.ts`, ligne 31 : les panneaux possibles.

**Le code expliqué :** (`src/app/features/structure/pages/site-detail/site-detail.ts`, à partir de la ligne 31)

```ts
type SitePanel =
  | { readonly kind: 'edit' | 'delete'; readonly site: Site }
  | { readonly kind: 'new-building' }
  | { readonly kind: 'edit-building' | 'delete-building'; readonly building: Building };
```

- La barre `|` veut dire « ou ».
- Chaque ligne est un panneau possible, reconnu par son `kind` (sa sorte).
- Avec `edit`, on a forcément un site. Avec `edit-building`, on a forcément un bâtiment.

**Le piège à éviter :** ajouter une sorte et oublier de la dessiner dans le HTML : rien ne s'afficherait.

#### 21. La promesse et `async` / `await`

**C'est quoi ?** Tu commandes une pizza et on te donne un ticket. La pizza n'est pas là, mais elle viendra, ou on te dira qu'il y a un problème. Une promesse est ce ticket. `await` veut dire « attends la pizza ».

**Pourquoi on en a besoin ici ?** Demander un jeton à Keycloak prend du temps. Le reste de l'app ne doit pas se figer.

**Où le trouver ?**
- `src/app/core/auth/services/login-session.ts`, ligne 68 : attendre un jeton valable.

**Le code expliqué :** (`src/app/core/auth/services/login-session.ts`, à partir de la ligne 68)

```ts
async freshToken(): Promise<string> {
  try {
    await this.keycloak.updateToken(MIN_VALIDITY_SECONDS);
  } catch (error) {
    if (!isRefreshRefused(error)) {
      throw error;
    }
    return this.expire();
  }
  return this.keycloak.token ?? this.expire();
}
```

- `async` : cette fonction donne un ticket, pas la réponse tout de suite.
- `try` essaie, `catch` attrape le problème.
- Si Keycloak refuse, la session est finie : `expire` ouvre la connexion.
- Si c'est autre chose, comme un réseau coupé, `throw error` prévient l'appelant.

**Le piège à éviter :** oublier le `catch`. Une promesse qui échoue sans être attrapée laisse l'utilisateur sans réponse.

### Parler avec le serveur

#### 22. L'API et HTTP

**C'est quoi ?** Le serveur du restaurant prend ta commande et la porte en cuisine. L'API est la carte des commandes possibles. GET veut dire « montre-moi », POST « crée » ou « fais », PUT « remplace ».

**Pourquoi on en a besoin ici ?** Le frontend et le backend sont deux programmes séparés. Ils ont besoin d'une langue commune.

**Où le trouver ?**
- `src/app/features/structure/services/site-api.ts`, ligne 14 : les commandes sur les sites.

**Le code expliqué :** (`src/app/features/structure/services/site-api.ts`, à partir de la ligne 39)

```ts
updateSite(id: number, values: SiteValues): Observable<Site> {
  return this.http.put(`${this.url}/${id}`, values).pipe(map(toSite));
}
```

- `updateSite` demande de remplacer le site qui a ce numéro.
- `this.http.put` envoie la demande à l'adresse du site.
- `values` est ce qu'on envoie : le nom et le fuseau.
- `map(toSite)` vérifie et transforme la réponse.

**Le piège à éviter :** utiliser GET pour changer quelque chose. GET peut être répété sans prévenir.

#### 23. Supprimer sans effacer

**C'est quoi ?** Quand un élève quitte l'école, on ne brûle pas son dossier. On le range dans une armoire fermée. Pour l'utilisateur, l'élément est supprimé. Dans la base, il est rangé.

**Pourquoi on en a besoin ici ?** Les années passées doivent rester lisibles (règle GEN-01 : rien n'est jamais effacé).

**Où le trouver ?**
- `src/app/features/structure/services/site-api.ts`, ligne 44 : la suppression d'un site.
- `src/app/core/school-structure/mappers/school-structure-mappers.ts`, ligne 26 : comment on reconnaît un élément rangé.

**Le code expliqué :** (`src/app/features/structure/services/site-api.ts`, à partir de la ligne 44)

```ts
deleteSite(id: number): Observable<Site> {
  return this.http.post(`${this.url}/${id}/archive`, null).pipe(map(toSite));
}
```

- Le nom dit ce que voit l'utilisateur : supprimer.
- L'adresse dit ce que fait le serveur : `archive`, ranger.
- C'est un POST. L'API n'a aucun DELETE.

**Le piège à éviter :** afficher le mot « archiver ». L'utilisateur doit lire « Supprimer ».

#### 24. Lire avec `httpResource`

**C'est quoi ?** Un abonnement à un journal : si tu changes d'adresse, le journal suit. `httpResource` lit une donnée et recommence tout seul quand un signal utilisé dans l'adresse change.

**Pourquoi on en a besoin ici ?** Quand on choisit une autre année, la page doit relire les placements de cette année, sans code en plus.

**Où le trouver ?**
- `src/app/core/school-structure/services/school-structure.ts`, ligne 81 : les placements d'une année.
- `src/app/core/http/services/resource-reading.ts`, ligne 6 : lire la valeur sans danger.

**Le code expliqué :** (`src/app/core/school-structure/services/school-structure.ts`, à partir de la ligne 84)

```ts
return httpResource(
  () => {
    const id = yearId();
    return id === undefined ? undefined : `${this.baseUrl}/academic-years/${id}/placements`;
  },
  { parse: toPlacements },
);
```

- `yearId()` lit le signal. S'il change, la lecture recommence.
- `undefined` à la place d'une adresse veut dire « ne demande rien pour l'instant ».
- `parse` vérifie la réponse avant de la donner à la page.

**Le piège à éviter :** lire `value()` après un échec : cela fait planter la page. On passe donc par `valueOf`, qui vérifie d'abord.

#### 25. L'Observable

**C'est quoi ?** Un robinet : rien ne coule tant que tu ne l'ouvres pas. Un Observable est une suite de valeurs à venir, qui commence quand quelqu'un écoute.

**Pourquoi on en a besoin ici ?** `HttpClient` donne des Observables. Créer la demande ne l'envoie pas : elle part quand on l'écoute.

**Où le trouver ?**
- `src/app/core/forms/services/panel-state.ts`, ligne 79 : l'endroit où le robinet s'ouvre.

**Le code expliqué :** (`src/app/core/forms/services/panel-state.ts`, à partir de la ligne 79)

```ts
result = await firstValueFrom(action);
```

- `action` est le robinet : par exemple, créer un site.
- `firstValueFrom` l'ouvre et transforme la première réponse en promesse.
- `await` attend cette réponse.

**Le piège à éviter :** appeler `createSite(...)` sans l'écouter. Il n'y a pas d'erreur, et rien n'est envoyé.

#### 26. Le mapper

**C'est quoi ?** À la douane, on ouvre la valise et on vérifie ce qu'elle contient avant de laisser passer. Le mapper vérifie la réponse du serveur et la met dans notre forme.

**Pourquoi on en a besoin ici ?** Si le serveur change un nom de champ, on veut une erreur claire tout de suite, et non un écran bizarre plus loin.

**Où le trouver ?**
- `src/app/core/school-structure/mappers/school-structure-mappers.ts`, ligne 30 : la vérification d'un site.
- `src/app/core/http/services/response-reader.ts`, ligne 27 : la vérification d'un texte.

**Le code expliqué :** (`src/app/core/http/services/response-reader.ts`, à partir de la ligne 27)

```ts
export function readString(item: Item, field: string): string {
  const value = item[field];
  if (typeof value !== 'string') {
    throw new InvalidResponseError(`Le champ « ${field} » n'est pas un texte.`);
  }
  return value;
}
```

- `item[field]` prend le contenu de la case.
- Si ce n'est pas du texte, on arrête tout avec une erreur.
- L'erreur donne le nom de la case, jamais son contenu : il pourrait être personnel.

**Le piège à éviter :** écrire `as Site` pour faire taire TypeScript. C'est dire à la douane « crois-moi » sans ouvrir la valise.

#### 27. L'intercepteur

**C'est quoi ?** À la poste, chaque lettre passe par une personne qui colle le timbre. Un intercepteur voit passer chaque appel au serveur et peut y ajouter quelque chose.

**Pourquoi on en a besoin ici ?** Le jeton et la langue doivent accompagner tous les appels. Les ajouter à la main partout, c'est en oublier un.

**Où le trouver ?**
- `src/app/core/auth/interceptors/auth-interceptor.ts`, ligne 11 : ajoute le jeton.
- `src/app/core/http/interceptors/accept-language-interceptor.ts`, ligne 7 : ajoute la langue.
- `src/app/core/http/interceptors/read-retry-interceptor.ts`, ligne 11 : réessaie une lecture.
- `src/app/app.config.ts`, ligne 46 : l'ordre de passage.

**Le code expliqué :** (`src/app/core/http/interceptors/request-timeout-interceptor.ts`, à partir de la ligne 7)

```ts
export const requestTimeoutInterceptor: HttpInterceptorFn = (request, next) =>
  next(request.timeout === undefined ? request.clone({ timeout: REQUEST_TIMEOUT_MS }) : request);
```

- `request` est la lettre, `next` l'envoie au suivant.
- Une lettre ne se modifie pas : `clone` en fait une copie avec un temps maximum.
- Si l'appel a déjà son propre délai, on n'y touche pas.

**Le piège à éviter :** donner le jeton à toutes les adresses. L'intercepteur vérifie d'abord que l'appel va vers **notre** API.

#### 28. Les erreurs au même endroit

**C'est quoi ?** Une infirmerie pour toute l'école. Peu importe où tu te blesses, tu vas au même endroit, et on t'explique ce qui se passe.

**Pourquoi on en a besoin ici ?** Un réseau coupé, un serveur lent et un refus sont trois choses différentes. L'utilisateur doit savoir laquelle, avec des mots simples.

**Où le trouver ?**
- `src/app/core/http/services/to-api-failure.ts`, ligne 6 : la seule traduction des erreurs.

**Le code expliqué :** (`src/app/core/http/services/to-api-failure.ts`, à partir de la ligne 10)

```ts
if (error.status === 0) {
  return withoutAnswer(isTimeout(error) ? 'errors.timeout' : 'errors.offline');
}
try {
  return readErrorResponse(error.error);
} catch {
  // Pas une erreur écrite par notre API : par exemple une page HTML d'un serveur intermédiaire.
  return withoutAnswer('errors.unexpected');
}
```

- Un statut 0 veut dire : le serveur n'a pas répondu. On distingue « trop lent » et « pas de réseau ».
- Sinon, on lit le message que le serveur a écrit pour l'utilisateur.
- Si la réponse n'a pas notre forme, on montre notre propre phrase.

**Le piège à éviter :** afficher l'erreur technique. Elle fait peur et peut donner des informations à un pirate.

### La connexion et la sécurité

#### 29. Keycloak

**C'est quoi ?** À l'entrée d'un grand immeuble, un gardien vérifie ta carte d'identité. Les bureaux ne la demandent plus : ils font confiance au gardien. Keycloak est ce gardien.

**Pourquoi on en a besoin ici ?** Garder des mots de passe est dangereux. Notre app ne les voit jamais : ils se tapent chez Keycloak.

**Où le trouver ?**
- `src/app/core/auth/services/login-session.ts`, ligne 28 : toute la connexion.
- `src/app/core/auth/services/keycloak-client.ts`, ligne 8 : la bibliothèque.

**Le code expliqué :** (`src/app/core/auth/services/login-session.ts`, à partir de la ligne 90)

```ts
const connected = await this.keycloak.init({
  onLoad: 'check-sso',
  pkceMethod: 'S256',
  silentCheckSsoRedirectUri: `${this.location.origin}/silent-check-sso.html`,
  checkLoginIframe: false,
  messageReceiveTimeout: ANSWER_TIMEOUT_MS,
});
```

- `init` réveille la bibliothèque.
- `check-sso` demande : « cette personne est-elle déjà connectée ? », sans ouvrir de page.
- `S256` active PKCE : un secret à usage unique, qui empêche un voleur d'utiliser un code de connexion attrapé en route.
- `silentCheckSsoRedirectUri` est la petite page invisible qui reçoit la réponse.

**Le piège à éviter :** construire son propre formulaire de mot de passe dans Angular. C'est interdit dans ce projet.

#### 30. Le jeton

**C'est quoi ?** Le bracelet d'un parc d'attractions. Il prouve que tu as payé, il ne marche que quelques heures, et on le montre à chaque manège. Le jeton prouve que tu es connecté. Il dure 5 minutes et se renouvelle.

**Pourquoi on en a besoin ici ?** Le serveur doit savoir qui parle à chaque appel, sans redemander le mot de passe.

**Où le trouver ?**
- `src/app/core/auth/interceptors/auth-interceptor.ts`, ligne 29 : l'endroit où on montre le bracelet.

**Le code expliqué :** (`src/app/core/auth/interceptors/auth-interceptor.ts`, à partir de la ligne 29)

```ts
next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
```

- `clone` copie la demande.
- `Authorization` est la case où le serveur cherche le bracelet.
- `Bearer` veut dire « porteur » : celui qui porte ce jeton est connecté.

**Le piège à éviter :** le ranger dans `localStorage`. Un programme malveillant dans la page pourrait le lire. Ici, il reste en mémoire et disparaît avec la page.

#### 31. Les droits et leur portée

**C'est quoi ?** Une clé ouvre certaines portes. La clé du concierge ouvre toute l'école, celle d'un professeur ouvre sa salle. Un droit dit *quoi* faire, et sa *portée* dit *où*.

**Pourquoi on en a besoin ici ?** Une personne peut modifier un seul département. On lui montre les boutons de celui-là, pas des autres.

**Où le trouver ?**
- `src/app/core/auth/services/covers.ts`, ligne 7 : la clé ouvre-t-elle cette porte ?
- `src/app/core/auth/services/current-account.ts`, ligne 71 : la question que posent les pages.

**Le code expliqué :** (`src/app/core/auth/services/covers.ts`, à partir de la ligne 8)

```ts
switch (grant.scope) {
  case 'SCHOOL':
    return true;
  case 'DEPARTMENT':
    return grant.targetId !== null && grant.targetId === target.departmentId;
  case 'SITE':
    return grant.targetId !== null && grant.targetId === target.siteId;
```

- « Toute l'école » ouvre tout.
- « Un département » ouvre seulement si le numéro est le même.
- « Un site » fait pareil avec le numéro du site.

**Le piège à éviter :** croire que cela protège. Le serveur refait toujours la vérification : cacher un bouton est un confort.

#### 32. La garde

**C'est quoi ?** Le surveillant à la porte de la cantine : « Ta carte ? ». Une garde décide si une page peut s'ouvrir, et où aller sinon.

**Pourquoi on en a besoin ici ?** Sans elle, une personne non connectée verrait une page vide et des erreurs.

**Où le trouver ?**
- `src/app/core/auth/guards/access-guards.ts`, ligne 21 : les pages réservées.
- `src/app/core/forms/guards/open-panel-guard.ts`, ligne 9 : ne pas perdre une saisie.
- `src/app/core/routing/route-id.ts`, ligne 11 : les adresses mal écrites.

**Le code expliqué :** (`src/app/core/auth/guards/access-guards.ts`, à partir de la ligne 25)

```ts
switch (status) {
  case 'ready':
    return true;
  case 'disabled':
    return router.createUrlTree(['/account-disabled']);
  default:
    return router.createUrlTree(['/welcome'], { queryParams: { returnUrl: state.url } });
}
```

- Compte prêt : `true`, la page s'ouvre.
- Compte non actif : on va vers la page qui l'explique.
- Sinon : on va à la page de bienvenue, en gardant l'adresse demandée dans `returnUrl`.

**Le piège à éviter :** revenir à n'importe quelle adresse après la connexion. `internal-url.ts` vérifie que l'adresse est bien chez nous.

#### 33. La politique de contenu (CSP)

**C'est quoi ?** La liste des invités à l'entrée d'une fête. Celui qui n'est pas sur la liste n'entre pas. La CSP dit au navigateur d'où la page a le droit de charger des choses.

**Pourquoi on en a besoin ici ?** Si quelqu'un réussit à glisser un programme étranger dans la page, le navigateur refuse de le lancer.

**Où le trouver ?**
- `nginx.conf`, ligne 74 : la liste.
- `public/silent-check-sso.html`, ligne 7 : un script dans son propre fichier, comme la liste l'exige.

**Le code expliqué :** (`public/silent-check-sso.html`, à partir de la ligne 7)

```html
<script src="silent-check-sso.js"></script>
```

- Le script est dans un fichier à part.
- Écrit directement dans la page, il serait refusé par la politique de contenu.

**Le piège à éviter :** changer l'adresse de l'API dans `app.config.ts` et l'oublier dans `nginx.conf`. Les appels seraient bloqués.

### Les formulaires

#### 34. Le formulaire à signaux

**C'est quoi ?** Un formulaire papier avec quelqu'un à côté de toi : « Ici, il manque ton nom ». Chaque champ est relié à une valeur, avec ses règles.

**Pourquoi on en a besoin ici ?** L'utilisateur doit voir son erreur à côté du champ, avec des mots clairs, sans attendre le serveur.

**Où le trouver ?**
- `src/app/features/structure/components/organisms/building-form/building-form.ts`, ligne 83 : les règles d'un bâtiment.
- `src/app/core/forms/services/send-form.ts`, ligne 4 : l'envoi.

**Le code expliqué :** (`src/app/features/structure/components/organisms/building-form/building-form.ts`, à partir de la ligne 83)

```ts
protected readonly fields = form(this.values, (path) => {
  requiredText(path.name, LONGEST_NAME);
  required(path.latitude);
  min(path.latitude, -90);
  max(path.latitude, 90);
```

- `form(this.values, ...)` relie les champs aux valeurs.
- `requiredText` : le nom est obligatoire et a une longueur maximale.
- `required` : la latitude est obligatoire.
- `min` et `max` : elle va de -90 à 90, car la Terre s'arrête là.

**Le piège à éviter :** penser que ces règles remplacent celles du serveur. Elles aident l'utilisateur, le serveur décide.

#### 35. Le panneau et la double pression

**C'est quoi ?** Un ascenseur : appuyer dix fois sur le bouton ne le fait pas venir dix fois. `PanelState` retient quel panneau est ouvert, si un envoi est en cours et s'il y a une saisie à perdre.

**Pourquoi on en a besoin ici ?** Avec un réseau lent, on appuie deux fois. Sans protection, on créerait deux promotions.

**Où le trouver ?**
- `src/app/core/forms/services/panel-state.ts`, ligne 10 : l'état du panneau.

**Le code expliqué :** (`src/app/core/forms/services/panel-state.ts`, à partir de la ligne 72)

```ts
if (this.sending()) {
  return;
}
this.sending.set(true);
this.refusal.set(null);
```

- Si un envoi est déjà parti, on s'arrête là.
- Sinon, on note qu'un envoi part.
- On efface l'ancien refus.

**Le piège à éviter :** annoncer « enregistré » avant la réponse du serveur. Ici, la confirmation vient toujours après.

#### 36. Le générique `<T>`

**C'est quoi ?** Une boîte avec une étiquette à remplir : « boîte de ____ ». La même boîte sert pour des billes ou des crayons. `<T>` est l'étiquette vide.

**Pourquoi on en a besoin ici ?** Chaque page a ses propres panneaux. On écrit `PanelState` une fois, et chaque page dit ce qu'elle met dedans.

**Où le trouver ?**
- `src/app/features/structure/pages/site-detail/site-detail.ts`, ligne 98 : l'étiquette remplie.

**Le code expliqué :** (`src/app/features/structure/pages/site-detail/site-detail.ts`, à partir de la ligne 98)

```ts
protected readonly panel = new PanelState<SitePanel>();
```

- `PanelState` est la boîte.
- `<SitePanel>` est ce qu'elle contient ici.
- `new` en fabrique une pour cette page.

**Le piège à éviter :** mettre `any` (n'importe quoi) à la place. TypeScript ne pourrait plus t'aider.

### Les règles de l'école

#### 37. La fonction pure

**C'est quoi ?** Une calculatrice : 2 + 3 donne toujours 5, et rien d'autre ne change dans la pièce. Une fonction pure donne toujours la même réponse pour les mêmes données.

**Pourquoi on en a besoin ici ?** La règle « une promotion monte d'une classe par an » est importante. Seule dans un fichier, sans écran ni réseau, elle se lit et se teste facilement.

**Où le trouver ?**
- `src/app/features/structure/services/placement-rules.ts`, ligne 31 : le niveau attendu.
- `src/app/features/structure/services/class-occupants.ts`, ligne 17 : qui est dans quelle classe.
- `src/app/shared/ui/atoms/scale-circle/scale-circle-layout.ts`, ligne 37 : la taille du cercle.

**Le code expliqué :** (`src/app/features/structure/services/placement-rules.ts`, à partir de la ligne 32)

```ts
for (const placement of situation.promotionPlacements) {
  const year = situation.years.find((one) => one.id === placement.academicYearId);
  const level = situation.allClasses.find((one) => one.id === placement.classId)?.level;
  if (year && level !== undefined && year.id !== situation.year.id) {
    return level + situation.year.startYear - year.startYear;
  }
}
```

- On regarde chaque année où la promotion a déjà une classe.
- `year` est cette année, `level` le niveau de sa classe.
- On ignore l'année qu'on est en train de remplir.
- Niveau attendu = niveau connu + nombre d'années entre les deux. En X2 en 2025, donc en X3 en 2026.

**Le piège à éviter :** y ajouter un appel au serveur ou la date du jour. Elle ne serait plus prévisible. La date est donc donnée de l'extérieur, comme dans `progressOf`.

#### 38. L'état dans l'adresse

**C'est quoi ?** Un marque-page. Il garde l'endroit exact où tu étais. `?year=12` dans l'adresse garde l'année choisie.

**Pourquoi on en a besoin ici ?** En rechargeant la page ou en envoyant le lien, on retrouve la même année.

**Où le trouver ?**
- `src/app/features/structure/pages/department-detail/department-detail.ts`, ligne 86 : l'année lue dans l'adresse.

**Le code expliqué :** (`src/app/features/structure/pages/department-detail/department-detail.ts`, à partir de la ligne 170)

```ts
protected chooseYear(event: Event): void {
  if (event.target instanceof HTMLSelectElement) {
    void this.router.navigate([], { queryParams: { year: event.target.value } });
  }
}
```

- L'utilisateur choisit une année dans la liste.
- `instanceof` vérifie que l'événement vient bien d'une liste de choix.
- `navigate([], ...)` garde la même page et change seulement `year` dans l'adresse.
- La page lit ce `year` et recharge les bonnes données.

**Le piège à éviter :** y mettre quelque chose de personnel. Une adresse se copie et reste dans l'historique.

### L'apparence

#### 39. Tailwind

**C'est quoi ?** Des gommettes : une pour « rond », une pour « grand », une pour « rouge ». On colle celles qu'on veut. Chaque classe Tailwind fait une seule chose.

**Pourquoi on en a besoin ici ?** On voit l'aspect dans le HTML, sans chercher dans un autre fichier, et rien ne se contredit.

**Où le trouver ?**
- `src/app/shared/ui/molecules/shortcut-card/shortcut-card.html`, ligne 2 : une carte.

**Le code expliqué :** (`src/app/shared/ui/atoms/progress-bar/progress-bar.html`, à partir de la ligne 1)

```html
<div class="h-full rounded-full bg-chart-1" [style.width.%]="percent()"></div>
```

- `h-full` : toute la hauteur. `rounded-full` : les bouts ronds.
- `bg-chart-1` : la première couleur des graphiques.
- `[style.width.%]` : la largeur vient d'un calcul, donc elle ne peut pas être une classe.

**Le piège à éviter :** fabriquer un nom de classe avec un `+`. Tailwind lit les fichiers comme du texte et ne le trouverait pas.

#### 40. Les jetons de design

**C'est quoi ?** La boîte de peinture de l'école. Tout le monde prend le même rouge dans le même pot. Si on change le pot, tout change. Un *design token* est une valeur qui a un nom.

**Pourquoi on en a besoin ici ?** Changer la couleur de l'école doit se faire à un seul endroit. Le mode sombre viendra par là aussi.

**Où le trouver ?**
- `src/styles/tokens.css`, ligne 2 : tous les pots de peinture.

**Le code expliqué :** (`src/styles/tokens.css`, à partir de la ligne 17)

```css
--color-surface: var(--color-white);
--color-content: var(--color-black);
--color-content-muted: #666666;
--color-outline: var(--color-grey);
```

- `surface` est le fond des cartes, `content` le texte.
- Le nom dit le **rôle**, pas la couleur. En mode sombre, `surface` pourra devenir noir.
- `var(...)` va chercher la valeur dans un autre pot.

**Le piège à éviter :** écrire `bg-white`. La carte resterait blanche en mode sombre.

#### 41. Le téléphone d'abord

**C'est quoi ?** On prépare d'abord un petit sac, puis on ajoute des choses si on a une valise. Les classes de base sont pour le petit écran. `lg:` ajoute ce qui change sur un grand.

**Pourquoi on en a besoin ici ?** La plupart des étudiants utiliseront un téléphone de 360 pixels de large.

**Où le trouver ?**
- `src/app/shared/ui/organisms/level-path/level-path.html`, ligne 2 : l'escalier change de sens.

**Le code expliqué :** (`src/app/shared/ui/organisms/level-path/level-path.ts`, à partir de la ligne 8)

```ts
const STAIR_CLASSES = [
  { size: 'w-4 lg:h-8', color: 'bg-heat-1' },
  { size: 'w-7 lg:h-16', color: 'bg-heat-2' },
  { size: 'w-10 lg:h-24', color: 'bg-heat-3' },
  { size: 'w-13 lg:h-32', color: 'bg-heat-4' },
  { size: 'w-16 lg:h-40', color: 'bg-heat-5' },
] as const;
```

- Sur téléphone, `w-4`, `w-7`... : chaque marche est plus large que la précédente.
- Sur grand écran, `lg:h-8`, `lg:h-16`... : elle est plus haute.
- `bg-heat-1` à `bg-heat-5` : de plus en plus foncé. Ces teintes servent seulement aux dessins.

**Le piège à éviter :** commencer par l'ordinateur, puis essayer de tout faire rentrer dans un téléphone.

#### 42. Le dessin SVG et les icônes

**C'est quoi ?** Une photo devient floue quand on l'agrandit. Une recette de dessin (« fais un cercle ici ») reste nette. Un SVG est cette recette.

**Pourquoi on en a besoin ici ?** Le cercle d'un bâtiment doit être à l'échelle, et les icônes doivent prendre la couleur du texte.

**Où le trouver ?**
- `public/icons.svg`, ligne 4 : toutes les icônes en un fichier.
- `src/app/shared/ui/atoms/icon/icon.ts`, ligne 19 : le composant qui en montre une.
- `src/app/shared/ui/atoms/scale-circle/scale-circle.html`, ligne 2 : le cercle.

**Le code expliqué :** (`src/app/shared/ui/atoms/icon/icon.html`, à partir de la ligne 1)

```html
<svg fill="currentColor" focusable="false" [class]="sizeClass()">
  <use [attr.href]="address()" />
</svg>
```

- `currentColor` : prends la couleur du texte autour.
- `<use>` va chercher un dessin dans `icons.svg` par son nom.

**Le piège à éviter :** une icône seule n'est pas comprise par tous. Le sens est toujours écrit, à côté ou pour le lecteur d'écran.

#### 43. L'accessibilité

**C'est quoi ?** Une rampe à côté de l'escalier. Elle aide la personne en fauteuil, et aussi celle qui pousse une valise. L'accessibilité permet à tous d'utiliser l'app : sans souris, sans voir l'écran, avec un gros doigt.

**Pourquoi on en a besoin ici ?** Un étudiant aveugle doit pouvoir s'en servir. Et tout le monde gagne à avoir des boutons assez grands.

**Où le trouver ?**
- `src/app/shared/directives/modal-dialog.ts`, ligne 61 : le clavier revient où il était.
- `src/app/shared/ui/atoms/field-control/field-control.ts`, ligne 11 : le nom, l'aide et l'erreur lus ensemble.
- `src/app/shared/ui/organisms/profile-menu/profile-menu.html`, ligne 3 : un menu utilisable au clavier.

**Le code expliqué :** (`src/app/shared/directives/modal-dialog.ts`, à partir de la ligne 32)

```ts
afterNextRender(() => {
  opener = this.document.activeElement;
  this.dialog.showModal();
});
```

- `afterNextRender` attend que la fenêtre soit dessinée.
- `opener` retient quel bouton avait le clavier.
- `showModal` ouvre la fenêtre. Le navigateur garde alors le clavier dedans.

**Le piège à éviter :** mettre un clic sur un `<div>`. Le clavier ne peut pas l'atteindre. On utilise un vrai `<button>`.

#### 44. Les deux langues

**C'est quoi ?** Un menu de restaurant en deux versions. Les plats sont les mêmes, seuls les mots changent. Chaque texte a un nom (une *clé*), et deux fichiers donnent sa traduction.

**Pourquoi on en a besoin ici ?** L'école parle français et anglais. Changer de langue ne doit pas recharger la page.

**Où le trouver ?**
- `public/i18n/fr.json`, ligne 13 : les textes français.
- `src/app/core/i18n/services/active-language.ts`, ligne 35 : le changement de langue.
- `src/app/core/auth/services/language-choice.ts`, ligne 20 : le changement, puis la sauvegarde dans le compte.

**Le code expliqué :** (`src/app/features/structure/components/organisms/placement-form/placement-form.html`, à partir de la ligne 27)

```html
'structure.obstacle.occupied'
  | transloco: { name: option.name, promotion: option.occupant }
```

- `'structure.obstacle.occupied'` est la clé du texte.
- `| transloco` va chercher la traduction.
- Les accolades donnent les mots à glisser dedans : la classe et la promotion.

**Le piège à éviter :** ajouter une clé dans un seul fichier. Un test compare les deux et te le dira.

#### 45. L'app installable et hors ligne (PWA)

**C'est quoi ?** Un livre emprunté reste chez toi même si la bibliothèque est fermée. Le *service worker* est un petit assistant du navigateur : il garde les fichiers de l'app sur l'appareil.

**Pourquoi on en a besoin ici ?** L'app s'ouvre sans réseau et le dit clairement, au lieu de montrer l'erreur du navigateur. On peut aussi l'installer sur l'écran d'accueil.

**Où le trouver ?**
- `ngsw-config.json`, ligne 4 : ce qui est gardé.
- `public/manifest.webmanifest`, ligne 7 : la carte d'identité de l'app installée.
- `src/app/core/pwa/services/network-status.ts`, ligne 5 : y a-t-il un réseau ?
- `src/app/core/pwa/services/app-update.ts`, ligne 11 : les nouvelles versions.

**Le code expliqué :** (`src/app/core/pwa/services/app-update.ts`, à partir de la ligne 26)

```ts
readonly state = computed<UpdateState>(() => {
  if (this.broken()) {
    return 'broken';
  }
  return this.ready() ? 'ready' : 'none';
});
```

- `broken` : un fichier de l'app est perdu, il faut recharger.
- `ready` : une nouvelle version est prête.
- Dans les deux cas, un bandeau **demande** avant de recharger, pour ne pas perdre une saisie.

**Le piège à éviter :** garder aussi les réponses de l'API. L'appareil peut être partagé : le suivant verrait les données du précédent. Seuls les fichiers de l'app sont gardés.

#### 46. La durée de garde des fichiers (`nginx`)

**C'est quoi ?** Le lait et les conserves. Le lait se vérifie souvent, les conserves se gardent des années. `nginx` est le programme qui donne les fichiers au navigateur, et il écrit la date sur chacun.

**Pourquoi on en a besoin ici ?** Un fichier comme `main-AB12CD34.js` change de nom quand son contenu change : on peut le garder. `index.html` garde le même nom : il faut le revérifier.

**Où le trouver ?**
- `nginx.conf`, ligne 54 : la règle.

**Le code expliqué :** (`nginx.conf`, à partir de la ligne 54)

```nginx
map $uri $cache_rule {
    default                                     "no-cache";
    "~-[A-Za-z0-9_]{8}\.(?:js|css|woff2?)$"         "public, max-age=31536000, immutable";
}
```

- `default` : revérifie à chaque fois.
- La seconde ligne reconnaît une empreinte de 8 caractères dans le nom, et permet de garder le fichier un an.

**Le piège à éviter :** garder `ngsw-worker.js` un an, comme avant ce module. Les utilisateurs seraient restés bloqués sur une vieille version.

### La qualité

#### 47. Le test

**C'est quoi ?** Avant de vendre un vélo, on essaie les freins. Un test est un petit programme qui essaie le nôtre et dit si le résultat est le bon.

**Pourquoi on en a besoin ici ?** Quand tu changes quelque chose dans six mois, les tests te diront en quelques secondes si tu as cassé une règle.

**Où le trouver ?**
- `src/app/features/structure/services/placement-rules.spec.ts`, ligne 47 : les règles de placement.
- `src/app/features/structure/pages/department-detail/department-detail.spec.ts`, ligne 22 : une page entière avec un faux serveur.

**Le code expliqué :** (`src/app/features/structure/services/placement-rules.spec.ts`, à partir de la ligne 52)

```ts
it('should only offer the next class the year after', () => {
  expect(free(situation({ promotionPlacements: [placement(25, 2)] }))).toEqual(['X3']);
});
```

- `it` annonce ce qui doit être vrai.
- On place une promotion en X2 l'année d'avant.
- `expect(...).toEqual(['X3'])` : la seule classe proposée doit être X3.

**Le piège à éviter :** changer le test pour qu'il passe. S'il échoue, on cherche d'abord pourquoi.

#### 48. Le contrôle du code (lint)

**C'est quoi ?** Le correcteur d'orthographe d'un texte. ESLint relit le code et souligne ce qui ne suit pas les règles du projet.

**Pourquoi on en a besoin ici ?** Personne ne se souvient de toutes les règles. L'ordinateur, si.

**Où le trouver ?**
- `eslint.config.js`, ligne 30 : l'interdiction de `any`.

**Le code expliqué :** (`eslint.config.js`, à partir de la ligne 29)

```js
'@angular-eslint/component-max-inline-declarations': ['error', { template: 0, styles: 0 }],
'@typescript-eslint/no-explicit-any': 'error',
```

- La première règle interdit d'écrire du HTML ou du style dans un fichier TypeScript.
- La seconde interdit `any`.
- `error` : le contrôle échoue.

**Le piège à éviter :** désactiver une règle pour aller plus vite. Elle est là parce que l'erreur coûte cher plus tard.

## 3. Le voyage d'une action

Suivons une vraie action : **placer la promotion X2032 dans la classe X1**.

1. **Le doigt.** Sur la page de la promotion, l'utilisateur appuie sur « Placer dans une classe ». Le bouton est dans `src/app/features/structure/pages/promotion-detail/promotion-detail.html`, ligne 28.
2. **Le panneau s'ouvre.** La fonction `openPlacement` note l'année et ouvre le panneau : `src/app/features/structure/pages/promotion-detail/promotion-detail.ts`, ligne 221. Le changement d'année lance la lecture des classes déjà occupées.
3. **Les bonnes classes sont proposées.** `placementChoices` regarde chaque classe et dit ce qui empêche de la choisir : `src/app/features/structure/services/placement-rules.ts`, ligne 43.
4. **L'utilisateur choisit X1 et enregistre.** Le formulaire vérifie qu'une classe est choisie, puis annonce son choix : `src/app/features/structure/components/organisms/placement-form/placement-form.ts`, ligne 75.
5. **La page envoie.** Elle appelle `place`, qui passe par `panel.run` pour envoyer une seule fois : `src/app/features/structure/pages/promotion-detail/promotion-detail.ts`, ligne 234.
6. **La demande est préparée.** Le service écrit l'adresse et le contenu : `src/app/features/structure/services/placement-api.ts`, ligne 26.
7. **Les timbres sont collés.** La demande traverse les intercepteurs, dans l'ordre de `src/app/app.config.ts`, ligne 46 : la langue, le temps maximum, puis le jeton.
8. **Le serveur décide.** Il vérifie le jeton, le droit, l'année, le niveau et la place libre. Il enregistre, ou il refuse en disant pourquoi.
9. **La réponse est vérifiée.** `toPlacement` contrôle chaque case : `src/app/core/school-structure/mappers/school-structure-mappers.ts`, ligne 53.
10. **L'écran change.**
    - Si c'est accepté, le panneau se ferme, `finish` affiche « Promotion X2032 placée » et relit les données : `src/app/features/structure/pages/promotion-detail/promotion-detail.ts`, ligne 277. Les signaux changent, et la marche X1 montre l'année.
    - Si c'est refusé, le panneau reste ouvert avec la saisie. Le message du serveur s'affiche : `src/app/features/structure/components/organisms/placement-form/placement-form.html`, ligne 40.

## 4. La carte des fichiers

Un fichier `.spec.ts` contient des tests. Un fichier `.html` est l'écran du fichier `.ts` qui porte le même nom.

### À la racine et dans `public`

| Fichier | Rôle |
|---|---|
| `.prettierrc` | Les règles de mise en forme du code. |
| `angular.json` | Les réglages d'Angular : construction, tests, contrôle, PWA. |
| `eslint.config.js` | Les règles du projet, surveillées par l'ordinateur. |
| `nginx.conf` | Comment les fichiers sont donnés au navigateur : durée de garde et sécurité. |
| `ngsw-config.json` | Ce que l'app garde sur l'appareil pour s'ouvrir hors ligne. |
| `package-lock.json` | La version exacte de chaque bibliothèque. Écrit par l'ordinateur. |
| `package.json` | La liste des bibliothèques et des commandes. |
| `public/i18n/en.json` | Tous les textes en anglais. |
| `public/i18n/fr.json` | Tous les textes en français. |
| `public/icons-license.txt` | La licence des icônes Phosphor. |
| `public/icons.svg` | Toutes les icônes. |
| `public/icons/icon-192.png` | L'icône de l'app installée, petite taille. Provisoire. |
| `public/icons/icon-512.png` | La même, en grand. Provisoire. |
| `public/icons/icon-maskable-512.png` | La même, avec une marge pour Android. Provisoire. |
| `public/manifest.webmanifest` | La carte d'identité de l'app installée : nom, couleur, icônes. |
| `public/silent-check-sso.html` | La page invisible où Keycloak répond « déjà connecté » ou non. |
| `public/silent-check-sso.js` | Transmet cette réponse à l'app. |
| `tsconfig.json` | Les réglages de TypeScript et les raccourcis @core, @shared, @features. |

### `src`

| Fichier | Rôle |
|---|---|
| `src/index.html` | La seule page HTML, remplie par Angular. |
| `src/main.ts` | La première ligne exécutée : lance l'app. |
| `src/styles.css` | Charge Tailwind, les polices et les valeurs du design. |
| `src/styles/tokens.css` | Couleurs, polices, formes et animations. |
| `src/svg-text.d.ts` | Permet aux tests de lire un fichier SVG comme du texte. |

### `src/app` et `src/app/shell`

| Fichier | Rôle |
|---|---|
| `app.config.ts` | Ce que l'app prépare au démarrage : adresses, services, langue, connexion. |
| `app.html` | L'écran de `app.ts`. |
| `app.routes.ts` | Quelle adresse ouvre quelle page. |
| `app.spec.ts` | Teste `app.ts`. |
| `app.ts` | La racine : bandeaux, puis page ou message si le compte est inconnu. |
| `shell/shell.html` | L'écran de `shell.ts`. |
| `shell/shell.ts` | Le cadre des pages : menu, titre, profil, confirmations. |

### `src/app/core`

| Fichier | Rôle |
|---|---|
| `academic-years/mappers/academic-year-mapper.ts` | Vérifie les années reçues et les trie. |
| `academic-years/models/academic-year.ts` | La fiche d'une année. |
| `academic-years/services/year-reading.spec.ts` | Teste `year-reading.ts`. |
| `academic-years/services/year-reading.ts` | Quelle année montrer, et où elle en est. |
| `auth/guards/access-guards.spec.ts` | Teste `access-guards.ts`. |
| `auth/guards/access-guards.ts` | Qui peut ouvrir quelle page. |
| `auth/interceptors/auth-interceptor.spec.ts` | Teste `auth-interceptor.ts`. |
| `auth/interceptors/auth-interceptor.ts` | Ajoute le jeton aux appels vers notre API. |
| `auth/mappers/current-user-mapper.ts` | Vérifie la réponse de GET /me. |
| `auth/models/current-user.ts` | La fiche de l'utilisateur connecté. |
| `auth/models/grant.ts` | La fiche d'un droit et de sa portée. |
| `auth/models/permission.ts` | Le nom des droits utilisés par l'app. |
| `auth/services/covers.spec.ts` | Teste `covers.ts`. |
| `auth/services/covers.ts` | Dit si un droit va jusqu'à un élément. |
| `auth/services/current-account.spec.ts` | Teste `current-account.ts`. |
| `auth/services/current-account.ts` | Qui est connecté et ce qu'il peut faire. |
| `auth/services/internal-url.spec.ts` | Teste `internal-url.ts`. |
| `auth/services/internal-url.ts` | Refuse une adresse de retour qui n'est pas chez nous. |
| `auth/services/keycloak-client.ts` | Crée l'objet de la bibliothèque Keycloak. |
| `auth/services/language-choice.spec.ts` | Teste `language-choice.ts`. |
| `auth/services/language-choice.ts` | Change la langue, puis la garde dans le compte. |
| `auth/services/login-session.spec.ts` | Teste `login-session.ts`. |
| `auth/services/login-session.ts` | Connexion, déconnexion et jeton. |
| `config/api-base-url.ts` | Le nom sous lequel on demande l'adresse de l'API. |
| `config/keycloak-settings.ts` | La fiche des réglages de Keycloak. |
| `device/services/current-position.ts` | Demande la position de l'appareil. |
| `feedback/services/confirmation.ts` | Le message court après une réussite. |
| `forms/guards/open-panel-guard.ts` | Empêche de quitter une page avec un panneau ouvert. |
| `forms/services/panel-state.spec.ts` | Teste `panel-state.ts`. |
| `forms/services/panel-state.ts` | Quel panneau est ouvert, et où en est l'envoi. |
| `forms/services/refusal-for.ts` | Choisit si un refus s'affiche sous un champ. |
| `forms/services/send-form.ts` | Envoie un formulaire valable, ou montre ses erreurs. |
| `forms/services/text-rules.ts` | Les règles d'un texte obligatoire. |
| `http/interceptors/accept-language-interceptor.spec.ts` | Teste `accept-language-interceptor.ts`. |
| `http/interceptors/accept-language-interceptor.ts` | Dit la langue à l'API. |
| `http/interceptors/read-retry-interceptor.spec.ts` | Teste `read-retry-interceptor.ts`. |
| `http/interceptors/read-retry-interceptor.ts` | Réessaie une lecture après une panne courte. |
| `http/interceptors/request-timeout-interceptor.ts` | Donne un temps maximum à chaque appel. |
| `http/mappers/page-mapper.ts` | Vérifie une page d'une liste. |
| `http/models/api-failure.ts` | La fiche d'un échec. |
| `http/models/page.ts` | La fiche d'une page de liste. |
| `http/services/resource-reading.ts` | Lit une ou plusieurs lectures sans danger. |
| `http/services/response-reader.spec.ts` | Teste `response-reader.ts`. |
| `http/services/response-reader.ts` | Vérifie une réponse, champ par champ. |
| `http/services/to-api-failure.spec.ts` | Teste `to-api-failure.ts`. |
| `http/services/to-api-failure.ts` | Transforme toute erreur en échec clair. |
| `i18n/services/active-language.spec.ts` | Teste `active-language.ts`. |
| `i18n/services/active-language.ts` | La langue affichée. |
| `i18n/services/translated-title.ts` | Traduit le titre de l'onglet. |
| `i18n/services/translation-loader.ts` | Va chercher les fichiers de textes. |
| `i18n/translations.spec.ts` | Vérifie que les deux langues ont les mêmes textes. |
| `pwa/services/app-update.spec.ts` | Teste `app-update.ts`. |
| `pwa/services/app-update.ts` | Sait si une nouvelle version attend. |
| `pwa/services/network-status.spec.ts` | Teste `network-status.ts`. |
| `pwa/services/network-status.ts` | Sait si l'appareil a un réseau. |
| `routing/route-id.spec.ts` | Teste `route-id.ts`. |
| `routing/route-id.ts` | Lit et vérifie un numéro dans une adresse. |
| `school-structure/mappers/school-structure-mappers.spec.ts` | Teste `school-structure-mappers.ts`. |
| `school-structure/mappers/school-structure-mappers.ts` | Vérifie et traduit les réponses sur les sites, départements, classes, promotions et placements. |
| `school-structure/models/department.ts` | La fiche d'un département. |
| `school-structure/models/placement.ts` | La fiche d'un placement : une promotion, une classe, une année. |
| `school-structure/models/promotion.ts` | La fiche d'une promotion. |
| `school-structure/models/school-class.ts` | La fiche d'une classe. |
| `school-structure/models/site.ts` | La fiche d'un site. |
| `school-structure/services/school-structure.spec.ts` | Teste `school-structure.ts`. |
| `school-structure/services/school-structure.ts` | Lit la structure de l'école, pour toutes les parties de l'app. |

### `src/app/features`

| Fichier | Rôle |
|---|---|
| `access/pages/account-disabled/account-disabled.html` | L'écran de `account-disabled.ts`. |
| `access/pages/account-disabled/account-disabled.ts` | La page « compte non actif ». |
| `access/pages/forbidden/forbidden.html` | L'écran de `forbidden.ts`. |
| `access/pages/forbidden/forbidden.ts` | La page « accès refusé ». |
| `access/pages/not-found/not-found.html` | L'écran de `not-found.ts`. |
| `access/pages/not-found/not-found.ts` | La page « introuvable ». |
| `access/pages/welcome/welcome.html` | L'écran de `welcome.ts`. |
| `access/pages/welcome/welcome.spec.ts` | Teste `welcome.ts`. |
| `access/pages/welcome/welcome.ts` | La page de bienvenue, avec le bouton de connexion. |
| `home/pages/home/home.html` | L'écran de `home.ts`. |
| `home/pages/home/home.ts` | L'accueil : l'année ouverte et les raccourcis. |
| `home/services/home-api.ts` | Les appels de l'accueil. |
| `structure/components/molecules/building-card/building-card.html` | L'écran de `building-card.ts`. |
| `structure/components/molecules/building-card/building-card.ts` | La carte d'un bâtiment, avec son cercle. |
| `structure/components/molecules/class-card/class-card.html` | L'écran de `class-card.ts`. |
| `structure/components/molecules/class-card/class-card.ts` | La carte d'une classe. |
| `structure/components/molecules/specialty-card/specialty-card.html` | L'écran de `specialty-card.ts`. |
| `structure/components/molecules/specialty-card/specialty-card.ts` | La carte d'une spécialité. |
| `structure/components/organisms/building-form/building-form.html` | L'écran de `building-form.ts`. |
| `structure/components/organisms/building-form/building-form.ts` | Le formulaire d'un bâtiment. |
| `structure/components/organisms/class-form/class-form.html` | L'écran de `class-form.ts`. |
| `structure/components/organisms/class-form/class-form.ts` | Le formulaire d'une classe. |
| `structure/components/organisms/name-form/name-form.html` | L'écran de `name-form.ts`. |
| `structure/components/organisms/name-form/name-form.ts` | Le formulaire d'un nom : département ou promotion. |
| `structure/components/organisms/placement-form/placement-form.html` | L'écran de `placement-form.ts`. |
| `structure/components/organisms/placement-form/placement-form.ts` | Le formulaire pour placer une promotion. |
| `structure/components/organisms/school-tree/school-tree.html` | L'écran de `school-tree.ts`. |
| `structure/components/organisms/school-tree/school-tree.ts` | L'arbre de l'école. |
| `structure/components/organisms/site-form/site-form.html` | L'écran de `site-form.ts`. |
| `structure/components/organisms/site-form/site-form.ts` | Le formulaire d'un site. |
| `structure/components/organisms/specialty-form/specialty-form.html` | L'écran de `specialty-form.ts`. |
| `structure/components/organisms/specialty-form/specialty-form.ts` | Le formulaire d'une spécialité. |
| `structure/components/organisms/structure-forms.spec.ts` | Teste les formulaires de la structure. |
| `structure/mappers/structure-mappers.spec.ts` | Teste `structure-mappers.ts`. |
| `structure/mappers/structure-mappers.ts` | Vérifie les réponses sur les bâtiments et les spécialités. |
| `structure/models/building.ts` | La fiche d'un bâtiment. |
| `structure/models/specialty.ts` | La fiche d'une spécialité. |
| `structure/pages/department-detail/department-detail.html` | L'écran de `department-detail.ts`. |
| `structure/pages/department-detail/department-detail.spec.ts` | Teste `department-detail.ts`. |
| `structure/pages/department-detail/department-detail.ts` | P2 : un département. |
| `structure/pages/overview/overview.html` | L'écran de `overview.ts`. |
| `structure/pages/overview/overview.ts` | P1 : la vue d'ensemble. |
| `structure/pages/promotion-detail/promotion-detail.html` | L'écran de `promotion-detail.ts`. |
| `structure/pages/promotion-detail/promotion-detail.ts` | P4 : une promotion. |
| `structure/pages/site-detail/site-detail.html` | L'écran de `site-detail.ts`. |
| `structure/pages/site-detail/site-detail.ts` | P3 : un site et ses bâtiments. |
| `structure/pages/specialty-list/specialty-list.html` | L'écran de `specialty-list.ts`. |
| `structure/pages/specialty-list/specialty-list.ts` | P5 : les spécialités. |
| `structure/services/class-occupants.ts` | Quelle promotion est dans quelle classe. |
| `structure/services/department-api.ts` | Les appels des départements, classes et promotions. |
| `structure/services/placement-api.ts` | Les appels des années et des placements. |
| `structure/services/placement-rules.spec.ts` | Teste `placement-rules.ts`. |
| `structure/services/placement-rules.ts` | La règle : une classe de plus chaque année. |
| `structure/services/site-api.ts` | Les appels des sites et des bâtiments. |
| `structure/services/specialty-api.ts` | Les appels des spécialités. |
| `structure/services/structure-apis.spec.ts` | Teste les quatre fichiers d'appels de la structure. |
| `structure/structure.routes.ts` | Les adresses de la structure. |

### `src/app/shared`

| Fichier | Rôle |
|---|---|
| `directives/modal-dialog.spec.ts` | Teste `modal-dialog.ts`. |
| `directives/modal-dialog.ts` | Ouvre une fenêtre par-dessus la page et rend le clavier ensuite. |
| `models/coordinates.ts` | La fiche d'un point sur la Terre. |
| `models/language.ts` | Les langues de l'app. |
| `pipes/field-error-pipe.ts` | Choisit le texte d'erreur d'un champ. |
| `pipes/local-date-pipe.spec.ts` | Teste `local-date-pipe.ts`. |
| `pipes/local-date-pipe.ts` | Écrit une date dans la langue affichée. |
| `pipes/local-number-pipe.spec.ts` | Teste `local-number-pipe.ts`. |
| `pipes/local-number-pipe.ts` | Écrit un nombre dans la langue affichée. |
| `ui/atoms/button/button.html` | L'écran de `button.ts`. |
| `ui/atoms/button/button.spec.ts` | Teste `button.ts`. |
| `ui/atoms/button/button.ts` | Le bouton. |
| `ui/atoms/button/button.variants.ts` | Les trois aspects du bouton. |
| `ui/atoms/checkbox/checkbox.ts` | La case à cocher. |
| `ui/atoms/field-control/field-box-classes.ts` | L'aspect commun des champs. |
| `ui/atoms/field-control/field-context.ts` | Ce qu'un champ apprend à sa zone de saisie. |
| `ui/atoms/field-control/field-control.ts` | Relie la saisie à son nom, son aide et son erreur. |
| `ui/atoms/icon/icon-names.spec.ts` | Teste `icon-names.ts`. |
| `ui/atoms/icon/icon-names.ts` | La liste des icônes. |
| `ui/atoms/icon/icon.html` | L'écran de `icon.ts`. |
| `ui/atoms/icon/icon.ts` | Montre une icône. |
| `ui/atoms/initials-avatar/initials-avatar.html` | L'écran de `initials-avatar.ts`. |
| `ui/atoms/initials-avatar/initials-avatar.ts` | Le rond avec les initiales. |
| `ui/atoms/initials-avatar/initials-of.spec.ts` | Teste `initials-of.ts`. |
| `ui/atoms/initials-avatar/initials-of.ts` | Calcule les initiales. |
| `ui/atoms/progress-bar/progress-bar.html` | L'écran de `progress-bar.ts`. |
| `ui/atoms/progress-bar/progress-bar.ts` | La barre d'avancement. |
| `ui/atoms/scale-circle/scale-circle-layout.spec.ts` | Teste `scale-circle-layout.ts`. |
| `ui/atoms/scale-circle/scale-circle-layout.ts` | Calcule la taille du cercle et de sa barre. |
| `ui/atoms/scale-circle/scale-circle.html` | L'écran de `scale-circle.ts`. |
| `ui/atoms/scale-circle/scale-circle.ts` | Le cercle à l'échelle. |
| `ui/atoms/select-input/select-input.ts` | La liste de choix. |
| `ui/atoms/skeleton/skeleton.html` | L'écran de `skeleton.ts`. |
| `ui/atoms/skeleton/skeleton.ts` | La forme grise pendant un chargement. |
| `ui/atoms/status-chip/status-chip.html` | L'écran de `status-chip.ts`. |
| `ui/atoms/status-chip/status-chip.ts` | Un état : une icône et un mot. |
| `ui/atoms/text-input/text-input.ts` | Le champ de texte ou de nombre. |
| `ui/atoms/text-link/text-link.ts` | Le lien. |
| `ui/molecules/breadcrumb/breadcrumb-item.ts` | La fiche d'une page parente. |
| `ui/molecules/breadcrumb/breadcrumb.html` | L'écran de `breadcrumb.ts`. |
| `ui/molecules/breadcrumb/breadcrumb.ts` | Le fil d'Ariane, pour remonter. |
| `ui/molecules/choice-switch/choice-option.ts` | La fiche d'un choix. |
| `ui/molecules/choice-switch/choice-switch.html` | L'écran de `choice-switch.ts`. |
| `ui/molecules/choice-switch/choice-switch.ts` | Quelques choix côte à côte. |
| `ui/molecules/confirmation-message/confirmation-message.html` | L'écran de `confirmation-message.ts`. |
| `ui/molecules/confirmation-message/confirmation-message.ts` | L'aspect du message de réussite. |
| `ui/molecules/empty-state/empty-state.html` | L'écran de `empty-state.ts`. |
| `ui/molecules/empty-state/empty-state.ts` | L'écran vide, avec l'action à faire. |
| `ui/molecules/error-state/error-state.html` | L'écran de `error-state.ts`. |
| `ui/molecules/error-state/error-state.ts` | L'écran d'erreur, avec « Réessayer ». |
| `ui/molecules/form-field/form-field.html` | L'écran de `form-field.ts`. |
| `ui/molecules/form-field/form-field.spec.ts` | Teste `form-field.ts`. |
| `ui/molecules/form-field/form-field.ts` | Un champ avec son nom, son aide et son erreur. |
| `ui/molecules/form-footer/form-footer.html` | L'écran de `form-footer.ts`. |
| `ui/molecules/form-footer/form-footer.ts` | Les boutons du bas d'un formulaire. |
| `ui/molecules/rule-notice/rule-notice.html` | L'écran de `rule-notice.ts`. |
| `ui/molecules/rule-notice/rule-notice.ts` | Explique un refus. |
| `ui/molecules/shortcut-card/shortcut-card.html` | L'écran de `shortcut-card.ts`. |
| `ui/molecules/shortcut-card/shortcut-card.ts` | Un raccourci de l'accueil. |
| `ui/organisms/confirm-dialog/confirm-dialog.html` | L'écran de `confirm-dialog.ts`. |
| `ui/organisms/confirm-dialog/confirm-dialog.ts` | La demande de confirmation. |
| `ui/organisms/form-panel/form-panel.html` | L'écran de `form-panel.ts`. |
| `ui/organisms/form-panel/form-panel.ts` | Le panneau d'un formulaire. |
| `ui/organisms/level-path/level-path.html` | L'écran de `level-path.ts`. |
| `ui/organisms/level-path/level-path.ts` | Le chemin de niveaux, en escalier. |
| `ui/organisms/level-path/path-step.ts` | La fiche d'une marche. |
| `ui/organisms/notice-banner/notice-banner.html` | L'écran de `notice-banner.ts`. |
| `ui/organisms/notice-banner/notice-banner.ts` | Le bandeau : hors ligne, nouvelle version. |
| `ui/organisms/profile-menu/profile-menu.html` | L'écran de `profile-menu.ts`. |
| `ui/organisms/profile-menu/profile-menu.ts` | Le menu du profil. |
| `ui/organisms/sidebar/navigation-item.ts` | La fiche d'une entrée du menu. |
| `ui/organisms/sidebar/sidebar.html` | L'écran de `sidebar.ts`. |
| `ui/organisms/sidebar/sidebar.ts` | Le menu bordeaux. |
| `ui/organisms/top-bar/top-bar.html` | L'écran de `top-bar.ts`. |
| `ui/organisms/top-bar/top-bar.ts` | La barre du haut. |
| `ui/templates/app-frame/app-frame.html` | L'écran de `app-frame.ts`. |
| `ui/templates/app-frame/app-frame.ts` | Le cadre des maquettes. |
| `ui/templates/content-page/content-page.html` | L'écran de `content-page.ts`. |
| `ui/templates/content-page/content-page.ts` | Le modèle d'une page de contenu. |
| `ui/templates/message-page/message-page.html` | L'écran de `message-page.ts`. |
| `ui/templates/message-page/message-page.ts` | Le modèle d'une page avec un message. |

## 5. Vérifie que tu as compris

**Questions**

1. Pourquoi cacher le bouton « Supprimer » ne protège-t-il pas les données ?
2. Quelle est la différence entre un `signal` et un `computed` ?
3. Que se passe-t-il si tu lis `value()` d'une lecture qui a échoué ? Quelle fonction utilise-t-on à la place ?
4. Où se trouve le jeton de connexion, et pourquoi pas dans `localStorage` ?
5. Une promotion est en X2 en 2025-2026. Quelle classe l'app propose-t-elle pour 2027-2028 ?
6. Pourquoi réessaie-t-on une lecture, mais jamais un enregistrement ?
7. Quel mot voit l'utilisateur, et quel mot voit le serveur, quand on supprime un site ?
8. Pourquoi `index.html` n'est-il pas gardé un an par le navigateur ?

**Exercice 1 : changer un texte.** Dans `public/i18n/fr.json`, trouve `"question"` dans la partie `"home"`. Change la phrase de l'accueil, puis lance `npm start` et regarde. Remets ensuite la phrase d'origine.

**Exercice 2 : casser une règle, pour voir un test échouer.** Ouvre `src/app/features/structure/services/placement-rules.ts`, ligne 36. Remplace le `+` par un `-` et lance `npx ng test --watch=false`. Lis les messages : ils te disent quelle règle est cassée. Remets le `+` et relance : tout doit passer.

**Réponses**

1. Parce que le navigateur appartient à l'utilisateur, qui peut appeler le serveur sans le bouton. C'est le serveur qui vérifie.
2. On écrit soi-même dans un `signal`. Un `computed` se calcule tout seul à partir d'autres signaux.
3. La page plante. On utilise `valueOf`, qui donne `null` dans ce cas.
4. En mémoire. Un programme malveillant dans la page pourrait lire `localStorage`.
5. X4 : deux ans plus tard, donc deux classes plus haut.
6. Lire deux fois ne change rien. Enregistrer deux fois pourrait créer deux éléments.
7. L'utilisateur lit « Supprimer ». Le serveur reçoit `archive`.
8. Son nom ne change jamais. S'il était gardé, l'utilisateur ne verrait pas les nouvelles versions.

## 6. Petit dictionnaire

| Mot | En une phrase |
|---|---|
| API | La liste des demandes que le serveur accepte. |
| Backend | Le programme du serveur, qui garde les données et vérifie les règles. |
| Build | La fabrication des fichiers que le navigateur recevra. |
| Clé de traduction | Le nom d'un texte, le même dans toutes les langues. |
| Composant | Un morceau d'écran réutilisable. |
| CSP | La liste des endroits d'où la page peut charger des choses. |
| Frontend | La partie de l'app que l'on voit. |
| Garde | Une fonction qui décide si une page s'ouvre ou se ferme. |
| Injection | Demander un service à Angular, au lieu de le fabriquer. |
| Intercepteur | Une étape par laquelle passe chaque appel au serveur. |
| Jeton | La preuve de connexion, valable quelques minutes. |
| Keycloak | Le programme qui vérifie qui tu es. |
| Lazy loading | Télécharger le code d'une page quand on l'ouvre. |
| Lint | La relecture automatique du code. |
| Mapper | Une fonction qui vérifie et transforme une réponse. |
| Observable | Une suite de valeurs à venir, qui commence quand on l'écoute. |
| Pipe | Une transformation faite juste avant l'affichage. |
| Placement | Une promotion, dans une classe, pour une année. |
| Portée | Jusqu'où va un droit : un site, un département, toute l'école. |
| Promesse | Un ticket pour une réponse qui viendra plus tard. |
| Promotion | Un groupe d'étudiants qui avance ensemble. |
| PWA | Un site que l'on peut installer comme une application. |
| Route | Le lien entre une adresse et une page. |
| Service | Un objet unique, partagé par toute l'app. |
| Service worker | L'assistant du navigateur qui garde les fichiers de l'app. |
| Signal | Une boîte dont l'écran surveille le contenu. |
| Template | Le fichier HTML d'un composant. |
| Test | Un petit programme qui vérifie le nôtre. |
