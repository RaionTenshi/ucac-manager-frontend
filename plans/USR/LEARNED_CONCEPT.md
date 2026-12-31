# Ce que j'ai appris : les personnes et les contrats (USR)

Ce fichier suit celui du [module 1](../STR/LEARNED_CONCEPT.md). Les idées déjà vues là-bas (signal, service, mapper, garde, formulaire...) ne sont pas répétées : ici, seulement ce qui est nouveau. Si une phrase n'est pas claire, demande-moi : je corrigerai ce fichier.

## 1. Ce que fait ce module

Le module 1 a construit l'école. Maintenant, des gens y entrent.

- **L'annuaire** est le grand registre à l'entrée. On tape un nom, on trouve la personne.
- **La fiche** est le dossier de quelqu'un : qui il est, son histoire à l'école, ses contrats, sa famille et ses compétences. Une personne n'a qu'un seul dossier, même si elle a été étudiante, puis professeure, puis maman d'un élève.
- **Les arrivées** : on inscrit un étudiant ou on embauche quelqu'un, en trois étapes.
- **L'import** : au lieu d'écrire 200 étudiants un par un, on donne une feuille Excel. Si une seule ligne est fausse, rien n'est enregistré.
- **Les dossiers à compléter** : les anciennes données ont des trous. Cette page les compte et aide à les remplir.

## 2. Les concepts

### Ranger le code quand l'app grandit

#### 1. Déménager du code partagé

**C'est quoi ?** Deux enfants ont chacun besoin de la même règle. Au lieu d'en acheter deux, on la pose sur l'étagère commune. Quand deux parties de l'app ont besoin du même code, on le range à un endroit que les deux peuvent atteindre.

**Pourquoi on en a besoin ici ?** Les personnes ont besoin des promotions et des sites, qui étaient dans `features/structure`. Une partie n'a pas le droit d'en importer une autre. La **lecture** de la structure a donc déménagé dans `core/school-structure`. Copier le code aurait donné deux versions, qui finiraient par être différentes.

**Où le trouver ?**
- `src/app/core/school-structure/services/school-structure.ts`, ligne 33 : le service commun de lecture.
- `src/app/features/structure/services/department-api.ts`, ligne 21 : ce qui est resté : modifier un département.

**Le code expliqué :** (`src/app/core/school-structure/services/school-structure.ts`, à partir de la ligne 81)

```ts
yearPlacementsResource(
  yearId: () => number | undefined,
): HttpResourceRef<readonly Placement[] | undefined> {
  return httpResource(
    () => {
      const id = yearId();
      return id === undefined ? undefined : `${this.baseUrl}/academic-years/${id}/placements`;
    },
    { parse: toPlacements },
  );
}
```

- Le nom dit ce qu'on lit : les placements d'une année.
- `yearId` est une fonction : si l'année change, la lecture recommence.
- Aucune fonction d'écriture ici : seule la partie « structure » modifie la structure.

**Le piège à éviter :** déménager trop tôt. On partage quand un deuxième en a besoin, pas « au cas où ».

#### 2. La classe d'aide, sans service

**C'est quoi ?** Un service est comme le directeur : il y en a un seul pour toute l'école. Une classe d'aide est comme un cahier : chaque élève a le sien. On la crée avec `new`.

**Pourquoi on en a besoin ici ?** Choisir une personne arrive à trois endroits : nouvel étudiant, nouveau membre du personnel, nouveau parent. Chacun doit avoir sa propre recherche en cours. Avec un seul cahier pour tous, la recherche de l'un apparaîtrait chez l'autre.

**Où le trouver ?**
- `src/app/features/people/services/person-choice.ts`, ligne 22 : le cahier « choisir quelqu'un ».
- `src/app/features/people/services/arrival.ts`, ligne 19 : le cahier « une arrivée ».
- `src/app/features/people/pages/new-staff/new-staff.ts`, ligne 67 : l'endroit où on ouvre un cahier neuf.

**Le code expliqué :** (`src/app/features/people/services/arrival.ts`, à partir de la ligne 30)

```ts
readonly step = computed(() => {
  if (this.choice.reference() === null) {
    return PERSON_STEP;
  }
  return this.reviewing() ? REVIEW_STEP : DETAILS_STEP;
});
```

- `step` se calcule : personne ne peut le mettre à une mauvaise valeur.
- Sans personne choisie, on est à la première étape.
- Sinon, on est au résumé ou aux détails.

**Le piège à éviter :** créer ce cahier dans une fonction appelée plus tard. Il lit le serveur avec `httpResource`, donc il doit naître avec la page.

#### 3. Fournir un outil à une seule page (`providers`)

**C'est quoi ?** D'habitude, un outil est dans l'armoire commune. Ici, la page apporte sa propre trousse, qui disparaît avec elle.

