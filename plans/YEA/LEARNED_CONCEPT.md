# Ce que j'ai appris : les années et les résultats (YEA)

Ce fichier suit ceux du [module 1](../STR/LEARNED_CONCEPT.md), du [module 2](../USR/LEARNED_CONCEPT.md) et du [module 3](../ACC/LEARNED_CONCEPT.md). Les idées déjà vues (signal, service, mapper, garde, panneau, filtres dans l'adresse, réponse perdue...) ne sont pas répétées : ici, seulement ce qui est nouveau. Si une phrase n'est pas claire, demande-moi : je corrigerai ce fichier.

## 1. Ce que fait ce module

Une école tourne comme un manège : chaque année, tout le monde fait un tour, et certains montent d'une marche.

- **L'année** a un début et une fin. Elle est *prévue*, puis *ouverte*, puis *fermée*. Une seule est ouverte à la fois, et une année fermée ne se rouvre jamais.
- **Le résultat** dit ce que devient un étudiant : il monte, il refait la même classe, il a son diplôme, ou il est parti.
- **La rentrée** prépare le tour suivant : chaque étudiant doit avoir une place.
- **Le parcours** raconte le chemin d'un étudiant, marche par marche.

Les pages aident dans cet ordre : voir où en est l'école, décider les résultats, fermer l'année, préparer la suivante et l'ouvrir. La cinquième montre le parcours d'une personne.

## 2. Les concepts

### Des règles faciles à relire

#### 1. Les états et l'étape suivante

**C'est quoi ?** Un feu rouge passe du vert à l'orange, puis au rouge. Il ne saute pas d'étape et ne recule pas. Une année fait pareil : prévue, ouverte, fermée. Une suite d'états avec des passages permis s'appelle une *machine à états*.

**Pourquoi on en a besoin ici ?** L'utilisateur ne doit pas deviner quoi faire. Une seule fonction regarde les années et répond : « créer », « décider », « fermer » ou « préparer ».

**Où le trouver ?**
- `src/app/features/years/services/year-rules.ts`, ligne 21 : trouver l'étape.
- `src/app/features/years/services/year-rules.ts`, ligne 63 : ce qui empêche une rentrée.
- `src/app/features/years/services/year-rules.spec.ts`, ligne 32 : toutes les situations, testées.

**Le code expliqué :** (`src/app/features/years/services/year-rules.ts`, à partir de la ligne 25)

```ts
if (open) {
  if (undecided !== null && undecided > 0) {
    steps.push({ kind: 'decide', year: open });
  }
  if (!next) {
    steps.push({ kind: 'create', year: null });
  }
  // Avec des étudiants sans résultat, fermer serait refusé : ce n'est pas encore l'étape.
  if (!undecided) {
    steps.push({ kind: 'close', year: open });
  }
} else {
  steps.push(next ? { kind: 'start', year: next } : { kind: 'create', year: null });
}
return steps.find((step) => canDo(step.kind)) ?? null;
```

- Si une année est ouverte, on regarde d'abord s'il reste des étudiants à décider.
- `!next` veut dire : l'année suivante n'existe pas.
- `!undecided` est vrai pour 0, et aussi quand on ne sait pas (`null`). La page de fermeture vérifiera de toute façon.
- `steps.find(...)` garde la première étape que **cet** utilisateur a le droit de faire.

**Le piège à éviter :** écrire ces `if` dans le HTML. On ne pourrait pas les tester, et chaque page aurait sa propre version de la règle.

#### 2. Construire une liste avec « peut-être »

**C'est quoi ?** Tu fais ton sac : « une trousse, un livre, **et** un parapluie s'il pleut ». Certains objets ne sont là que dans un cas. En code, les trois points `...` vident un petit sac dans le grand. Un petit sac vide n'ajoute rien.

**Pourquoi on en a besoin ici ?** La liste de contrôle avant une fermeture change selon l'école : trois points un jour, huit un autre.

**Où le trouver ?**
- `src/app/features/years/services/closing-points.ts`, ligne 23 : la liste.
- `src/app/features/years/services/closing-points.spec.ts`, ligne 43 : le test des simples avertissements.

**Le code expliqué :** (`src/app/features/years/services/closing-points.ts`, à partir de la ligne 43)

```ts
...(unfinishedSessions > 0 ? [point('sessions', 'warning', unfinishedSessions)] : []),
...(today < year.endDate ? [point('early', 'warning', 0, year.endDate)] : []),
...(nextPlanned(years) ? [] : [point('noNextYear', 'warning')]),
```

- `condition ? [point] : []` donne un sac d'un objet, ou un sac vide.
- `...` vide ce sac dans la liste.
- `today < year.endDate` compare deux textes comme « 2026-12-31 » : dans cet ordre, le plus petit texte est aussi le jour le plus tôt (module 2).

**Le piège à éviter :** oublier les trois points. On obtiendrait une liste dans la liste.

#### 3. Regrouper avec une Map

**C'est quoi ?** Un casier avec une étiquette par classe. Tu ranges chaque feuille dans le casier de sa classe, puis tu lis les casiers dans l'ordre. Une `Map` est ce meuble : une étiquette donne un contenu.

**Pourquoi on en a besoin ici ?** Un étudiant qui redouble a **deux** années sur la même marche. Il faut regrouper les années par marche pour dessiner l'escalier.

**Où le trouver ?**
- `src/app/features/years/services/path-rules.ts`, ligne 32 : l'escalier d'un étudiant.
- `src/app/features/years/services/path-rules.spec.ts`, ligne 60 : le redoublement, testé.

**Le code expliqué :** (`src/app/features/years/services/path-rules.ts`, à partir de la ligne 37)

```ts
const names = new Map((classes ?? []).map((one) => [one.level, one.name]));
for (const line of oldestFirst) {
  names.set(line.level, line.className);
}
return [...names]
```

- La `Map` part des classes de l'école : le numéro de la marche donne son nom.
- `classes ?? []` : un étudiant n'a pas le droit de lire cette liste. On part alors d'un meuble vide.
- `names.set(...)` ajoute les marches où il est passé, même si leur classe a été supprimée depuis.

**Le piège à éviter :** utiliser une `Map` quand une simple liste suffit. Elle est utile seulement si on cherche souvent par étiquette.

### Écrire sans se tromper

#### 4. L'action qu'on ne peut pas défaire

**C'est quoi ?** Avant de casser une tirelire, on te demande : « Tu es sûr ? On ne pourra pas la recoller. » Et tu dois répondre avec tes mots, pas seulement hocher la tête.

**Pourquoi on en a besoin ici ?** Fermer une année est définitif. Un simple bouton se presse par erreur. L'app demande donc de cocher « J'ai compris que c'est définitif » avant d'allumer le bouton.

**Où le trouver ?**
- `src/app/shared/ui/organisms/confirm-dialog/confirm-dialog.ts`, ligne 32 : la phrase à cocher.
- `src/app/shared/ui/organisms/confirm-dialog/confirm-dialog.ts`, ligne 38 : la case.
- `src/app/features/years/pages/year-closing/year-closing.html`, ligne 159 : l'endroit où on s'en sert.

**Le code expliqué :** (`src/app/shared/ui/organisms/confirm-dialog/confirm-dialog.ts`, à partir de la ligne 38)

```ts
protected readonly acknowledged = linkedSignal({
  source: this.acknowledgement,
  computation: () => false,
});
```

- `source` : la phrase affichée.
- `computation: () => false` : si la phrase change, la case se décoche. Un accord donné pour une phrase ne vaut pas pour une autre.

**Le piège à éviter :** mettre cette case partout. On la cocherait sans lire. Elle sert seulement quand on ne peut pas revenir en arrière.

#### 5. Refaire sans risque : l'idempotence

**C'est quoi ?** Appuyer deux fois sur le bouton d'un ascenseur ne fait pas venir deux ascenseurs. Une action *idempotente* donne le même résultat, qu'on la fasse une fois ou dix.

**Pourquoi on en a besoin ici ?** « Préparer » ajoute seulement les places qui manquent. Si une classe est créée plus tard, on relance sans créer de doublon. « Fermer », lui, n'est jamais renvoyé tout seul.

**Où le trouver ?**
- `src/app/features/years/services/year-api.ts`, ligne 48 : préparer.
- `src/app/features/years/services/year-api.ts`, ligne 43 : fermer.
- `src/app/features/years/pages/year-closing/year-closing.ts`, ligne 129 : relire l'année si la réponse se perd.

**Le code expliqué :** (`src/app/features/years/services/year-api.ts`, à partir de la ligne 48)

```ts
prepare(yearId: number): Observable<PreparationResult> {
  return this.http.post(`${this.url}/${yearId}/prepare`, null).pipe(map(toPreparationResult));
}
```

- `post` avec `null` : l'adresse dit déjà tout, il n'y a rien à mettre dans l'enveloppe.
- `map(toPreparationResult)` vérifie la réponse : combien de classes et d'inscriptions ajoutées. La seconde fois, elle dit 0 et 0.

**Le piège à éviter :** croire que toute action peut se refaire. C'est le **serveur** qui le garantit. Sans cette promesse, on relit au lieu de renvoyer.

#### 6. L'un après l'autre : concatMap

**C'est quoi ?** À la cantine, on sert un enfant, puis le suivant. Si le plat tombe, on s'arrête : ceux déjà servis gardent leur assiette.

**Pourquoi on en a besoin ici ?** Le serveur accepte un seul résultat par envoi. Confirmer « 62 Admis, 5 Redoublent, 1 Parti » demande donc trois envois. Si le deuxième échoue, le premier est déjà fait : l'app doit le dire, puis relire.

**Où le trouver ?**
- `src/app/features/years/services/confirm-in-turn.ts`, ligne 8 : les envois.
- `src/app/features/years/services/result-rules.ts`, ligne 83 : faire les groupes.
- `src/app/features/years/pages/year-results/year-results.ts`, ligne 271 : ce qui reste, après une nouvelle lecture.
- `src/app/features/years/services/confirm-in-turn.spec.ts`, ligne 23 : l'arrêt, testé.

**Le code expliqué :** (`src/app/features/years/services/confirm-in-turn.ts`, à partir de la ligne 12)

```ts
return from(groups).pipe(concatMap(send), toArray());
```

- `from(groups)` donne les groupes un par un.
- `concatMap(send)` envoie un groupe et **attend** sa réponse avant de passer au suivant.
- `toArray()` attend la fin de tout, puis donne une seule réponse.

**Le piège à éviter :** prendre `mergeMap`, qui envoie tout en même temps. On ne saurait plus dans quel ordre les choses ont échoué.

#### 7. Retrouver quelqu'un par sa place

**C'est quoi ?** La maîtresse dit : « Le troisième de la file n'a pas son cahier. » Si tu connais la file, tu sais de qui elle parle, même sans son nom.

**Pourquoi on en a besoin ici ?** Quand le serveur refuse un groupe, il écrit `studentIds[2]` : la place dans la liste envoyée. Le nom qu'il donne peut être faux si la base ne le connaît pas. L'app retrouve donc elle-même la personne.

**Où le trouver ?**
- `src/app/features/years/services/result-rules.ts`, ligne 105 : lire la place.
- `src/app/features/years/pages/year-results/year-results.ts`, ligne 288 : écrire le nom et la raison.

**Le code expliqué :** (`src/app/features/years/services/result-rules.ts`, à partir de la ligne 110)

```ts
  const place = /^studentIds\[(\d+)\]$/.exec(detail.field ?? '')?.[1];
  const personId = place === undefined ? undefined : studentIds[Number(place)];
  return personId === undefined ? [] : [{ personId, code: detail.code ?? null }];
});
```

- Le dessin entre `/` et `/` s'appelle une *expression régulière* : un modèle de texte. `(\d+)` attrape les chiffres entre les crochets.
- `studentIds[Number(place)]` prend l'étudiant à cette place. Le premier est à la place 0.
- Si la place n'existe pas, on n'ajoute rien, au lieu de nommer la mauvaise personne.

**Le piège à éviter :** oublier que les listes commencent à 0. On accuserait le voisin.

#### 8. Garder la saisie quand on relit

**C'est quoi ?** Tu coches une liste de courses. On te rapporte la **même** liste, recopiée au propre. Tes coches doivent rester. Mais si on te donne une autre liste, il faut repartir de zéro.

**Pourquoi on en a besoin ici ?** Après un refus, la page relit tout. Au début, cette relecture effaçait les étudiants cochés ! Trois tests ont montré l'erreur, puis elle a été corrigée.

**Où le trouver ?**
- `src/app/features/years/pages/year-results/year-results.ts`, ligne 229 : ce qui est affiché, en un seul texte.
- `src/app/features/years/pages/year-results/year-results.ts`, ligne 234 : les étudiants cochés.
- `src/app/features/years/pages/year-results/year-results.spec.ts`, ligne 170 : le test.

**Le code expliqué :** (`src/app/features/years/pages/year-results/year-results.ts`, à partir de la ligne 229)

```ts
private readonly shownList = computed(() => {
  const { result, only } = this.filters();
  return [this.year()?.id, this.promotion()?.promotionId, result, only].join('/');
});
/** Les étudiants cochés. Montrer une autre liste vide le choix : on ne coche pas à l'aveugle. */
protected readonly chosen = linkedSignal<string, ReadonlySet<number>>({
  source: this.shownList,
  computation: () => new Set(),
});
```

- `shownList` donne un texte comme « 12/2/PROMOTED/all » : l'année, la promotion et les filtres.
- Relire les données donne le **même** texte. Un signal calculé qui garde la même valeur ne réveille personne.
- `chosen` se vide seulement si ce texte change.

**Le piège à éviter :** utiliser une liste ou un objet comme `source`. Deux objets neufs ne sont jamais « pareils » pour Angular, même avec le même contenu.

### Montrer

#### 9. Un diagramme calculé

**C'est quoi ?** Une rivière se sépare en ruisseaux. Plus il y a d'eau, plus le ruisseau est large. On compare d'un coup d'œil, sans lire les nombres.

**Pourquoi on en a besoin ici ?** La page doit montrer où va une promotion : combien montent, redoublent ou partent. Une bibliothèque de graphiques serait lourde pour cinq rubans. Un petit calcul suffit.

**Où le trouver ?**
- `src/app/shared/ui/organisms/flow-diagram/flow-layout.ts`, ligne 24 : le calcul.
- `src/app/shared/ui/organisms/flow-diagram/flow-diagram.html`, ligne 15 : le dessin.
- `src/app/shared/ui/organisms/flow-diagram/flow-layout.spec.ts`, ligne 11 : la proportion, testée.

**Le code expliqué :** (`src/app/shared/ui/organisms/flow-diagram/flow-layout.ts`, à partir de la ligne 32)

```ts
const thickness = (count / total) * LARGEST_BAND;
const targetY = (index + 0.5) * ROW_HEIGHT - thickness / 2;
const band = { index, path: ribbon(sourceY, targetY, thickness) };
sourceY += thickness;
return [band];
```

- `(count / total) * LARGEST_BAND` : la part de ce groupe, donc l'épaisseur du ruban.
- `targetY` : le milieu de sa ligne, moins la moitié de son épaisseur, pour qu'il soit centré.
- `sourceY += thickness` : le ruban suivant part juste en dessous.

**Le piège à éviter :** diviser par zéro. Si personne n'est là, `total` vaut 0 : la fonction ne calcule rien pour un groupe vide.

#### 10. Un bouton qui reste enfoncé

**C'est quoi ?** L'interrupteur d'une lampe : en le regardant, tu sais s'il est allumé. Une personne aveugle doit le savoir aussi.

**Pourquoi on en a besoin ici ?** Appuyer sur « Admis » filtre la liste. Appuyer encore enlève le filtre. Il faut dire quel bouton est actif autrement que par sa couleur.

**Où le trouver ?**
- `src/app/shared/ui/organisms/flow-diagram/flow-diagram.html`, ligne 30 : le diagramme.
- `src/app/shared/ui/organisms/stage-track/stage-track.html`, ligne 19 : la frise des années.

**Le code expliqué :** (`src/app/shared/ui/organisms/flow-diagram/flow-diagram.html`, à partir de la ligne 30)

```html
[attr.aria-pressed]="branch.value === selected()"
(click)="choose.emit(branch.value === selected() ? null : branch.value)"
```

- `aria-pressed` vaut vrai ou faux : un lecteur d'écran dit « Admis, enfoncé ».
- Le clic envoie `null` si la branche était déjà choisie, et sa valeur sinon.

**Le piège à éviter :** changer seulement la couleur. Ici, une coche apparaît aussi à côté du nom.

#### 11. Agir après le dessin : afterRenderEffect

**C'est quoi ?** Pour accrocher un tableau au milieu du mur, il faut d'abord que le mur soit construit. Sinon, tu ne peux pas mesurer.

**Pourquoi on en a besoin ici ?** La frise a douze années et ne tient pas en largeur. L'année choisie doit se placer au centre. Mais on ne connaît sa position qu'une fois la frise dessinée.

**Où le trouver ?**
- `src/app/shared/ui/organisms/stage-track/stage-track.ts`, ligne 26 : le déplacement.

**Le code expliqué :** (`src/app/shared/ui/organisms/stage-track/stage-track.ts`, à partir de la ligne 28)

```ts
const chosen = track.querySelector<HTMLElement>(`[data-stage="${this.selected()}"]`);
if (chosen) {
  // Seule la frise défile. `scrollIntoView` ferait aussi bouger la page.
  track.scrollLeft = chosen.offsetLeft - (track.clientWidth - chosen.offsetWidth) / 2;
}
```

- `querySelector` cherche l'année choisie dans la frise.
- `offsetLeft` est sa distance au bord. On enlève la moitié de la place libre pour la centrer.
- `scrollLeft` fait glisser la frise seule. La page ne bouge pas.

**Le piège à éviter :** s'en servir pour calculer une valeur. Pour cela, il y a `computed`. Cet outil sert seulement à toucher à ce qui est déjà affiché.

### Les adresses et ce qu'on montre

#### 12. Une page, deux adresses

**C'est quoi ?** Ta maison a une porte devant et une porte derrière. On arrive dans la même cuisine.

**Pourquoi on en a besoin ici ?** Le menu dit « Résultats de l'année » sans connaître le numéro de l'année ouverte. Une autre page donne un numéro précis. Les deux ouvrent la même page.

**Où le trouver ?**
- `src/app/features/years/years.routes.ts`, ligne 23 : sans numéro.
- `src/app/features/years/years.routes.ts`, ligne 30 : avec un numéro.
- `src/app/features/years/pages/year-results/year-results.ts`, ligne 121 : le numéro, qui peut manquer.

**Le code expliqué :** (`src/app/features/years/pages/year-results/year-results.ts`, à partir de la ligne 128)

```ts
protected readonly year = computed(() => {
  const asked = this.yearId();
  return valueOf(this.yearList)?.find((one) =>
    asked === undefined ? one.state === 'OPEN' : one.id === Number(asked),
  );
});
```

- `asked` est le numéro de l'adresse, ou `undefined`.
- Sans numéro, on prend l'année ouverte. Avec, on prend celle demandée.
- S'il n'y en a pas, la page le dit et propose de voir les années.

**Le piège à éviter :** copier la page pour la seconde adresse. Il faudrait corriger chaque erreur deux fois.

#### 13. Ne pas montrer n'est pas protéger

**C'est quoi ?** Tu mets un papier devant une photo. Personne ne la voit en passant, mais quelqu'un peut soulever le papier.

**Pourquoi on en a besoin ici ?** Le motif d'un départ peut être délicat. L'étudiant et ses parents voient donc seulement les dates. Mais le serveur envoie quand même le motif : quelqu'un qui sait lire les échanges du navigateur peut le trouver.

**Où le trouver ?**
- `src/app/core/progressions/services/path-reading.ts`, ligne 23 : enlever les motifs.
- `src/app/features/people/pages/person-record/person-record.ts`, ligne 211 : la même règle sur la fiche.
- `src/app/features/years/pages/student-progress/student-progress.ts`, ligne 109 : la règle sur le parcours.

**Le code expliqué :** (`src/app/core/progressions/services/path-reading.ts`, à partir de la ligne 23)

```ts
export function withoutReasons(path: readonly Progression[]): readonly Progression[] {
  return path.map((line) => ({
    ...line,
    departures: line.departures.map((one) => ({ ...one, reason: null, returnReason: null })),
  }));
}
```

- `map` fait une copie de chaque année. L'original ne change pas.
- `...line` recopie tout, puis `departures` remplace la liste des départs.
- `reason: null` : l'écran ne reçoit pas le motif, donc il ne peut pas le montrer par erreur.

**Le piège à éviter :** croire que c'est un secret bien gardé. Pour cela, le serveur ne doit pas l'envoyer.

## 3. Le voyage d'une action

Suivons une vraie action : **décider que 62 étudiants de X1 sont admis**.

1. **La route.** L'utilisateur ouvre « Résultats de l'année ». La garde vérifie le droit de voir : `src/app/features/years/years.routes.ts`, ligne 23.
2. **Les nombres.** La page demande combien d'étudiants ont chaque résultat : `src/app/features/years/services/result-api.ts`, ligne 23. Le mapper vérifie la réponse : `src/app/features/years/mappers/year-mappers.ts`, ligne 25.
3. **La promotion.** Sans choix dans l'adresse, la page prend la première où il reste quelqu'un à décider : `src/app/features/years/pages/year-results/year-results.ts`, ligne 142.
4. **Les étudiants.** Le service lit toute la promotion, 100 lignes à la fois : `src/app/features/years/services/result-api.ts`, ligne 36.
5. **Les choix permis.** X2 existe au-dessus de X1 : la liste propose donc « Admis » mais pas « Diplômé » : `src/app/features/years/services/result-rules.ts`, ligne 60.
6. **Les cases.** L'utilisateur appuie sur « Tout choisir » : `src/app/features/years/pages/year-results/year-results.ts`, ligne 329. La barre du bas apparaît.
7. **La question.** Il choisit « Admis », puis « Décider ». La fenêtre dit combien d'étudiants sont concernés : `src/app/features/years/pages/year-results/year-results.ts`, ligne 343.
8. **L'envoi.** Il confirme : `src/app/features/years/pages/year-results/year-results.ts`, ligne 354. Une seule demande part, avec les 62 numéros : `src/app/features/years/services/result-api.ts`, ligne 46. Les intercepteurs du module 1 ajoutent le jeton et la langue.
9. **Le serveur.** Il enregistre tout le groupe, ou personne.
10. **L'écran.** Si c'est oui, un message le confirme et la page relit les nombres et la liste : le ruban « Admis » grossit. Si c'est non, la fenêtre nomme chaque étudiant refusé, avec la raison : `src/app/features/years/pages/year-results/year-results.ts`, ligne 288.

## 4. La carte des fichiers

Un fichier `.spec.ts` contient des tests. Un fichier `.html` est l'écran du fichier `.ts` qui porte le même nom.

### À la racine et dans `public`

| Fichier | Rôle |
|---|---|
| `public/i18n/en.json` | Les textes en anglais, avec ceux des années. |
| `public/i18n/fr.json` | Les textes en français, avec ceux des années. |

### `src/app` et `src/app/shell`

| Fichier | Rôle |
|---|---|
| `app.routes.ts` | Les grandes adresses de l'app. « years » ajoutée. |
| `shell/shell.ts` | Le cadre de l'app. Le menu « Années » ajouté. |

### `src/app/core`

| Fichier | Rôle |
|---|---|
| `auth/models/permission.ts` | Les droits que l'app utilise. Ceux des années ajoutés. |
| `enrolment/services/enrolment-choices.spec.ts` | Teste `enrolment-choices.ts`. |
| `enrolment/services/enrolment-choices.ts` | Les années et les promotions où l'on peut inscrire. Vient du module 2. |
| `http/models/api-failure.ts` | La forme d'une erreur. La raison en un mot ajoutée. |
| `http/services/long-list.ts` | Lit toutes les pages d'une liste. Accepte maintenant des filtres. |
| `http/services/to-api-failure.spec.ts` | Teste `to-api-failure.ts`. |
| `http/services/to-api-failure.ts` | Transforme toute erreur en une forme unique. Lit aussi la raison. |
| `progressions/mappers/progression-mapper.spec.ts` | Teste `progression-mapper.ts`. |
| `progressions/mappers/progression-mapper.ts` | Vérifie une année d'un étudiant. Vient du module 2. |
| `progressions/models/progression.ts` | La forme d'une année d'un étudiant. Vient du module 2. |
| `progressions/models/year-result-looks.ts` | Le texte, la couleur et le dessin de chaque résultat. |
| `progressions/services/path-reading.spec.ts` | Teste `path-reading.ts`. |
| `progressions/services/path-reading.ts` | Met un parcours dans l'ordre, dit où est l'étudiant, cache les motifs. |
| `progressions/services/student-path.ts` | Demande au serveur le parcours d'un étudiant. |
| `school-structure/services/school-structure.ts` | Lit la structure de l'école. Toutes les classes ajoutées. |

### `src/app/features`

| Fichier | Rôle |
|---|---|
| `home/models/child.ts` | L'enfant d'un parent connecté. Parti dans `core/people/models/child.ts` au module 5. |
| `home/pages/home/home.html` | L'écran de `home.ts`. |
| `home/pages/home/home.ts` | L'accueil. Raccourcis « Années », « Mon parcours » et un par enfant. |
| `home/services/home-api.ts` | Les appels de l'accueil. La liste des enfants ajoutée. |
| `people/mappers/people-mappers.spec.ts` | Teste les vérifications du module 2. Celle du parcours est partie dans `core`. |
| `people/mappers/student-mapper.ts` | Vérifie un étudiant. Le parcours est parti dans `core`. |
| `people/models/student.ts` | La forme d'un étudiant. Le parcours est parti dans `core`. |
| `people/models/text-keys.ts` | Les textes des mots de l'API. Ceux des résultats sont partis dans `core`. |
| `people/pages/new-student/new-student.ts` | La page d'un nouvel étudiant. Lit les choix d'inscription dans `core`. |
| `people/pages/person-record/person-record.html` | L'écran de `person-record.ts`. |
| `people/pages/person-record/person-record.ts` | La fiche. Un lien vers le parcours, et les motifs cachés à la famille. |
| `people/pages/student-import/student-import.ts` | L'import d'une promotion. Lit les choix d'inscription dans `core`. |
| `people/services/directory-rows.ts` | Les lignes de l'annuaire. Lit les résultats dans `core`. |
| `people/services/life-story.spec.ts` | Teste `life-story.ts`. |
| `people/services/life-story.ts` | Met dans l'ordre les moments d'une vie. Lit le parcours dans `core`. |
| `people/services/story-text.ts` | Écrit ces moments en phrases. Lit les résultats dans `core`. |
| `people/services/student-api.ts` | Lit, crée et importe des étudiants. Ne lit plus le parcours. |
| `years/components/molecules/path-year-card/path-year-card.html` | L'écran de `path-year-card.ts`. |
| `years/components/molecules/path-year-card/path-year-card.ts` | La carte d'une année dans un parcours. |
| `years/components/molecules/promotion-progress-card/promotion-progress-card.html` | L'écran de `promotion-progress-card.ts`. |
| `years/components/molecules/promotion-progress-card/promotion-progress-card.ts` | Où en est une promotion : combien sont décidés. |
| `years/components/molecules/student-line/student-line.html` | L'écran de `student-line.ts`. |
| `years/components/molecules/student-line/student-line.ts` | Un étudiant à cocher, avec son PFI. |
| `years/components/organisms/absence-form/absence-form.html` | L'écran de `absence-form.ts`. |
| `years/components/organisms/absence-form/absence-form.ts` | Le formulaire d'un départ ou d'un retour. |
| `years/components/organisms/reenrolment-form/reenrolment-form.html` | L'écran de `reenrolment-form.ts`. |
| `years/components/organisms/reenrolment-form/reenrolment-form.ts` | Le formulaire pour réinscrire un étudiant parti. |
| `years/components/organisms/result-columns/result-columns.html` | L'écran de `result-columns.ts`. |
| `years/components/organisms/result-columns/result-columns.ts` | Les étudiants rangés par résultat. |
| `years/components/organisms/training-path-form/training-path-form.html` | L'écran de `training-path-form.ts`. |
| `years/components/organisms/training-path-form/training-path-form.ts` | Le choix d'un PFI, rangé par dominante. |
| `years/components/organisms/year-form/year-form.html` | L'écran de `year-form.ts`. |
| `years/components/organisms/year-form/year-form.ts` | Les deux dates d'une année. |
| `years/mappers/year-mappers.spec.ts` | Teste `year-mappers.ts`. |
| `years/mappers/year-mappers.ts` | Vérifie les nombres et les listes de contrôle. |
| `years/models/result-count.ts` | Combien d'étudiants ont un résultat. |
| `years/models/transition.ts` | Les formes de la fermeture et de la rentrée. |
| `years/models/year-texts.ts` | Les textes des états, des groupes et des refus. |
| `years/pages/student-progress/student-progress.html` | L'écran de `student-progress.ts`. |
| `years/pages/student-progress/student-progress.spec.ts` | Teste `student-progress.ts`. |
| `years/pages/student-progress/student-progress.ts` | La page « Parcours » d'un étudiant. |
| `years/pages/year-closing/year-closing.html` | L'écran de `year-closing.ts`. |
| `years/pages/year-closing/year-closing.spec.ts` | Teste `year-closing.ts`. |
| `years/pages/year-closing/year-closing.ts` | La page « Fermer l'année ». |
| `years/pages/year-list/year-list.html` | L'écran de `year-list.ts`. |
| `years/pages/year-list/year-list.spec.ts` | Teste `year-list.ts`. |
| `years/pages/year-list/year-list.ts` | La page « Années ». |
| `years/pages/year-results/year-results.html` | L'écran de `year-results.ts`. |
| `years/pages/year-results/year-results.spec.ts` | Teste `year-results.ts`. |
| `years/pages/year-results/year-results.ts` | La page « Résultats ». |
| `years/pages/year-start/year-start.html` | L'écran de `year-start.ts`. |
| `years/pages/year-start/year-start.ts` | La page « Préparer la rentrée ». |
| `years/services/closing-points.spec.ts` | Teste `closing-points.ts`. |
| `years/services/closing-points.ts` | Ce qui bloque une fermeture, et ce qu'il faut savoir. |
| `years/services/confirm-in-turn.spec.ts` | Teste `confirm-in-turn.ts`. |
| `years/services/confirm-in-turn.ts` | Envoie les confirmations l'une après l'autre. |
| `years/services/path-rules.spec.ts` | Teste `path-rules.ts`. |
| `years/services/path-rules.ts` | L'escalier d'un étudiant, et ce qu'on peut faire pour lui. |
| `years/services/result-api.ts` | Lit et décide les résultats. |
| `years/services/result-filters.spec.ts` | Teste `result-filters.ts`. |
| `years/services/result-filters.ts` | Lit et écrit les filtres dans l'adresse. |
| `years/services/result-rules.spec.ts` | Teste `result-rules.ts`. |
| `years/services/result-rules.ts` | Compte par promotion, dit quels résultats sont possibles, fait les groupes. |
| `years/services/student-change-api.ts` | Départ, retour, réinscription et PFI. |
| `years/services/year-api.ts` | Crée, ferme, prépare et ouvre une année. |
| `years/services/year-classes.spec.ts` | Teste `year-classes.ts`. |
| `years/services/year-classes.ts` | Chaque promotion à côté de sa classe. |
| `years/services/year-rules.spec.ts` | Teste `year-rules.ts`. |
| `years/services/year-rules.ts` | L'étape suivante, les obstacles et les dates proposées. |
| `years/years.routes.ts` | Les adresses du module. |

### `src/app/shared`

| Fichier | Rôle |
|---|---|
| `pipes/field-error-pipe.ts` | L'erreur sous un champ. Trois erreurs de dates ajoutées. |
| `ui/molecules/readiness-checklist/readiness-checklist.html` | L'écran de `readiness-checklist.ts`. |
| `ui/molecules/readiness-checklist/readiness-checklist.ts` | La liste de contrôle. Peut maintenant prévenir sans bloquer. |
| `ui/molecules/readiness-checklist/readiness-item.ts` | La forme d'un point à contrôler. L'avertissement et le lien ajoutés. |
| `ui/molecules/readiness-checklist/readiness-looks.ts` | Le dessin et la couleur de chaque niveau. |
| `ui/organisms/confirm-dialog/confirm-dialog.html` | L'écran de `confirm-dialog.ts`. |
| `ui/organisms/confirm-dialog/confirm-dialog.ts` | La fenêtre de confirmation. Une phrase à cocher ajoutée. |
| `ui/organisms/flow-diagram/flow-branch.ts` | La forme d'une branche du diagramme. |
| `ui/organisms/flow-diagram/flow-diagram.html` | L'écran de `flow-diagram.ts`. |
| `ui/organisms/flow-diagram/flow-diagram.ts` | Un groupe qui se sépare en branches. |
| `ui/organisms/flow-diagram/flow-layout.spec.ts` | Teste `flow-layout.ts`. |
| `ui/organisms/flow-diagram/flow-layout.ts` | Calcule les rubans du diagramme. |
| `ui/organisms/level-path/level-path.html` | L'écran de `level-path.ts`. |
| `ui/organisms/level-path/level-path.ts` | L'escalier. Les marches pas encore atteintes restent pâles. |
| `ui/organisms/level-path/path-step.ts` | La fiche d'une marche. La boucle et le trou ajoutés. |
| `ui/organisms/period-panel/period-panel.html` | L'écran de `period-panel.ts`. |
| `ui/organisms/period-panel/period-panel.ts` | Le grand panneau sombre de l'année ouverte. Vient de l'accueil. |
| `ui/organisms/stage-track/stage-track.html` | L'écran de `stage-track.ts`. |
| `ui/organisms/stage-track/stage-track.ts` | La frise des années. |
| `ui/organisms/stage-track/stage.ts` | La forme d'une étape de la frise. |

Trois fichiers du module 2 ont changé de place : `enrolment-choices.ts` et son test sont dans `core/enrolment`, et `student-target.ts` est devenu une fonction de `path-reading.ts`. Un fichier utile à deux parties de l'app va dans `core` (module 2).

## 5. Vérifie que tu as compris

**Questions**

1. Pourquoi l'app ne propose-t-elle pas « Fermer » quand il reste un étudiant sans résultat ?
2. Pourquoi peut-on relancer « Préparer », mais pas « Fermer » ?
3. Sur trois envois de confirmation, le deuxième échoue. Que devient le premier ? Et le troisième ?
4. Le serveur refuse `studentIds[0]`. De quel étudiant parle-t-il ?
5. Pourquoi les cases cochées restent-elles après une panne de réseau ?
6. Un ruban du diagramme est deux fois plus épais qu'un autre. Qu'est-ce que cela veut dire ?
7. Un étudiant voit « Départ le 10 février », sans le motif. Le motif est-il vraiment secret ?
8. Pourquoi « Parti » n'est-il pas dans la liste des résultats à choisir ?

**Exercice 1 : casser l'ordre des étapes.** Ouvre `src/app/features/years/services/year-rules.ts`, ligne 26. Remplace `> 0` par `> 20` et lance `npx ng test --watch=false`. Lis le nom du test qui échoue. Remets `> 0`.

**Exercice 2 : changer l'épaisseur des rubans.** Dans `src/app/shared/ui/organisms/flow-diagram/flow-layout.ts`, ligne 6, mets 40 à la place de 80. Ouvre « Résultats » et regarde le diagramme : les rubans sont plus fins, mais leurs proportions restent justes. Un test échoue aussi, car il connaît la place exacte. Remets 80.

**Réponses**

1. Le serveur refuserait. L'étape utile est « Décider les résultats ».
2. « Préparer » ajoute seulement ce qui manque : le refaire ne change rien de plus. « Fermer » est définitif : après une réponse perdue, l'app relit d'abord l'état de l'année.
3. Le premier reste confirmé. Le troisième n'est jamais parti. L'app relit la liste et montre ce qui reste.
4. Du premier de la liste envoyée : on compte à partir de 0.
5. Elles se vident seulement si on montre une autre liste. Relire la même ne change pas le texte `shownList`.
6. Deux fois plus d'étudiants ont ce résultat.
7. Non. L'app ne le montre pas, mais le serveur l'envoie quand même.
8. Un départ a besoin d'une date et d'un motif. On le note sur la page du parcours.

## 6. Petit dictionnaire

- **afterRenderEffect** : du code qui s'exécute une fois l'écran dessiné.
- **aria-pressed** : dit à un lecteur d'écran si un bouton est enfoncé.
- **concatMap** : faire une demande, attendre sa réponse, puis faire la suivante.
- **Dominante** : la spécialité d'un étudiant de X4 ou X5. Elle vient de son PFI.
- **Expression régulière** : un modèle pour reconnaître un morceau de texte.
- **Idempotent** : qu'on peut refaire sans rien changer de plus.
- **Machine à états** : une chose qui passe d'un état à un autre, dans un ordre permis.
- **Map** : un meuble à casiers, où chaque étiquette donne un contenu.
- **PFI** : le parcours individuel de formation, choisi par l'étudiant.
- **Redoubler** : refaire la même classe l'année suivante.
- **Rentrée** : le début d'une nouvelle année.
- **Ruban** : une branche du diagramme. Son épaisseur montre un nombre.