**Pourquoi on en a besoin ici ?** Un *pipe* (un outil qui écrit une date ou un nom dans l'écran) sert parfois aussi dans le code, pour écrire « 12 janvier, de 08:00 à 10:00 ». La page le met dans sa trousse et peut alors le demander avec `inject`.

**Où le trouver ?**
- `src/app/features/people/pages/person-record/person-record.ts`, ligne 135 : la trousse de la fiche.
- `src/app/features/people/services/story-text.ts`, ligne 23 : un outil qui se sert des autres.

**Le code expliqué :** (`src/app/features/people/pages/person-record/person-record.ts`, à partir de la ligne 135)

```ts
providers: [FullNamePipe, LocalDatePipe, LocalTimePipe, StoryText],
```

- `FullNamePipe` écrit un nom, `LocalDatePipe` un jour, `LocalTimePipe` une heure.
- `StoryText` raconte un moment de la vie en se servant de `LocalDatePipe`.

**Le piège à éviter :** oublier `providers`. Angular dit alors `No provider for...` : « personne n'a apporté cet outil ».

### TypeScript, un cran plus loin

#### 4. L'union de formes

**C'est quoi ?** Un colis est **ou** une lettre **ou** une boîte. Sur chacun, une étiquette dit ce que c'est, et on sait alors ce qu'il y a dedans. En TypeScript, `kind` est cette étiquette.

**Pourquoi on en a besoin ici ?** Un départ a un motif, une inscription a une classe, un contrat a un type. Avec une seule forme pour tout, chaque case pourrait être vide et on se tromperait souvent.

**Où le trouver ?**
- `src/app/features/people/services/life-story.ts`, ligne 5 : les moments d'une vie.
- `src/app/features/people/services/story-text.ts`, ligne 38 : lire l'étiquette avant d'ouvrir.
- `src/app/features/people/models/person.ts`, ligne 44 : une personne connue **ou** une nouvelle, jamais les deux.

**Le code expliqué :** (`src/app/features/people/models/person.ts`, à partir de la ligne 44)

```ts
export type PersonReference = { readonly personId: number } | { readonly person: PersonValues };
```

- À gauche du `|` : une personne déjà connue, par son numéro.
- À droite : une nouvelle personne, avec toute son identité.
- Le serveur refuse les deux ensemble. Ici, TypeScript aide déjà à ne pas les mélanger.

**Le piège à éviter :** lire une case avant d'avoir regardé l'étiquette. TypeScript te le dira.

#### 5. Le tableau complet (`Record`)

**C'est quoi ?** Un porte-manteau avec un crochet par enfant, chacun avec un prénom. Si un crochet manque, cela se voit tout de suite. `Record<Gap, string>` veut dire : « un texte pour **chaque** valeur de `Gap` ».

**Pourquoi on en a besoin ici ?** L'API donne des mots comme `START_DATE`. Il faut un texte français et anglais pour chacun. Si on en oublie un, le code ne se construit pas : l'utilisateur ne verra jamais un trou.

**Où le trouver ?**
- `src/app/features/people/models/text-keys.ts`, ligne 43 : les textes de ce qui manque.
- `src/app/features/people/models/text-keys.ts`, ligne 53 : texte, couleur et dessin d'un état.

**Le code expliqué :** (`src/app/features/people/models/text-keys.ts`, à partir de la ligne 37)

```ts
export const PARENT_KIND_KEYS: Readonly<Record<ParentKind, string>> = {
  FATHER: 'people.parentKind.father',
  MOTHER: 'people.parentKind.mother',
  GUARDIAN: 'people.parentKind.guardian',
};
```

- À gauche, le mot de l'API.
- À droite, la clé du texte dans `fr.json` et `en.json`.
- `Readonly` : personne ne modifie ce tableau pendant que l'app tourne.

**Le piège à éviter :** fabriquer la clé en collant des morceaux, comme `'people.' + kind`. Un oubli ne se verrait qu'à l'écran.

#### 6. « Je ne sais pas » : `null`

**C'est quoi ?** Sur une fiche d'élève, la case « date de naissance » est vide. Vide ne veut pas dire « né aujourd'hui ». Vide veut dire : on ne sait pas encore. En code, c'est `null`.

**Pourquoi on en a besoin ici ?** Les anciennes données ont beaucoup de trous (règle MIG-02). Si l'app mettait une valeur inventée, plus personne ne saurait ce qui est vrai.

**Où le trouver ?**
- `src/app/features/people/mappers/contract-mapper.ts`, ligne 23 : les cases qui peuvent être vides.
- `src/app/features/people/services/contract-rules.ts`, ligne 18 : la liste de ce qui manque.

**Le code expliqué :** (`src/app/features/people/services/contract-rules.ts`, à partir de la ligne 18)

```ts
export function gapsOf(contract: Contract): readonly ContractGap[] {
  const gaps: ContractGap[] = contract.startDate === null ? ['START_DATE'] : [];
  if (contract.type === 'PERMANENT') {
    return gaps;
  }
```

- On commence une liste. Si la date de début manque, elle est déjà dedans.
- Un contrat permanent n'a ni fin ni tarif : c'est normal, on s'arrête là.
- Pour un vacataire, la suite regarde aussi la fin, la catégorie, la fonction et le tarif.

**Le piège à éviter :** confondre « pas de fin » et « fin inconnue ». Un permanent n'a pas de fin. Un vacataire sans fin est un dossier à compléter.

#### 7. Un jour n'est pas un moment

**C'est quoi ?** « Le 12 janvier » est le même jour pour tout le monde. « Le 12 janvier à 8 h à Douala » est un moment précis : ailleurs, l'horloge montre une autre heure.

**Pourquoi on en a besoin ici ?** Une date de naissance est un jour. Une séance est un moment. Si on traite un jour comme un moment, il peut reculer d'un jour chez quelqu'un qui vit dans un autre fuseau horaire.

**Où le trouver ?**
- `src/app/core/calendar/services/calendar-day.ts`, ligne 7 : le jour d'aujourd'hui.
- `src/app/core/calendar/services/calendar-day.ts`, ligne 13 : avancer de quelques jours.
- `src/app/shared/pipes/local-time-pipe.ts`, ligne 10 : écrire l'heure d'un moment.

**Le code expliqué :** (`src/app/core/calendar/services/calendar-day.ts`, à partir de la ligne 13)

```ts
export function addDays(day: string, count: number): string {
  const moment = new Date(`${day}T00:00:00Z`);
  moment.setUTCDate(moment.getUTCDate() + count);
  return moment.toISOString().slice(0, day.length);
}
```

- On ajoute `T00:00:00Z` : minuit, à l'heure universelle. Ainsi, le fuseau de l'appareil ne change rien.
- On avance de `count` jours. JavaScript passe tout seul au mois suivant.
- On ne garde que le début du texte : « 2027-02-01 ».

**Le piège à éviter :** écrire `new Date()` puis `toISOString()` pour connaître le jour. Un peu après minuit à Douala, cela donnerait la veille.

### Demander des listes au serveur

#### 8. La pagination

**C'est quoi ?** Un gros livre se lit page par page. On ne photocopie pas tout le livre pour lire une ligne. Le serveur donne 50 personnes à la fois, et dit combien il y en a en tout.

**Pourquoi on en a besoin ici ?** Il y a plus de 1 700 personnes. Tout envoyer serait long et cher sur un téléphone avec peu de réseau.

**Où le trouver ?**
- `src/app/core/http/services/list-params.ts`, ligne 13 : ce qu'on demande : la page, la taille, les filtres.
- `src/app/shared/ui/molecules/pagination/pagination.ts`, ligne 12 : les boutons « Précédent » et « Suivant ».
- `src/app/features/people/pages/directory/directory.ts`, ligne 191 : le nombre de pages.

**Le code expliqué :** (`src/app/core/http/services/list-params.ts`, à partir de la ligne 13)

```ts
export function listParams(request: ListRequest): Record<string, string | number | boolean> {
  const params: Record<string, string | number | boolean> = {
    page: request.page,
    size: request.size ?? LIST_SIZE,
  };
  const query = request.query?.trim();
  if (query) {
    params['query'] = query;
  }
```

- `page` commence à 0 pour le serveur. À l'écran, on écrit 1, comme dans un livre.
- `size` est le nombre de lignes par page.
- Une recherche vide n'est pas envoyée.

**Le piège à éviter :** filtrer dans le navigateur les 50 lignes déjà reçues. On manquerait toutes les autres pages : c'est au serveur de chercher.

#### 9. Lire toute une longue liste

**C'est quoi ?** Pour connaître toute la classe, on lit la première page du registre. En bas, il est écrit « 190 élèves » : on sait alors qu'il faut tourner une page de plus.

**Pourquoi on en a besoin ici ?** Pour choisir une nationalité, il faut les 190, mais le serveur en donne 100 au plus par page.

**Où le trouver ?**
- `src/app/core/http/services/long-list.ts`, ligne 20 : lire autant de pages qu'il faut.
- `src/app/features/people/services/person-api.ts`, ligne 51 : les nationalités.

**Le code expliqué :** (`src/app/core/http/services/long-list.ts`, à partir de la ligne 27)

```ts
const isNeeded = (page: number) =>
  page === 0 ? needed() : (valueOf(resources[0] ?? null)?.total ?? 0) > page * PAGE_SIZE;
```

- La page 0 est demandée si la liste est utile.
- Les suivantes le sont si le total annoncé dépasse ce qu'on a déjà.

**Le piège à éviter :** montrer la liste avant d'avoir tout reçu. L'utilisateur croirait que son pays n'existe pas. Ici, `items` reste `null` jusqu'à la fin.

#### 10. Attendre la fin de la frappe (*debounce*)

**C'est quoi ?** Quand quelqu'un te dicte un mot, tu attends qu'il ait fini avant de l'écrire. L'app attend 0,3 seconde sans nouvelle lettre avant de chercher.

**Pourquoi on en a besoin ici ?** « Nkoulou » a 7 lettres. Sans attendre, on ferait 7 recherches, et la réponse à « Nk » pourrait arriver après celle à « Nkoulou ».

**Où le trouver ?**
- `src/app/shared/ui/molecules/search-box/search-box.ts`, ligne 33 : l'attente.

**Le code expliqué :** (`src/app/shared/ui/molecules/search-box/search-box.ts`, à partir de la ligne 31)

```ts
this.typed
  .pipe(
    debounceTime(SEARCH_DELAY_MS),
    distinctUntilChanged(),
    takeUntilDestroyed(inject(DestroyRef)),
  )
  .subscribe((text) => this.find.emit(text.trim()));
```

- `typed` est un tuyau : chaque lettre tapée y tombe.
- `debounceTime` ne laisse passer que la dernière, après un silence.
- `distinctUntilChanged` arrête un texte déjà cherché.
- `takeUntilDestroyed` ferme le tuyau quand la zone disparaît.

**Le piège à éviter :** oublier de fermer le tuyau. Il continuerait de travailler pour un écran qui n'existe plus.

#### 11. Le nom cherché reste secret

**C'est quoi ?** Sur une enveloppe, on écrit l'adresse, pas ce que dit la lettre. L'adresse d'une page est vue par beaucoup de monde : l'historique du navigateur, une photo d'écran, un lien partagé.

**Pourquoi on en a besoin ici ?** La page et les filtres sont dans l'adresse, pour pouvoir revenir en arrière. Le nom cherché, lui, est une donnée personnelle : il reste dans la mémoire de la page. Le titre de l'onglet dit « Fiche », jamais le nom.

**Où le trouver ?**
- `src/app/features/people/services/directory-filters.ts`, ligne 45 : ce qu'on écrit dans l'adresse.
- `src/app/features/people/pages/directory/directory.ts`, ligne 133 : le nom, en mémoire.
- `src/app/features/people/people.routes.ts`, ligne 54 : le titre sans nom.

**Le code expliqué :** (`src/app/features/people/services/directory-filters.ts`, à partir de la ligne 45)

```ts
export function addressOf(filters: DirectoryFilters): Record<string, string | null> {
  return {
    view: filters.view,
    presence: filters.presence,
    promotion: filters.promotionId === null ? null : String(filters.promotionId),
    state: filters.contractState,
    type: filters.contractType,
    page: pageTo(filters.page),
  };
}
```

- Chaque filtre a son mot dans l'adresse.
- `null` veut dire : retire ce mot de l'adresse.
- Le nom cherché n'est pas dans la liste, exprès.

**Le piège à éviter :** croire que c'est un oubli et l'ajouter « pour que ce soit pratique ».

### Enregistrer sans se tromper

#### 12. Tout ou rien (la transaction)

**C'est quoi ?** Tu achètes un ticket : tu donnes l'argent **et** tu reçois le ticket. Si la machine tombe en panne au milieu, tu dois retrouver ton argent. Une transaction fait tout, ou ne fait rien.

**Pourquoi on en a besoin ici ?** Créer une personne, puis son contrat, en deux envois, pourrait laisser une personne sans contrat si le réseau coupe entre les deux. L'app attend donc la fin et envoie tout en une fois.

**Où le trouver ?**
- `src/app/features/people/services/contract-api.ts`, ligne 102 : la personne et le contrat ensemble.
- `src/app/features/people/services/arrival.ts`, ligne 63 : le seul envoi, à la dernière étape.

**Le code expliqué :** (`src/app/features/people/services/contract-api.ts`, à partir de la ligne 102)

```ts
createStaff(request: StaffRequest, confirmDuplicate: boolean): Observable<Person> {
  return this.http
    .post(`${this.baseUrl}/staff`, request, { params: { confirmDuplicate } })
    .pipe(map((response) => toPerson(readItem(response)['person'])));
}
```

- `request` contient la personne et le contrat.
- Un seul `post`. C'est le serveur qui garantit « tout ou rien ».
- Le serveur renvoie la personne créée : la page s'ouvre alors sur sa fiche.

**Le piège à éviter :** annoncer « créé » avant la réponse du serveur.

#### 13. Le doublon possible

**C'est quoi ?** À l'accueil, quelqu'un dit : « Je suis Amina Abena. » La secrétaire répond : « J'ai déjà un dossier à ce nom. C'est vous ? » Elle ne refuse pas, elle demande.

**Pourquoi on en a besoin ici ?** Une personne doit avoir une seule fiche (règle USR-01). Mais deux personnes peuvent avoir le même nom et la même date de naissance. Seul un humain peut trancher.

**Où le trouver ?**
- `src/app/features/people/services/duplicate-check.ts`, ligne 26 : lire les fiches qui ressemblent.
- `src/app/features/people/components/organisms/duplicate-notice/duplicate-notice.ts`, ligne 18 : poser la question.

**Le code expliqué :** (`src/app/features/people/services/duplicate-check.ts`, à partir de la ligne 12)

```ts
export function duplicateIdsOf(failure: ApiFailure): readonly number[] {
  if (failure.code !== DUPLICATE_CODE) {
    return [];
  }
  return failure.details
    .filter((detail) => detail.field === EXISTING_PERSON_FIELD)
    .map((detail) => Number(detail.message))
    .filter((id) => Number.isInteger(id) && id > 0);
}
```

- On regarde le `code` du refus, jamais la phrase : la phrase change avec la langue.
- Les détails donnent les numéros des fiches.
- On vérifie que ce sont de vrais numéros avant de s'en servir dans une adresse.

**Le piège à éviter :** envoyer `confirmDuplicate=true` dès le départ. La question ne serait plus jamais posée.

#### 14. Une liste de contrôle avant l'action

**C'est quoi ?** Avant le décollage, le pilote vérifie sa liste. S'il reste un point rouge, l'avion ne part pas, et le pilote sait lequel.

**Pourquoi on en a besoin ici ?** On ne peut pas terminer un contrat s'il reste des séances après le dernier jour (règle USR-09). Au lieu d'un refus à la fin, on montre tout de suite les séances qui gênent.

**Où le trouver ?**
- `src/app/features/people/services/contract-api.ts`, ligne 84 : demander les séances qui restent.
- `src/app/shared/ui/molecules/readiness-checklist/readiness-checklist.ts`, ligne 15 : les montrer.
- `src/app/features/people/components/organisms/termination-form/termination-form.ts`, ligne 72 : fermer le bouton, avec la raison.

**Le code expliqué :** (`src/app/features/people/components/organisms/termination-form/termination-form.ts`, à partir de la ligne 72)

```ts
protected readonly blocked = computed(
  () => this.blockedReason() ?? (this.items().length > 0 ? this.sessionsReason() : null),
);
```

- `blockedReason` : déjà bloqué, par exemple hors ligne.
- Sinon, s'il reste des séances, on donne la raison.
- `null` : rien ne bloque, le bouton marche.

**Le piège à éviter :** croire que cela suffit. Une séance peut être ajoutée pendant qu'on lit. Le serveur vérifie encore, et l'app relit la liste s'il refuse.

#### 15. Une question qui fait attendre la page

**C'est quoi ?** Un enfant va sortir. Tu demandes : « As-tu fini ton dessin ? » La porte attend sa réponse. En code, une promesse est cette attente.

**Pourquoi on en a besoin ici ?** Si on quitte la page au milieu d'une inscription, tout ce qui est écrit est perdu. Le routeur demande donc à la page, et la page demande à l'utilisateur.

**Où le trouver ?**
- `src/app/core/forms/services/leave-question.ts`, ligne 7 : poser et recevoir la réponse.
- `src/app/core/forms/guards/open-panel-guard.ts`, ligne 9 : la porte.
- `src/app/features/people/services/arrival.ts`, ligne 98 : fermer l'onglet : là, c'est le navigateur qui pose la question.

**Le code expliqué :** (`src/app/core/forms/services/leave-question.ts`, à partir de la ligne 13)

```ts
ask(): Promise<boolean> {
  // Une question déjà posée ne doit pas laisser l'ancienne navigation attendre pour toujours.
  this.reply?.(false);
  this.open.set(true);
  return new Promise((resolve) => (this.reply = resolve));
}
```

- Si une question attendait déjà, on lui répond « non ».
- `open.set(true)` montre la fenêtre.
- La promesse garde `resolve` : c'est lui qu'on appellera avec la réponse.

**Le piège à éviter :** oublier de répondre à une ancienne question. Le routeur attendrait pour toujours.

#### 16. `untracked` : regarder sans surveiller

**C'est quoi ?** Regarder l'heure une fois n'est pas mettre une alarme. `untracked` lit un signal sans s'y abonner.

**Pourquoi on en a besoin ici ?** Le formulaire d'inscription part du département choisi. Si l'on change de département, le matricule déjà tapé ne doit pas s'effacer.

**Où le trouver ?**
- `src/app/features/people/components/organisms/enrolment-form/enrolment-form.ts`, ligne 74 : la lecture sans abonnement.

**Le code expliqué :** (`src/app/features/people/components/organisms/enrolment-form/enrolment-form.ts`, à partir de la ligne 74)

```ts
departmentId: textOf(untracked(this.initialDepartmentId)),
```

- `textOf` transforme le numéro en texte, car une liste de choix ne donne que du texte.
- Avec `untracked`, un nouveau département ne recommence pas toute la saisie.

**Le piège à éviter :** en mettre partout. Presque toujours, on veut au contraire que l'écran suive.

### Les fichiers

#### 17. Envoyer un fichier (`FormData`)

**C'est quoi ?** Une lettre se glisse dans une enveloppe. Un objet se met dans un colis avec une étiquette. `FormData` est ce colis.

**Pourquoi on en a besoin ici ?** D'habitude, on envoie du texte au serveur (du JSON). Un fichier Excel n'est pas du texte : il lui faut un colis.

**Où le trouver ?**
- `src/app/features/people/services/student-api.ts`, ligne 51 : préparer et envoyer le colis.
- `src/app/features/people/services/import-sheet.ts`, ligne 45 : refuser tout de suite un mauvais fichier.

**Le code expliqué :** (`src/app/features/people/services/student-api.ts`, à partir de la ligne 52)

```ts
const body = new FormData();
body.append('file', file);
return this.http
  .post(`${this.baseUrl}/imports/students`, body, {
    params: { academicYearId },
    timeout: IMPORT_TIMEOUT_MS,
  })
  .pipe(map((response) => readNumber(readItem(response), 'created')));
```

- `append('file', file)` pose le fichier dans le colis, avec l'étiquette « file ».
- `params` ajoute l'année dans l'adresse.
- `timeout` : deux minutes, car vérifier 500 lignes prend du temps.

**Le piège à éviter :** écrire soi-même le type d'envoi (`Content-Type`). Le navigateur le fait, avec une marque secrète que nous ne connaissons pas.

#### 18. Ne jamais renvoyer tout seul

**C'est quoi ?** Tu postes une lettre et tu n'as pas de réponse. Est-elle perdue, ou la réponse est-elle en retard ? Si tu en envoies une deuxième, on recevra peut-être deux commandes.

**Pourquoi on en a besoin ici ?** Si le réseau coupe pendant l'import, le serveur a peut-être déjà créé les étudiants. L'app le dit et propose de regarder dans l'annuaire.

**Où le trouver ?**
- `src/app/features/people/pages/student-import/student-import.ts`, ligne 95 : savoir qu'on ne sait pas.

**Le code expliqué :** (`src/app/features/people/pages/student-import/student-import.ts`, à partir de la ligne 95)

```ts
protected readonly outcomeUnknown = computed(() => this.sending.failure()?.code === null);
```

- Un refus du serveur a toujours un `code`.
- Sans `code`, aucune réponse n'est arrivée : le résultat est inconnu.

**Le piège à éviter :** ajouter un nouvel essai automatique « pour aider ».

#### 19. Ranger des erreurs avec `Map` et `Set`

**C'est quoi ?** `Set` est un sac où chaque chose n'entre qu'une fois. `Map` est un meuble à tiroirs, chacun avec une étiquette.

**Pourquoi on en a besoin ici ?** Le serveur donne une longue liste d'erreurs. Pour corriger son fichier, l'utilisateur veut la même forme qu'Excel : ligne 3, colonne « Sexe ».

**Où le trouver ?**
- `src/app/features/people/services/import-sheet.ts`, ligne 18 : ranger les erreurs.
- `src/app/features/people/components/organisms/import-error-sheet/import-error-sheet.ts`, ligne 18 : les montrer comme une feuille.

**Le code expliqué :** (`src/app/features/people/services/import-sheet.ts`, à partir de la ligne 20)

```ts
const lines = [...new Set(located.map((one) => one.line ?? 0))].sort((a, b) => a - b);
const rows = lines.map((line) => {
  const causes = new Map<ImportColumn | null, readonly string[]>();
  for (const detail of located.filter((one) => one.line === line)) {
    const column = columnOf(detail);
    causes.set(column, [...(causes.get(column) ?? []), detail.message]);
  }
  return { line, causes };
});
```

- `new Set(...)` : la ligne 3 a deux erreurs, mais n'apparaît qu'une fois.
- `causes` est le meuble : un tiroir par colonne.
- S'il y a déjà une cause dans le tiroir, on ajoute la nouvelle à côté.

**Le piège à éviter :** ne montrer que la première erreur. Il faudrait alors envoyer le fichier dix fois.

### Des écrans plus riches

#### 20. La liste avec recherche

**C'est quoi ?** Dans un dictionnaire, on ne lit pas tout : on va aux premières lettres. Ici, on tape « cam » et « Camerounaise » apparaît.

**Pourquoi on en a besoin ici ?** Une liste de 190 pays est pénible sur un téléphone. Et il faut que le clavier et le lecteur d'écran marchent aussi : c'est difficile à faire soi-même, donc on s'appuie sur `@angular/aria`.

**Où le trouver ?**
- `src/app/shared/ui/organisms/search-select/search-select.ts`, ligne 28 : le composant.
- `src/app/shared/ui/organisms/search-select/search-options.ts`, ligne 17 : trouver ce qui correspond, sans tenir compte des accents.

**Le code expliqué :** (`src/app/shared/ui/organisms/search-select/search-select.ts`, à partir de la ligne 66)

```ts
private change(next: readonly number[]): void {
  this.value.set(next);
  this.host.nativeElement.dispatchEvent(new Event('input', { bubbles: true }));
}
```

- `value.set` garde le nouveau choix.
- `dispatchEvent` crie « on m'a modifié ! », comme un vrai champ.
- `bubbles: true` : le cri monte jusqu'au panneau, qui sait alors qu'il y a une saisie à protéger.

**Le piège à éviter :** oublier `implements FormValueControl`. C'est le contrat qui permet d'écrire `[formField]` dessus, comme sur un champ normal.

#### 21. Dessiner le temps

**C'est quoi ?** Une règle de 100 cm représente toute la vie des contrats. Chaque contrat est un bout de ruban posé au bon endroit.

**Pourquoi on en a besoin ici ?** Lire « du 1 octobre 2025 au 30 juin 2026 » demande un effort. Une barre se comprend d'un coup d'œil, et un trou entre deux contrats saute aux yeux.

**Où le trouver ?**
- `src/app/shared/ui/organisms/span-timeline/place-spans.ts`, ligne 40 : calculer les places.
- `src/app/shared/ui/organisms/span-timeline/span-timeline.html`, ligne 13 : les poser.

**Le code expliqué :** (`src/app/shared/ui/organisms/span-timeline/place-spans.ts`, à partir de la ligne 46)

```ts
const place = (time: number) => ((time - from) / (to - from)) * 100;
```

- `time - from` : le temps passé depuis le début de la règle.
- Divisé par toute la longueur : une part entre 0 et 1.
- Multiplié par 100 : des pour cent. Ainsi, le dessin marche sur toutes les largeurs.

**Le piège à éviter :** dessiner un bord net quand la date est inconnue. Ce serait un mensonge : ici, le bord s'efface.

#### 22. Le tableau qui devient des cartes

**C'est quoi ?** Un grand poster se lit au mur. Dans la poche, on préfère de petites cartes. L'annuaire est un tableau sur un ordinateur et des cartes sur un téléphone.

**Pourquoi on en a besoin ici ?** Un tableau de cinq colonnes ne tient pas sur 360 points de large.

**Où le trouver ?**
- `src/app/features/people/services/directory-rows.ts`, ligne 21 : une seule forme de ligne pour les trois listes.
- `src/app/features/people/pages/directory/directory.html`, ligne 172 : le tableau, seulement sur un grand écran.
- `src/app/shared/ui/organisms/data-table/data-table.html`, ligne 1 : s'il est encore trop large, il défile dans son cadre.

**Le code expliqué :** (`src/app/features/people/pages/directory/directory.html`, à partir de la ligne 172)

```html
class="mt-3 hidden lg:block"
[caption]="'people.directory.title' | transloco"
[columns]="columns()"
```

- `hidden` : caché d'abord, donc sur les téléphones.
- `lg:block` : visible à partir d'un grand écran.
- Ce qui est caché ainsi l'est aussi pour le lecteur d'écran : rien n'est lu deux fois.

**Le piège à éviter :** calculer les données deux fois. Les cartes et le tableau lisent les mêmes lignes.

#### 23. Garder sa place au clavier (le focus)

**C'est quoi ?** Quand tu tournes la page d'un livre, ton doigt va sur la première ligne. Le *focus* est ce doigt : l'endroit où agit le clavier.

**Pourquoi on en a besoin ici ?** À chaque étape, le bouton « Continuer » disparaît avec l'étape. Le doigt n'aurait plus d'endroit où se poser, et repartirait du haut de la page.

**Où le trouver ?**
- `src/app/shared/directives/focus-on-show.ts`, ligne 11 : poser le doigt sur le nouveau titre.
- `src/app/features/people/pages/new-student/new-student.html`, ligne 46 : l'utiliser.

**Le code expliqué :** (`src/app/shared/directives/focus-on-show.ts`, à partir de la ligne 12)

```ts
constructor() {
  const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  afterNextRender(() => element.focus());
}
```

- `ElementRef` donne le vrai titre dans la page.
- `afterNextRender` attend que le titre soit dessiné.
- `focus()` y pose le doigt. Un lecteur d'écran lit alors le titre.

**Le piège à éviter :** le faire dès l'ouverture de la page. Ici, la première étape ne prend pas le focus.

### Les droits

#### 24. La même page pour tous

**C'est quoi ?** Un livre de bibliothèque est le même pour tout le monde, mais seul le bibliothécaire a le crayon. Ta fiche et celle vue par l'administrateur sont la même page.

**Pourquoi on en a besoin ici ?** Chacun peut lire sa propre fiche. Deux pages presque pareilles seraient deux fois plus de travail et d'erreurs. La page regarde donc les droits pour chaque morceau.

**Où le trouver ?**
- `src/app/features/people/pages/person-record/person-record.ts`, ligne 155 : est-ce ma fiche ?
- `src/app/features/people/pages/person-record/person-record.ts`, ligne 540 : ne pas demander ce qu'on n'a pas le droit de lire.
- `src/app/shell/shell.ts`, ligne 136 : « Ma fiche » dans le menu du profil.

**Le code expliqué :** (`src/app/features/people/pages/person-record/person-record.ts`, à partir de la ligne 173)

```ts
private readonly studentRecord = this.studentApi.studentResource(() =>
  this.idIf(this.isStudent() && (this.viewsStudents() || this.isSelf())),
);
```

- On demande la partie « étudiant » si la personne est étudiante...
- ... et si on a le droit de voir les étudiants, ou si c'est sa propre fiche.
- Sinon, `idIf` donne `undefined` : aucune demande ne part.

**Le piège à éviter :** penser que cacher un morceau protège. Le serveur refuse aussi : c'est lui qui protège.

## 3. Le voyage d'une action

Suivons une vraie action : **inscrire Amina, une nouvelle étudiante**.

1. **La route.** L'utilisateur appuie sur « Nouvel étudiant ». La garde vérifie le droit de créer, puis la page se charge : `src/app/features/people/people.routes.ts`, ligne 22.
2. **La recherche.** Il tape « Abena ». La zone attend un silence, puis prévient : `src/app/shared/ui/molecules/search-box/search-box.ts`, ligne 33. `PersonChoice` garde le mot et le service demande la liste : `src/app/features/people/services/person-api.ts`, ligne 23.
3. **Personne ne correspond.** Le bouton « Créer une nouvelle personne » apparaît seulement après la recherche. Il appelle `startNew` : `src/app/features/people/services/person-choice.ts`, ligne 68.
4. **L'identité.** Le formulaire vérifie les champs et annonce les valeurs : `src/app/features/people/components/organisms/identity-form/identity-form.ts`, ligne 127. Rien ne part encore.
5. **L'inscription.** La page propose les années ouvertes ou prévues, et les promotions qui ont une classe : `src/app/core/enrolment/services/enrolment-choices.ts`, ligne 23. `review` garde le tout et montre le résumé : `src/app/features/people/services/arrival.ts`, ligne 46.
6. **L'envoi.** « Inscrire l'étudiant » appelle `send` : `src/app/features/people/pages/new-student/new-student.ts`, ligne 138. `Arrival` prend la personne et l'inscription, et n'envoie qu'une fois.
7. **Le serveur.** Le service écrit la demande : `src/app/features/people/services/student-api.ts`, ligne 41. Les intercepteurs du module 1 ajoutent le jeton et la langue.
8. **Un doublon ?** Si le serveur trouve quelqu'un qui ressemble, il refuse avec un code. L'app lit cette fiche et demande : `src/app/features/people/services/duplicate-check.ts`, ligne 41.
9. **La réponse.** Si tout va bien, `toStudent` vérifie la réponse : `src/app/features/people/mappers/student-mapper.ts`, ligne 22.
10. **L'écran.** Un message confirme, puis la page d'Amina s'ouvre : `src/app/features/people/pages/new-student/new-student.ts`, ligne 142.

## 4. La carte des fichiers

Un fichier `.spec.ts` contient des tests. Un fichier `.html` est l'écran du fichier `.ts` qui porte le même nom.

### À la racine et dans `public`

| Fichier | Rôle |
|---|---|
| `public/i18n/en.json` | Les textes en anglais, avec ceux des personnes. |
| `public/i18n/fr.json` | Les textes en français, avec ceux des personnes. |
| `public/icons.svg` | Les icônes. 17 dessins ajoutés. |
| `public/models/etudiants-modele.xlsx` | Le modèle Excel vide, en français, à télécharger. |
| `public/models/students-template.xlsx` | Le même, en anglais. |

### `src`

| Fichier | Rôle |
|---|---|

### `src/app` et `src/app/shell`

| Fichier | Rôle |
|---|---|
| `app.routes.ts` | Les adresses de l'app. « /people » ajoutée. |
| `shell/shell.html` | L'écran de `shell.ts`. |
| `shell/shell.ts` | Le cadre de l'app. Le menu « Personnes » et « Ma fiche » ajoutés. |

### `src/app/core`

| Fichier | Rôle |
|---|---|
| `auth/guards/access-guards.spec.ts` | Teste `access-guards.ts`. |
| `auth/guards/access-guards.ts` | Les gardes. Une page peut accepter un droit parmi plusieurs. |
| `auth/models/permission.ts` | La liste des droits que l'app connaît. |
| `calendar/services/calendar-day.spec.ts` | Teste `calendar-day.ts`. |
| `calendar/services/calendar-day.ts` | Le jour d'aujourd'hui, et avancer de quelques jours. |
| `forms/guards/open-panel-guard.ts` | Empêche de quitter une page avec une saisie. Peut maintenant attendre une réponse. |
| `forms/services/leave-question.spec.ts` | Teste `leave-question.ts`. |
| `forms/services/leave-question.ts` | La question « Abandonner les changements ? ». |
| `http/models/api-failure.ts` | La forme d'une erreur. La ligne d'un fichier ajoutée. |
| `http/services/long-list.spec.ts` | Teste `long-list.ts`. |
| `http/services/long-list.ts` | Lit toutes les pages d'une liste fixe. |
| `http/services/resource-reading.ts` | Lire une valeur sans danger, trouver la première erreur. |
| `http/services/response-reader.ts` | Vérifie les cases d'une réponse. Un mot parmi une liste ajouté. |
| `http/services/to-api-failure.spec.ts` | Teste `to-api-failure.ts`. |
| `http/services/to-api-failure.ts` | Transforme toute erreur en une forme unique. |
| `school-structure/mappers/school-structure-mappers.spec.ts` | Teste `school-structure-mappers.ts`. |
| `school-structure/mappers/school-structure-mappers.ts` | Vérifie les réponses sur les sites, départements, classes, promotions et placements. |
| `school-structure/models/department.ts` | La forme d'un département. |
| `school-structure/models/placement.ts` | La place d'une promotion dans une classe, une année. |
| `school-structure/models/promotion.ts` | La forme d'une promotion. |
| `school-structure/models/school-class.ts` | La forme d'une classe. |
| `school-structure/models/site.ts` | La forme d'un site. |
| `school-structure/services/school-structure.spec.ts` | Teste `school-structure.ts`. |
| `school-structure/services/school-structure.ts` | Lit la structure de l'école, pour toutes les parties. |
| `http/services/list-params.ts` | Écrit la page, la taille et les filtres d'une demande. Rangé ici depuis le module 3. |

### `src/app/features`

| Fichier | Rôle |
|---|---|
| `home/pages/home/home.html` | L'écran de `home.ts`. |
| `home/pages/home/home.ts` | La page d'accueil. Le raccourci « Personnes » ajouté. |
| `people/components/molecules/contract-card/contract-card.html` | L'écran de `contract-card.ts`. |
| `people/components/molecules/contract-card/contract-card.ts` | La carte d'un contrat et ses actions. |
| `people/components/molecules/gap-card/gap-card.html` | L'écran de `gap-card.ts`. |
| `people/components/molecules/gap-card/gap-card.ts` | Un nombre de dossiers où il manque quelque chose. |
| `people/components/molecules/person-card/person-card.html` | L'écran de `person-card.ts`. |
| `people/components/molecules/person-card/person-card.ts` | La carte d'une personne, qui ouvre sa fiche. |
| `people/components/molecules/terms-fields/terms-fields.html` | L'écran de `terms-fields.ts`. |
| `people/components/molecules/terms-fields/terms-fields.ts` | Les trois champs d'un vacataire : catégorie, fonction, tarif. |
| `people/components/organisms/contract-form/contract-form.html` | L'écran de `contract-form.ts`. |
| `people/components/organisms/contract-form/contract-form.ts` | Le formulaire d'un nouveau contrat ou d'un renouvellement. |
| `people/components/organisms/dates-form/dates-form.html` | L'écran de `dates-form.ts`. |
| `people/components/organisms/dates-form/dates-form.ts` | Compléter les dates qui manquent à un contrat. |
| `people/components/organisms/duplicate-notice/duplicate-notice.html` | L'écran de `duplicate-notice.ts`. |
| `people/components/organisms/duplicate-notice/duplicate-notice.ts` | Demande si c'est la même personne. |
| `people/components/organisms/end-parent-form/end-parent-form.html` | L'écran de `end-parent-form.ts`. |
| `people/components/organisms/end-parent-form/end-parent-form.ts` | Retirer un parent, et choisir le nouveau contact principal. |
| `people/components/organisms/enrolment-form/enrolment-form.html` | L'écran de `enrolment-form.ts`. |
| `people/components/organisms/enrolment-form/enrolment-form.ts` | L'inscription : matricule, année, promotion et site. |
| `people/components/organisms/expertise-form/expertise-form.html` | L'écran de `expertise-form.ts`. |
| `people/components/organisms/expertise-form/expertise-form.ts` | Les domaines d'expertise et leur précision. |
| `people/components/organisms/family-view/family-view.html` | L'écran de `family-view.ts`. |
| `people/components/organisms/family-view/family-view.ts` | Les parents ou les enfants d'une personne. |
| `people/components/organisms/identity-form/identity-form.html` | L'écran de `identity-form.ts`. |
| `people/components/organisms/identity-form/identity-form.ts` | Le formulaire de l'identité. |
| `people/components/organisms/import-error-sheet/import-error-sheet.html` | L'écran de `import-error-sheet.ts`. |
| `people/components/organisms/import-error-sheet/import-error-sheet.ts` | Les erreurs d'un fichier, comme dans Excel. |
| `people/components/organisms/matricule-form/matricule-form.html` | L'écran de `matricule-form.ts`. |
| `people/components/organisms/matricule-form/matricule-form.ts` | Ajouter un matricule dans la liste. |
| `people/components/organisms/parent-form/parent-form.html` | L'écran de `parent-form.ts`. |
| `people/components/organisms/parent-form/parent-form.ts` | Le lien d'un parent : père, mère ou tuteur, contact principal. |
| `people/components/organisms/person-picker/person-picker.html` | L'écran de `person-picker.ts`. |
| `people/components/organisms/person-picker/person-picker.ts` | Chercher et choisir une personne, ou en créer une. |
| `people/components/organisms/qualification-form/qualification-form.html` | L'écran de `qualification-form.ts`. |
| `people/components/organisms/qualification-form/qualification-form.ts` | Les diplômes. |
| `people/components/organisms/record-header/record-header.html` | L'écran de `record-header.ts`. |
| `people/components/organisms/record-header/record-header.ts` | Le grand en-tête d'une fiche. |
| `people/components/organisms/termination-form/termination-form.html` | L'écran de `termination-form.ts`. |
| `people/components/organisms/termination-form/termination-form.ts` | Terminer un contrat, avec les séances qui bloquent. |
| `people/components/organisms/terms-form/terms-form.html` | L'écran de `terms-form.ts`. |
| `people/components/organisms/terms-form/terms-form.ts` | Modifier les conditions d'un vacataire. |
| `people/mappers/contract-mapper.ts` | Vérifie les réponses sur les contrats et le personnel. |
| `people/mappers/family-mapper.ts` | Vérifie les liens de famille. |
| `people/mappers/people-mappers.spec.ts` | Teste les quatre fichiers de vérification. |
| `people/mappers/person-mapper.ts` | Vérifie une personne. |
| `people/mappers/student-mapper.ts` | Vérifie un étudiant. Ses années sont vérifiées dans `core/progressions` depuis le module 4. |
| `people/models/contract.ts` | Les formes d'un contrat. |
| `people/models/expertise.ts` | La forme d'un domaine d'expertise. |
| `people/models/family.ts` | La forme d'un lien de famille. |
| `people/models/import-column.ts` | Les 10 colonnes du fichier Excel. |
| `people/models/incomplete-record.ts` | Ce qui peut manquer dans un dossier. |
| `people/models/labelled.ts` | Un numéro avec son nom, pour les listes de choix. |
| `people/models/person.ts` | Les formes d'une personne. |
| `people/models/student.ts` | La forme d'un étudiant. Celle de ses années est dans `core/progressions` depuis le module 4. |
| `people/models/text-keys.ts` | Le texte, la couleur et le dessin de chaque mot de l'API. |
| `people/pages/directory/directory.html` | L'écran de `directory.ts`. |
| `people/pages/directory/directory.ts` | La page « Annuaire ». |
| `people/pages/new-staff/new-staff.html` | L'écran de `new-staff.ts`. |
| `people/pages/new-staff/new-staff.ts` | La page « Nouveau membre du personnel ». |
| `people/pages/new-student/new-student.html` | L'écran de `new-student.ts`. |
| `people/pages/new-student/new-student.ts` | La page « Nouvel étudiant ». |
| `people/pages/person-record/person-record.html` | L'écran de `person-record.ts`. |
| `people/pages/person-record/person-record.spec.ts` | Teste `person-record.ts`. |
| `people/pages/person-record/person-record.ts` | La page « Fiche ». |
| `people/pages/records-to-complete/records-to-complete.html` | L'écran de `records-to-complete.ts`. |
| `people/pages/records-to-complete/records-to-complete.spec.ts` | Teste `records-to-complete.ts`. |
| `people/pages/records-to-complete/records-to-complete.ts` | La page « Dossiers à compléter ». |
| `people/pages/student-import/student-import.html` | L'écran de `student-import.ts`. |
| `people/pages/student-import/student-import.spec.ts` | Teste `student-import.ts`. |
| `people/pages/student-import/student-import.ts` | La page « Import Excel ». |
| `people/people.routes.ts` | Les adresses du module et leurs droits. |
| `people/services/arrival.spec.ts` | Teste `arrival.ts`. |
| `people/services/arrival.ts` | Les trois étapes d'une arrivée. |
| `people/services/completion-api.ts` | Demande les dossiers incomplets. |
| `people/services/contract-api.ts` | Lit et modifie les contrats et le personnel. |
| `people/services/contract-rules.spec.ts` | Teste `contract-rules.ts`. |
| `people/services/contract-rules.ts` | Les règles d'un contrat : ce qui manque, fin proche, renouvellement. |
| `people/services/directory-filters.spec.ts` | Teste `directory-filters.ts`. |
| `people/services/directory-filters.ts` | Lit et écrit les filtres dans l'adresse. |
| `people/services/directory-rows.spec.ts` | Teste `directory-rows.ts`. |
| `people/services/directory-rows.ts` | Donne la même forme aux lignes des trois listes. |
| `people/services/duplicate-check.ts` | Lit les fiches qui ressemblent. |
| `core/enrolment/services/enrolment-choices.ts` et son test | Les années et les promotions où l'on peut inscrire. Déplacé par le module 4. |
| `people/services/family-api.ts` | Lit et modifie les liens de famille. |
| `people/services/family-rules.spec.ts` | Teste `family-rules.ts`. |
| `people/services/family-rules.ts` | Les règles de famille : un père, une mère, un contact principal. |
| `people/services/import-sheet.spec.ts` | Teste `import-sheet.ts`. |
| `people/services/import-sheet.ts` | Vérifie un fichier et range ses erreurs. |
| `people/services/life-story.spec.ts` | Teste `life-story.ts`. |
| `people/services/life-story.ts` | Met dans l'ordre les moments d'une vie à l'école. |
| `people/services/people-apis.spec.ts` | Teste les adresses et les contenus envoyés au serveur. |
| `people/services/person-api.ts` | Lit et modifie les personnes. |
| `people/services/person-choice.ts` | Choisir une personne connue, ou une nouvelle. |
| `people/services/skill-api.ts` | Lit et modifie les diplômes et les domaines. |
| `people/services/story-text.ts` | Écrit chaque moment d'une vie dans la langue affichée. |
| `people/services/student-api.ts` | Lit, crée et importe des étudiants. |
| `core/progressions/services/path-reading.ts` | Dit où est un étudiant, pour vérifier un droit limité. Déplacé par le module 4. |
| `people/services/terms-rules.spec.ts` | Teste `terms-rules.ts`. |
| `people/services/terms-rules.ts` | Les règles des champs d'un vacataire. |
| `structure/components/molecules/class-card/class-card.ts` | Carte d'une classe. Adresse d'un import changée. |
| `structure/components/organisms/class-form/class-form.ts` | Formulaire d'une classe. Adresse d'un import changée. |
| `structure/components/organisms/school-tree/school-tree.ts` | L'arbre de l'école. Adresse d'un import changée. |
| `structure/components/organisms/site-form/site-form.ts` | Formulaire d'un site. Adresse d'un import changée. |
| `structure/mappers/structure-mappers.spec.ts` | Teste `structure-mappers.ts`. |
| `structure/mappers/structure-mappers.ts` | Il ne garde que les bâtiments et les spécialités. |
| `structure/pages/department-detail/department-detail.ts` | Page d'un département. Lit par le service commun. |
| `structure/pages/overview/overview.ts` | Vue d'ensemble. Lit par le service commun. |
| `structure/pages/promotion-detail/promotion-detail.ts` | Page d'une promotion. Lit par le service commun. |
| `structure/pages/site-detail/site-detail.ts` | Page d'un site. Adresse d'un import changée. |
| `structure/pages/specialty-list/specialty-list.ts` | Page des spécialités. Lit par le service commun. |
| `structure/services/class-occupants.ts` | Qui occupe une classe. Adresse d'un import changée. |
| `structure/services/department-api.ts` | Modifie un département, ses classes et ses promotions. |
| `structure/services/placement-api.ts` | Place une promotion dans une classe. |
| `structure/services/placement-rules.spec.ts` | Teste `placement-rules.ts`. |
| `structure/services/placement-rules.ts` | Les règles d'un placement. Adresse d'un import changée. |
| `structure/services/site-api.ts` | Modifie un site et ses bâtiments. |
| `structure/services/structure-apis.spec.ts` | Teste les envois de la structure. Un test a déménagé. |

### `src/app/shared`

| Fichier | Rôle |
|---|---|
| `directives/focus-on-show.spec.ts` | Teste `focus-on-show.ts`. |
| `directives/focus-on-show.ts` | Pose le focus sur le titre d'une étape. |
| `pipes/field-error-pipe.ts` | Le texte d'une erreur de champ. Quatre erreurs ajoutées. |
| `pipes/local-time-pipe.spec.ts` | Teste `local-time-pipe.ts`. |
| `pipes/local-time-pipe.ts` | Écrit une heure dans la langue affichée. |
| `ui/atoms/button/button-link.ts` | Un lien qui ressemble à un bouton. |
| `ui/atoms/button/button.ts` | Le bouton. |
| `ui/atoms/button/button.variants.ts` | Les couleurs et la forme des boutons. |
| `ui/atoms/icon/icon-names.ts` | Les noms des icônes. |
| `ui/atoms/table-parts/table-cell.ts` | Une case d'un tableau. |
| `ui/atoms/table-parts/table-row.ts` | Une ligne d'un tableau. |
| `ui/atoms/text-input/text-input.ts` | Le champ de texte. Il accepte aussi date, email et téléphone. |
| `ui/molecules/file-drop/file-drop.html` | L'écran de `file-drop.ts`. |
| `ui/molecules/file-drop/file-drop.ts` | La zone où déposer un fichier. |
| `ui/molecules/pagination/pagination.html` | L'écran de `pagination.ts`. |
| `ui/molecules/pagination/pagination.ts` | « Précédent » et « Suivant ». |
| `ui/molecules/readiness-checklist/readiness-checklist.html` | L'écran de `readiness-checklist.ts`. |
| `ui/molecules/readiness-checklist/readiness-checklist.ts` | La liste de contrôle avant une action. |
| `ui/molecules/readiness-checklist/readiness-item.ts` | La forme d'un point à contrôler. |
| `ui/molecules/search-box/search-box.html` | L'écran de `search-box.ts`. |
| `ui/molecules/search-box/search-box.ts` | La grande zone de recherche. |
| `ui/molecules/segmented-bar/segment.ts` | La forme d'une part. |
| `ui/molecules/segmented-bar/segmented-bar.html` | L'écran de `segmented-bar.ts`. |
| `ui/molecules/segmented-bar/segmented-bar.ts` | La barre coupée en parts, qui sert aussi de filtre. |
| `ui/molecules/step-trail/step-trail.html` | L'écran de `step-trail.ts`. |
| `ui/molecules/step-trail/step-trail.ts` | Les étapes 1, 2, 3 en haut d'une arrivée. |
| `ui/organisms/confirm-dialog/confirm-dialog.html` | L'écran de `confirm-dialog.ts`. |
| `ui/organisms/confirm-dialog/confirm-dialog.ts` | La fenêtre de confirmation. On peut choisir son icône. |
| `ui/organisms/data-table/data-table.html` | L'écran de `data-table.ts`. |
| `ui/organisms/data-table/data-table.ts` | Le tableau. |
| `ui/organisms/profile-menu/profile-menu.html` | L'écran de `profile-menu.ts`. |
| `ui/organisms/profile-menu/profile-menu.ts` | Le menu du profil. « Ma fiche » ajoutée. |
| `ui/organisms/search-select/search-options.spec.ts` | Teste `search-options.ts`. |
| `ui/organisms/search-select/search-options.ts` | Trouve les choix qui correspondent aux lettres tapées. |
| `ui/organisms/search-select/search-select.html` | L'écran de `search-select.ts`. |
| `ui/organisms/search-select/search-select.ts` | La liste avec recherche, plusieurs choix. |
| `ui/organisms/span-timeline/place-spans.spec.ts` | Teste `place-spans.ts`. |
| `ui/organisms/span-timeline/place-spans.ts` | Calcule la place des périodes. |
| `ui/organisms/span-timeline/span-timeline.html` | L'écran de `span-timeline.ts`. |
| `ui/organisms/span-timeline/span-timeline.ts` | La ligne de temps des contrats. |
| `ui/organisms/story-timeline/story-event.ts` | La forme d'un moment. |
| `ui/organisms/story-timeline/story-timeline.html` | L'écran de `story-timeline.ts`. |
| `ui/organisms/story-timeline/story-timeline.ts` | La frise d'une vie. |
| `ui/templates/content-page/content-page.html` | L'écran de `content-page.ts`. |
| `ui/templates/content-page/content-page.ts` | Le modèle d'une page. Le titre peut être écrit par la page. |
| `pipes/full-name-pipe.ts` | Écrit un nom, ou « Nom à compléter ». Rangé ici depuis le module 3. |
| `pipes/full-name-of.ts` | Écrit un nom complet, même s'il manque un morceau. Rangé ici depuis le module 3. |

## 5. Vérifie que tu as compris

**Questions**

1. Pourquoi la lecture des promotions a-t-elle déménagé dans `core` ?
2. Pourquoi le nom cherché n'est-il pas dans l'adresse de la page ?
3. Quelle est la différence entre « pas de date de fin » et « date de fin inconnue » ?
4. Pourquoi la personne et son contrat partent-ils dans un seul envoi ?
5. Le réseau coupe pendant l'import. Pourquoi l'app ne renvoie-t-elle pas le fichier ?
6. À quoi sert l'attente de 0,3 seconde dans la recherche ?
7. L'écran montre « aucune séance », et pourtant le serveur refuse la fin du contrat. Est-ce possible ?
8. Pourquoi `PersonChoice` n'est-il pas un service ?

**Exercice 1 : changer une durée.** Ouvre `src/app/features/people/services/contract-rules.ts`, ligne 6. Mets 1 à la place de 30 et lance `npx ng test --watch=false`. Regarde quel test échoue et lis son nom. Remets 30.

**Exercice 2 : voir TypeScript t'aider.** Dans `src/app/features/people/models/text-keys.ts`, ligne 39, efface cette ligne. Lance `npx ng build` et lis le message : il dit quel mot manque. Remets la ligne.

**Réponses**

1. Deux parties de l'app en ont besoin, et une partie n'a pas le droit d'en importer une autre.
2. C'est une donnée personnelle, et une adresse reste dans l'historique ou se partage.
3. Un permanent n'a pas de fin, c'est normal. Un vacataire sans fin a un dossier à compléter.
4. Pour que tout soit créé, ou rien. Sinon, une coupure laisserait une personne sans contrat.
5. Le serveur a peut-être déjà créé les étudiants. Il faut d'abord regarder dans l'annuaire.
6. À ne pas faire une recherche à chaque lettre.
7. Oui. Quelqu'un a pu ajouter une séance entre-temps. C'est le serveur qui a le dernier mot.
8. Un service est unique pour toute l'app. Chaque page a besoin de sa propre recherche.

## 6. Petit dictionnaire

- **Combobox** : un champ où l'on tape, avec une liste de choix en dessous.
- **Debounce** : attendre un silence avant d'agir.
- **Doublon** : deux fiches pour la même personne.
- **Focus** : l'endroit de la page où agit le clavier.
- **FormData** : le colis qui transporte un fichier vers le serveur.
- **Map** : un meuble à tiroirs avec une étiquette sur chacun.
- **Matricule** : le numéro d'un étudiant à l'école.
- **null** : « on ne sait pas » ou « il n'y en a pas ».
- **Pagination** : couper une longue liste en pages.
- **Record** : un tableau qui doit avoir une ligne pour chaque mot prévu.
- **Set** : un sac où chaque chose n'entre qu'une fois.
- **Timeout** : le temps qu'on accepte d'attendre une réponse.
- **Transaction** : tout se fait, ou rien ne se fait.
- **Union** : une valeur qui a une forme ou une autre, avec une étiquette pour les reconnaître.
- **Vacataire** : quelqu'un payé à l'heure, avec un contrat qui a une fin.
