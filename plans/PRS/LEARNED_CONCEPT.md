# Ce que j'ai appris : les présences (PRS)

Ce fichier suit ceux du [module 1](../STR/LEARNED_CONCEPT.md), du [module 2](../USR/LEARNED_CONCEPT.md), du [module 3](../ACC/LEARNED_CONCEPT.md), du [module 4](../YEA/LEARNED_CONCEPT.md) et du [module 5](../PRG/LEARNED_CONCEPT.md). Les idées déjà vues (signal, service, mapper, liste longue, heure de l'école, filtres dans l'adresse...) ne sont pas répétées : ici, seulement ce qui est nouveau. Si une phrase n'est pas claire, demande-moi : je corrigerai ce fichier.

## 1. Ce que fait ce module

Imagine une sortie avec une maîtresse.

- **Signer** : la maîtresse lève un drapeau pendant dix minutes. Chaque enfant qui le voit crie « Je suis là ! ».
- **Le mur de la classe** : sur son cahier, les noms se cochent un par un. Elle peut aussi cocher un nom elle-même.
- **Vérifier** : après la sortie, le cahier propose « présent », « en retard » ou « absent ». Elle a un jour pour corriger.
- **Justifier** : un mot du médecin met l'absence à part. Elle n'est pas retenue contre l'enfant.
- **Consulter** : chaque enfant voit ses heures, l'école voit les classes, et la maîtresse voit les heures qu'elle a faites.

La présence ne change **aucune note**. Elle compte des heures, rien d'autre.

## 2. Les concepts

### Signer au bon moment

#### 1. Redemander de temps en temps (`readAgainEvery`)

**C'est quoi ?** Tu attends un gâteau. Personne ne t'appellera, alors tu vas regarder le four toutes les cinq minutes. Si tu sors de la cuisine, tu arrêtes, et tu regardes dès ton retour. En informatique, cela s'appelle le *polling* : redemander à intervalle régulier.

**Pourquoi on en a besoin ici ?** Le serveur ne prévient pas l'app quand un étudiant signe. Sans cela, le mur de l'enseignant resterait figé.

**Où le trouver ?**
- `src/app/core/http/services/repeated-reading.ts`, ligne 9 : la fonction.
- `src/app/features/home/pages/home/home.ts`, ligne 36 : toutes les 15 secondes pour l'étudiant.

**Le code expliqué :** (`src/app/core/http/services/repeated-reading.ts`, à partir de la ligne 21)

```ts
const timer = setInterval(readIfVisible, every);
document.addEventListener('visibilitychange', readIfVisible);
onCleanup(() => {
  clearInterval(timer);
  document.removeEventListener('visibilitychange', readIfVisible);
});
```

- `setInterval(...)` relit toutes les `every` millisecondes.
- `visibilitychange` est l'événement « l'écran vient d'être caché ou montré ».
- `onCleanup(...)` range tout quand la page se ferme ou quand le rythme change.
- `readIfVisible` ne fait rien si l'écran est caché : la batterie et le forfait sont épargnés.

**Le piège à éviter :** redemander toutes les secondes. Trente téléphones qui demandent sans arrêt fatiguent le serveur pour rien.

#### 2. Le temps qui reste

**C'est quoi ?** Un sablier. On ne compte pas les grains tombés : on regarde l'heure de fin et l'heure qu'il est, et on fait la soustraction.

**Pourquoi on en a besoin ici ?** « Encore 4:32 » dit à l'étudiant s'il doit se presser.

**Où le trouver ?** `src/app/core/presence/services/countdown.ts`, ligne 19.

**Le code expliqué :** (`src/app/core/presence/services/countdown.ts`, à partir de la ligne 29)

```ts
function secondsUntil(moment: string, now: Date): number {
  return Math.max(0, Math.ceil((Date.parse(moment) - now.getTime()) / 1000));
}
```

- `Date.parse(moment)` transforme l'heure de fin en millisecondes.
- On enlève l'heure actuelle, et on divise par 1000 pour avoir des secondes.
- `Math.max(0, ...)` empêche d'afficher un temps négatif.

**Le piège à éviter :** croire ce sablier. L'horloge du téléphone peut être fausse : c'est le serveur qui ferme la signature, avec la sienne.

#### 3. Demander où l'on est, et gérer le « non »

**C'est quoi ?** Avant d'entrer chez quelqu'un, on frappe. Il peut dire oui, dire non, ou ne pas répondre. Le navigateur fait pareil avec la position : il demande d'abord à l'utilisateur.

**Pourquoi on en a besoin ici ?** Pendant une sortie sans enseignant, l'étudiant signe seul. Le serveur vérifie alors qu'il est près du lieu.

**Où le trouver ?**
- `src/app/core/device/services/current-position.ts`, ligne 25 : lire la position une seule fois.
- `src/app/features/presence/services/signing.ts`, ligne 67 : quoi dire selon le problème.

**Le code expliqué :** (`src/app/core/device/services/current-position.ts`, à partir de la ligne 34)

```ts
(error) =>
  reject(
    new PositionError(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable'),
  ),
```

- `error.code` est le numéro de la raison donnée par le navigateur.
- `PERMISSION_DENIED` veut dire « l'utilisateur a refusé ». On explique alors comment changer d'avis.
- Dans les autres cas, le GPS n'a pas trouvé. On conseille alors de sortir ou de réessayer : l'aide est différente.

La position part au serveur et n'est gardée nulle part dans l'app.

**Le piège à éviter :** demander la position dès l'ouverture de la page. Les gens refusent ce qu'ils ne comprennent pas. On la demande au moment de l'appui.

#### 4. Un seul appui à la fois, et la réponse perdue

**C'est quoi ?** Tu postes une lettre. Si tu n'as pas de réponse, tu ne sais pas si elle est arrivée. La bonne idée est de demander « l'avez-vous reçue ? », pas de dire « elle est perdue ».

**Pourquoi on en a besoin ici ?** Le réseau coupe souvent. Une signature peut être enregistrée sans que le téléphone l'apprenne.

**Où le trouver ?** `src/app/features/presence/services/signing.ts`, ligne 43.

**Le code expliqué :** (`src/app/features/presence/services/signing.ts`, à partir de la ligne 82)

```ts
function serverProblem({ code, message, fallbackKey }: ApiFailure): SigningProblem {
  return {
    message,
    messageKey: fallbackKey,
    adviceKey: code === null ? 'presence.advice.lost' : (ADVICE_KEYS[code] ?? null),
  };
}
```

- `code` est vide quand aucune vraie réponse n'est arrivée.
- Dans ce cas, le conseil est « appuyez encore pour vérifier ». Signer deux fois ne crée pas deux signatures : le serveur rend la première.
- `?? null` veut dire « sinon, aucun conseil ».

**Le piège à éviter :** afficher « Présence signée » avant la réponse du serveur.

### Tenir la feuille

#### 5. Faire la queue (`MarkingQueue`)

**C'est quoi ?** À la boulangerie, chacun attend son tour. Si deux personnes parlaient en même temps, la vendeuse mélangerait les commandes.

**Pourquoi on en a besoin ici ?** L'enseignant coche trois noms très vite. Chaque réponse du serveur contient **toute** la feuille. Si la plus vieille arrivait en dernier, elle effacerait les autres coches à l'écran.

**Où le trouver ?**
- `src/app/features/presence/services/marking-queue.ts`, ligne 11.

**Le code expliqué :** (`src/app/features/presence/services/marking-queue.ts`, à partir de la ligne 30)

```ts
this.last = this.last.then(async () => {
  try {
    done(await firstValueFrom(send()));
  } catch (error) {
    this.refusal.set(toApiFailure(error));
  } finally {
    this.waiting.update((all) => new Set([...all].filter((one) => one !== studentId)));
  }
});
```

- `this.last` est le dernier de la file, sous forme de *promesse* (un résultat qui viendra plus tard).
- `.then(...)` veut dire « quand il a fini, à moi ».
- `try` essaie, `catch` retient le refus, et `finally` s'exécute dans tous les cas : le nom n'est plus « en attente ».

**Le piège à éviter :** oublier le `catch`. Un seul refus bloquerait toute la file.

#### 6. Les exceptions d'abord

**C'est quoi ?** Pour vérifier trente cahiers, tu regardes d'abord ceux qui ont un problème.

**Pourquoi on en a besoin ici ?** Sur trente étudiants, souvent vingt-sept sont présents. L'enseignant ne doit vérifier que les trois autres (`PRS-06`).

**Où le trouver ?**
- `src/app/features/presence/services/status-review.ts`, ligne 9 : l'ordre.
- `src/app/features/presence/services/status-review.ts`, ligne 33 : les changements préparés.

**Le code expliqué :** (`src/app/features/presence/services/status-review.ts`, à partir de la ligne 26)

```ts
return REVIEW_ORDER.map((status) => ({
  status,
  students: students.filter((one) => (shownStatusOf(one) ?? 'ABSENT') === status),
})).filter((group) => group.students.length > 0);
```

- `REVIEW_ORDER` est la liste « absent, en retard, justifié, présent ».
- `.map(...)` fabrique un groupe par statut, et `.filter(...)` y met les bons étudiants.
- Le dernier `.filter(...)` enlève les groupes vides.

**Le piège à éviter :** ranger selon le statut **en train** d'être choisi. Le nom sauterait ailleurs sous le doigt.

#### 7. Les moments d'une feuille

**C'est quoi ?** Un feu de circulation : selon la couleur, on a le droit d'avancer ou pas.

**Pourquoi on en a besoin ici ?** Ouvrir une signature a un sens pendant la séance. Changer un statut est libre pendant un jour. Ensuite, il faut un motif (`GEN-04`).

**Où le trouver ?** `src/app/features/presence/services/sheet-stage.ts`, ligne 39, et `src/app/features/presence/services/sheet-stage.ts`, ligne 79.

**Le code expliqué :** (`src/app/features/presence/services/sheet-stage.ts`, à partir de la ligne 35)

```ts
export function finalMomentOf(session: Session): Date {
  return new Date(Date.parse(session.end) + DAY_MS);
}
```

- `session.end` est la fin de la séance.
- On ajoute un jour, écrit en millisecondes dans `DAY_MS`.

**Le piège à éviter :** croire que cacher un bouton protège. C'est un confort : le serveur vérifie toujours.

### Montrer des présences

#### 8. La couleur qui compte (la *heatmap*)

**C'est quoi ?** Une carte météo : plus il fait chaud, plus c'est rouge. On voit d'un coup d'œil, sans lire chaque nombre.

**Pourquoi on en a besoin ici ?** Une année a plus de cent séances. Une liste ne montre pas qu'on a décroché en novembre. Un calendrier coloré, oui.

**Où le trouver ?**
- `src/app/shared/ui/atoms/heat-legend/heat-level.ts`, ligne 15 : d'un nombre à une couleur.
- `src/app/features/presence/services/presence-days.ts`, ligne 18 : les jours d'un étudiant.
- `src/app/shared/ui/organisms/heat-calendar/heat-calendar.ts`, ligne 17 et `src/app/shared/ui/organisms/heat-matrix/heat-matrix.ts`, ligne 14 : les deux dessins.

**Le code expliqué :** (`src/app/shared/ui/atoms/heat-legend/heat-level.ts`, à partir de la ligne 15)

```ts
export function heatLevelOf(value: number, max: number): HeatLevel {
  if (value <= 0 || max <= 0) {
    return 0;
  }
  return HEAT_LEVELS[Math.min(Math.ceil((value / max) * 5), 5)] ?? 5;
}
```

- Rien du tout donne 0 : une couleur à part, presque blanche.
- `(value / max) * 5` place la valeur entre 0 et 5.
- `Math.ceil` arrondit vers le haut : même une petite valeur a une couleur.
- `Math.min(..., 5)` empêche de dépasser la plus foncée.

**Le piège à éviter :** ne mettre **que** la couleur. Certaines personnes distinguent mal les rouges. Un jour avec une absence a donc aussi une croix, et chaque case a son texte pour un lecteur d'écran.

#### 9. Rien n'est pas zéro, et « justifié » est à part

**C'est quoi ?** Ton carnet est vide parce que l'école n'a pas commencé. Cela ne veut pas dire que tu as eu zéro partout. L'idée vient du [module 5](../PRG/LEARNED_CONCEPT.md) ; ici elle a trois formes.

**Pourquoi on en a besoin ici ?**
- Aucun statut enregistré : le taux est « inconnu », jamais « 0 % ».
- Une semaine sans rien : la case est vide, et la page explique que ce n'est pas « absent ».
- Seulement des absences justifiées : la lettre **J**. L'étudiant n'a pas de taux, mais ce n'est pas vide non plus.

**Où le trouver ?**
- `src/app/features/presence/services/class-report.ts`, ligne 39.
- `src/app/features/presence/services/class-report.spec.ts`, ligne 15 : un taux inconnu va à la fin, testé.

**Le code expliqué :** (`src/app/features/presence/services/class-report.ts`, à partir de la ligne 16)

```ts
const rank = (one: T) => one.totals?.rate ?? Number.POSITIVE_INFINITY;
return [...lines].sort((a, b) => (rank(a) === rank(b) ? 0 : rank(a) - rank(b)));
```

- `rank` donne la place d'une ligne : son taux.
- Sans taux, `Number.POSITIVE_INFINITY` (« plus grand que tout ») l'envoie à la fin.
- `sort` range du plus petit au plus grand : la classe qui a le plus besoin d'aide est en haut.

**Le piège à éviter :** écrire `taux ?? 0`. Une classe qui n'a pas commencé serait montrée comme la pire de l'école.

#### 10. Qui fait le calcul ?

**C'est quoi ?** Si deux élèves comptent les points du même match, ils peuvent trouver deux résultats. Il vaut mieux un seul arbitre.

**Pourquoi on en a besoin ici ?** Un retard compte comme une présence, mais avec moins d'heures. Une absence justifiée sort du calcul. Ces règles sont dans le serveur. L'app affiche son résultat et ne refait pas le taux.

**Où le trouver ?** `src/app/core/presence/services/student-report.ts`, ligne 28.

**Le code expliqué :** (`src/app/core/presence/services/student-report.ts`, à partir de la ligne 39)

```ts
asked && { url: this.urlOf(asked), params: { ...paramsOf(asked), page: 0, size: 1 } }
```

- On demande une page d'**une seule** ligne (`size: 1`) : les totaux comptent quand même toutes les séances.
- L'accueil montre ainsi « 42 h comptées » sans télécharger cent séances.

Une seule addition reste dans l'app : réunir les activités d'une même personne, car le serveur donne une ligne par activité. C'est `src/app/features/presence/services/hours-by-person.ts`, ligne 4.

**Le piège à éviter :** pour un ordinateur, 0,1 + 0,2 donne 0,30000000000000004. On arrondit donc à deux décimales après une addition.

#### 11. Lire la bonne forme de réponse

**C'est quoi ?** Tu attends une boîte avec une étiquette « 12 biscuits ». Un jour, on te donne les biscuits directement, sans boîte. Si tu cherches l'étiquette, tu ne trouves rien.

**Pourquoi on en a besoin ici ?** Presque toutes les listes du serveur sont des *pages* : des lignes et un total. Mais « combien de présents par séance » arrive en simple tableau. Et la présence d'un étudiant range sa page **dans** une réponse plus grande, à côté des totaux.

**Où le trouver ?**
- `src/app/features/teaching/mappers/presence-count-mapper.ts`, ligne 5 : le simple tableau.
- `src/app/core/http/services/long-list.ts`, ligne 10 : dire où est la page dans la réponse.

**Le code expliqué :** (`src/app/core/presence/mappers/presence-record-mapper.ts`, à partir de la ligne 50)

```ts
export function sessionsPageOf(value: unknown): unknown {
  return readItem(value)['sessions'];
}
```

- `readItem(value)` vérifie que la réponse est bien un objet.
- `['sessions']` prend la page rangée à l'intérieur.

**Le piège à éviter :** deviner. La forme de chaque réponse est écrite dans `openapi.json`.

#### 12. Un plus qui peut manquer

**C'est quoi ?** Un gâteau sans cerise reste un gâteau. On ne jette pas tout parce que la cerise manque.

**Pourquoi on en a besoin ici ?** L'emploi du temps montre maintenant « Présent » ou « Absent » sur chaque séance finie. Si cette lecture échoue, l'emploi du temps doit quand même s'ouvrir.

**Où le trouver ?** `src/app/core/presence/services/block-statuses.ts`, ligne 6.

**Le code expliqué :** (`src/app/core/presence/services/block-statuses.ts`, à partir de la ligne 14)

```ts
if (block.phase !== 'past' || !status) {
  return block;
}
```

- On ne change que les séances passées qui ont un statut connu.
- Les autres blocs sont rendus tels quels : « Finie », « Prévue »...

**Le piège à éviter :** écrire « Absent » quand on ne sait pas. Sans information, on ne dit rien de plus.

### Une page propre sur un petit écran

#### 13. Un texte caché qui élargit la page

**C'est quoi ?** Un enfant caché derrière un rideau trop court : on voit ses pieds. Un texte réservé aux lecteurs d'écran (`sr-only`) est invisible, mais il occupe une place. S'il sort de son cadre, toute la page s'élargit.

**Pourquoi on en a besoin ici ?** Le tableau des semaines défile dans son cadre. Ses textes cachés en sortaient, et la page faisait trois fois la largeur du téléphone. Cette erreur a vraiment eu lieu pendant ce module.

**Où le trouver ?** `src/app/shared/ui/organisms/heat-matrix/heat-matrix.html`, ligne 2.

**Le code expliqué :** (`src/app/shared/ui/organisms/heat-matrix/heat-matrix.html`, à partir de la ligne 2)

```html
class="relative overflow-x-auto rounded-card bg-surface shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
role="region"
tabindex="0"
[attr.aria-label]="caption()"
```

- `overflow-x-auto` fait défiler ce qui dépasse, dans le cadre seulement.
- `relative` dit aux textes cachés : « votre cadre, c'est moi ».
- `tabindex="0"` permet de venir ici au clavier, puis de défiler avec les flèches.
- `aria-label` donne un nom à cette zone.

**Le piège à éviter :** ne vérifier que sur un grand écran. Chaque page se regarde aussi à 360 px.

## 3. Le voyage d'une action

Suivons un étudiant qui appuie sur « Je suis présent ».

1. L'enseignant a ouvert la signature. L'accueil de l'étudiant redemande toutes les 15 secondes, et la voit (`home.ts`, `readAgainEvery`).
2. Il ouvre la page « Signer » et appuie (`sign.html`, puis `sign.ts`).
3. `Signing` bloque un deuxième appui, et lit la position si la séance le demande (`signing.ts`, `current-position.ts`).
4. `SigningApi` envoie la signature (`signing-api.ts`). L'intercepteur ajoute le jeton de connexion.
5. Le serveur vérifie tout avec **son** horloge : la signature est ouverte, l'étudiant est attendu, et il est assez près.
6. Il répond avec l'heure. `presence-mappers.ts` vérifie cette réponse.
7. L'écran montre une coche et « Signé à 08:06 ». En cas de refus, il montre le message du serveur et un conseil.
8. Chez l'enseignant, la relecture suivante colore ce nom sur le mur (`session-presence.ts`, `people-wall.ts`).
9. Après la séance, l'enseignant vérifie les statuts. Le jour se colore alors dans « Ma présence » (`student-presence.ts`).

## 4. La carte des fichiers

Trois fichiers ont changé de place. Le formulaire de motif et le titre dans les deux langues étaient dans `features/teaching`. Deux modules s'en servent maintenant, donc ils sont dans `shared`.

### À la racine et dans `public`

| Fichier | Rôle |
|---|---|
| `PROJECT_SPECIFICATION.md` | Ce que l'app doit faire. Mis à jour depuis le backend, pas par ce module. |
| `public/i18n/en.json` | Les textes en anglais, avec ceux du module. |
| `public/i18n/fr.json` | Les textes en français, avec ceux du module. |

### `src`

| Fichier | Rôle |
|---|---|
| `src/styles/tokens.css` | Les couleurs, polices et animations de toute l'app. Ce que la signature utilise y est ajouté. |

### `src/app` et `src/app/shell`

| Fichier | Rôle |
|---|---|
| `app.routes.ts` | Les grandes adresses de l'app. Signer, présence et heures ajoutées. |
| `shell/shell.ts` | Le cadre de l'app. Le menu « Présence » ajouté. |

### `src/app/core`

| Fichier | Rôle |
|---|---|
| `auth/mappers/current-user-mapper.ts` | Vérifie « qui suis-je ? ». Un nom inconnu devient vide. |
| `auth/models/permission.ts` | La liste des droits. Ceux de la présence ajoutés. |
| `calendar/services/calendar-month.spec.ts` | Teste `calendar-month.ts`. |
| `calendar/services/calendar-month.ts` | Les jours, les semaines et les mois d'un calendrier. |
| `calendar/services/seconds-clock.ts` | L'heure, seconde par seconde, pour le sablier. |
| `device/services/current-position.ts` | Demande la position au navigateur, et dit pourquoi elle manque. |
| `http/services/long-list.ts` | Lit une longue liste page par page. Accepte maintenant une page rangée dans une réponse plus grande. |
| `http/services/repeated-reading.spec.ts` | Teste `repeated-reading.ts`. |
| `http/services/repeated-reading.ts` | Relit de temps en temps, tant que l'écran est visible. |
| `http/services/response-reader.ts` | Vérifie chaque champ d'une réponse du serveur. |
| `people/mappers/name-reader.ts` | Lit un prénom et un nom. |
| `people/services/known-text.spec.ts` | Teste `known-text.ts`. |
| `people/services/known-text.ts` | Traite « nonrenseigne » et « null » comme des vides. |
| `presence/mappers/presence-record-mapper.spec.ts` | Teste `presence-record-mapper.ts`. |
| `presence/mappers/presence-record-mapper.ts` | Vérifie les totaux et les séances d'un étudiant. |
| `presence/mappers/signature-mapper.ts` | Vérifie les signatures à faire maintenant. |
| `presence/models/presence-record.ts` | La forme d'une séance finie et des totaux. |
| `presence/models/presence-status.ts` | Les quatre statuts, avec leur mot, leur icône et leur couleur. |
| `presence/models/signature-to-sign.ts` | La forme d'une signature à faire. |
| `presence/services/block-statuses.spec.ts` | Teste `block-statuses.ts`. |
| `presence/services/block-statuses.ts` | Écrit le statut sur les séances passées de l'emploi du temps. |
| `presence/services/countdown.spec.ts` | Teste `countdown.ts`. |
| `presence/services/countdown.ts` | Calcule le temps qui reste pour signer. |
| `presence/services/student-report.ts` | Demande la présence d'un étudiant au serveur. |
| `sessions/mappers/session-mapper.ts` | Vérifie une séance, avec ses signatures. |
| `sessions/models/session.ts` | La forme d'une séance. Ses signatures ajoutées. |

### `src/app/features`

| Fichier | Rôle |
|---|---|
| `home/mappers/own-month-mapper.spec.ts` | Teste `own-month-mapper.ts`. |
| `home/mappers/own-month-mapper.ts` | Additionne mes heures du mois. |
| `home/mappers/session-to-check-mapper.ts` | Vérifie les séances dont les statuts peuvent encore changer. |
| `home/models/own-month.ts` | La forme de mes heures du mois. |
| `home/models/session-to-check.ts` | La forme d'une séance encore modifiable. |
| `home/pages/home/home.html` | L'écran de `home.ts`. |
| `home/pages/home/home.ts` | L'accueil : signer, tenir la feuille, mes heures, la présence des enfants. |
| `home/services/home-api.ts` | Les appels dont l'accueil a besoin. |
| `people/mappers/person-mapper.ts` | Vérifie une personne. Un nom inconnu devient vide. |
| `people/pages/person-record/person-record.html` | L'écran de `person-record.ts`. |
| `people/pages/person-record/person-record.ts` | La fiche d'une personne. Les liens vers sa présence et ses heures ajoutés. |
| `presence/components/molecules/hours-card/hours-card.html` | L'écran de `hours-card.ts`. |
| `presence/components/molecules/hours-card/hours-card.ts` | Un nom, et ses heures faites face aux heures prévues. |
| `presence/components/molecules/period-choice/period-choice.html` | L'écran de `period-choice.ts`. |
| `presence/components/molecules/period-choice/period-choice.ts` | Choisir l'année, un mois ou deux dates. |
| `presence/components/molecules/signature-cards/signature-cards.html` | L'écran de `signature-cards.ts`. |
| `presence/components/molecules/signature-cards/signature-cards.ts` | Les signatures d'une séance, l'une à côté de l'autre. |
| `presence/components/molecules/status-row/status-row.html` | L'écran de `status-row.ts`. |
| `presence/components/molecules/status-row/status-row.ts` | Un étudiant, et le choix de son statut. |
| `presence/components/organisms/record-card/record-card.html` | L'écran de `record-card.ts`. |
| `presence/components/organisms/record-card/record-card.ts` | Une séance finie d'un étudiant, avec ses signatures. |
| `presence/components/organisms/status-review/status-review.html` | L'écran de `status-review.ts`. |
| `presence/components/organisms/status-review/status-review.ts` | La liste à vérifier après la séance, les exceptions d'abord. |
| `presence/hours.routes.ts` | Les adresses des heures : tout le personnel, ou les miennes. |
| `presence/mappers/presence-mappers.spec.ts` | Teste `presence-mappers.ts`. |
| `presence/mappers/presence-mappers.ts` | Vérifie la feuille de présence et les signatures d'un étudiant. |
| `presence/mappers/report-mappers.spec.ts` | Teste `report-mappers.ts`. |
| `presence/mappers/report-mappers.ts` | Vérifie les rapports de présence et d'heures. |
| `presence/models/own-presence.ts` | La forme d'une signature vue par l'étudiant. |
| `presence/models/presence-sheet.ts` | La forme de la feuille de l'enseignant. |
| `presence/models/presence-summary.ts` | La forme des rapports par classe, étudiant et module. |
| `presence/models/staff-hours.ts` | La forme des heures du personnel. |
| `presence/models/status-change.ts` | La forme d'un changement de statut. |
| `presence/pages/class-presence/class-presence.html` | L'écran de `class-presence.ts`. |
| `presence/pages/class-presence/class-presence.ts` | La présence d'une classe, semaine par semaine et par module. |
| `presence/pages/own-hours/own-hours.html` | L'écran de `own-hours.ts`. |
| `presence/pages/own-hours/own-hours.ts` | Mes heures prévues et faites. |
| `presence/pages/presence-overview/presence-overview.html` | L'écran de `presence-overview.ts`. |
| `presence/pages/presence-overview/presence-overview.ts` | Toutes les classes, le taux le plus bas d'abord. |
| `presence/pages/session-presence/session-presence.html` | L'écran de `session-presence.ts`. |
| `presence/pages/session-presence/session-presence.spec.ts` | Teste `session-presence.ts`. |
| `presence/pages/session-presence/session-presence.ts` | La feuille d'une séance : ouvrir, pointer, vérifier, justifier, corriger. |
| `presence/pages/sign/sign.html` | L'écran de `sign.ts`. |
| `presence/pages/sign/sign.ts` | La page où l'étudiant signe. |
| `presence/pages/staff-hours/staff-hours.html` | L'écran de `staff-hours.ts`. |
| `presence/pages/staff-hours/staff-hours.ts` | Les heures de tout le personnel. |
| `presence/pages/student-presence/student-presence.html` | L'écran de `student-presence.ts`. |
| `presence/pages/student-presence/student-presence.spec.ts` | Teste `student-presence.ts`. |
| `presence/pages/student-presence/student-presence.ts` | La présence d'un étudiant, jour par jour. |
| `presence/presence.routes.ts` | Les adresses de la présence, et le droit que chacune demande. |
| `presence/services/class-report.spec.ts` | Teste `class-report.ts`. |
| `presence/services/class-report.ts` | Réunit les semaines et les totaux d'une classe, et les range. |
| `presence/services/hours-by-person.spec.ts` | Teste `hours-by-person.ts`. |
| `presence/services/hours-by-person.ts` | Réunit les activités d'une même personne. |
| `presence/services/marking-queue.spec.ts` | Teste `marking-queue.ts`. |
| `presence/services/marking-queue.ts` | Envoie les pointages l'un après l'autre. |
| `presence/services/period-address.spec.ts` | Teste `period-address.ts`. |
| `presence/services/period-address.ts` | Lit l'année et la période dans l'adresse. |
| `presence/services/presence-days.spec.ts` | Teste `presence-days.ts`. |
| `presence/services/presence-days.ts` | Range les séances par jour et par mois, et choisit la couleur. |
| `presence/services/rate-text.ts` | Écrit un taux et des heures dans la langue affichée. |
| `presence/services/report-api.ts` | Demande les rapports au serveur. |
| `presence/services/report-period.ts` | Garde l'année et la période dans l'adresse de la page. |
| `presence/services/sheet-api.ts` | Tous les appels de la feuille de présence. |
| `presence/services/sheet-stage.spec.ts` | Teste `sheet-stage.ts`. |
| `presence/services/sheet-stage.ts` | Dit où en est la séance, et ce que l'utilisateur peut faire. |
| `presence/services/signature-state.spec.ts` | Teste `signature-state.ts`. |
| `presence/services/signature-state.ts` | Dit si une signature est faite, manquée ou à venir. |
| `presence/services/signing-api.ts` | Les appels pour signer et relire ses signatures. |
| `presence/services/signing.spec.ts` | Teste `signing.ts`. |
| `presence/services/signing.ts` | Un appui sur « Je suis présent », du début à la réponse. |
| `presence/services/status-review.spec.ts` | Teste `status-review.ts`. |
| `presence/services/status-review.ts` | Range les étudiants à vérifier, et retient les changements préparés. |
| `teaching/components/molecules/activity-card/activity-card.html` | L'écran de `activity-card.ts`. |
| `teaching/components/molecules/activity-card/activity-card.ts` | Une activité dans la liste. Utilise le titre partagé. |
| `teaching/components/molecules/unit-card/unit-card.html` | L'écran de `unit-card.ts`. |
| `teaching/components/molecules/unit-card/unit-card.ts` | Une UE du programme. Utilise le titre partagé. |
| `teaching/components/molecules/unit-picker/unit-picker.html` | L'écran de `unit-picker.ts`. |
| `teaching/components/molecules/unit-picker/unit-picker.ts` | Choisir une UE. Utilise le titre partagé. |
| `teaching/components/organisms/activity-form/activity-form.html` | L'écran de `activity-form.ts`. |
| `teaching/components/organisms/activity-form/activity-form.ts` | Le formulaire d'une activité. Utilise le titre partagé. |
| `teaching/components/organisms/group-form/group-form.html` | L'écran de `group-form.ts`. |
| `teaching/components/organisms/group-form/group-form.ts` | Le formulaire d'un groupe. Utilise le titre partagé. |
| `teaching/components/organisms/programme-form/programme-form.ts` | Le formulaire du programme. Utilise le titre partagé. |
| `teaching/components/organisms/session-card/session-card.html` | L'écran de `session-card.ts`. |
| `teaching/components/organisms/session-card/session-card.ts` | Une séance dans une liste. L'anneau des présents ajouté. |
| `teaching/components/organisms/session-facts/session-facts.html` | L'écran de `session-facts.ts`. |
| `teaching/components/organisms/session-facts/session-facts.ts` | Le détail d'une séance. Utilise le titre partagé. |
| `teaching/mappers/presence-count-mapper.spec.ts` | Teste `presence-count-mapper.ts`. |
| `teaching/mappers/presence-count-mapper.ts` | Vérifie le nombre de présents par séance. |
| `teaching/models/presence-count.ts` | La forme du nombre de présents. |
| `teaching/pages/activity-detail/activity-detail.html` | L'écran de `activity-detail.ts`. |
| `teaching/pages/activity-detail/activity-detail.ts` | Une activité et ses séances. Lit aussi le nombre de présents. |
| `teaching/pages/catalogue/catalogue.html` | L'écran de `catalogue.ts`. |
| `teaching/pages/catalogue/catalogue.ts` | Le catalogue des UE. Utilise le titre partagé. |
| `teaching/pages/new-activity/new-activity.ts` | Créer une activité. Utilise le titre partagé. |
| `teaching/pages/session-detail/session-detail.html` | L'écran de `session-detail.ts`. |
| `teaching/pages/session-detail/session-detail.ts` | Une séance. Le bouton de présence ajouté. |
| `teaching/pages/timetable/timetable.ts` | L'emploi du temps. Le statut de chaque séance finie ajouté. |
| `teaching/services/presence-link.spec.ts` | Teste `presence-link.ts`. |
| `teaching/services/presence-link.ts` | Dit où mène le bouton de présence d'une séance. |
| `teaching/services/programme-map.ts` | Prépare le dessin du programme. |
| `teaching/services/programme-reading.spec.ts` | Teste `programme-reading.ts`. |
| `teaching/services/programme-reading.ts` | Lit le programme. Le titre dans deux langues est parti dans `shared`. |
| `teaching/services/session-api.ts` | Les appels des séances. Le nombre de présents ajouté. |
| `teaching/services/session-refusals.spec.ts` | Teste `session-refusals.ts`. |
| `teaching/services/session-refusals.ts` | Range les refus par séance. Un nom inconnu n'y est plus écrit. |
| `teaching/services/timetable-owners.ts` | De qui montrer la semaine, et de qui on peut lire la présence. |

### `src/app/shared`

| Fichier | Rôle |
|---|---|
| `pipes/local-date-pipe.ts` | Écrit un jour ou un mois dans la langue affichée. |
| `pipes/local-title-pipe.ts` | Écrit un titre dans la langue affichée. |
| `pipes/title-in.spec.ts` | Teste `title-in.ts`. |
| `pipes/title-in.ts` | Choisit le titre français ou anglais. |
| `ui/atoms/button/round-button.html` | L'écran de `round-button.ts`. |
| `ui/atoms/button/round-button.ts` | Le grand bouton rond « Je suis présent ». |
| `ui/atoms/heat-legend/heat-legend.html` | L'écran de `heat-legend.ts`. |
| `ui/atoms/heat-legend/heat-legend.ts` | Ce que veulent dire les couleurs. |
| `ui/atoms/heat-legend/heat-level.spec.ts` | Teste `heat-level.ts`. |
| `ui/atoms/heat-legend/heat-level.ts` | Transforme un nombre en couleur, de 0 à 5. |
| `ui/atoms/progress-ring/progress-ring.html` | L'écran de `progress-ring.ts`. |
| `ui/atoms/progress-ring/progress-ring.ts` | Un anneau qui se remplit. |
| `ui/molecules/big-figure/big-figure.html` | L'écran de `big-figure.ts`. |
| `ui/molecules/big-figure/big-figure.ts` | Le nombre le plus important d'une page. |
| `ui/organisms/heat-calendar/heat-calendar.html` | L'écran de `heat-calendar.ts`. |
| `ui/organisms/heat-calendar/heat-calendar.ts` | Une année en couleurs, mois par mois. |
| `ui/organisms/heat-calendar/heat-month.ts` | La forme d'un mois et d'un jour de ce calendrier. |
| `ui/organisms/heat-matrix/heat-matrix-row.ts` | La forme d'une ligne et d'une case du tableau coloré. |
| `ui/organisms/heat-matrix/heat-matrix.html` | L'écran de `heat-matrix.ts`. |
| `ui/organisms/heat-matrix/heat-matrix.ts` | Un tableau coloré dont les noms restent visibles. |
| `ui/organisms/people-wall/people-wall.html` | L'écran de `people-wall.ts`. |
| `ui/organisms/people-wall/people-wall.ts` | Le mur des noms qui se colorent. |
| `ui/organisms/people-wall/wall-person.ts` | La forme d'une personne sur le mur. |
| `ui/organisms/ranked-bars/ranked-bars.html` | L'écran de `ranked-bars.ts`. |
| `ui/organisms/ranked-bars/ranked-bars.ts` | Des barres l'une sous l'autre, dans l'ordre donné. |
| `ui/organisms/ranked-bars/ranked-row.ts` | La forme d'une de ces barres. |
| `ui/organisms/reason-form/reason-form.html` | L'écran de `reason-form.ts`. |
| `ui/organisms/reason-form/reason-form.ts` | Demande un motif avant une action. |

## 5. Vérifie que tu as compris

1. Pourquoi l'app redemande-t-elle au serveur toutes les quelques secondes ?
2. Que se passe-t-il quand l'écran du téléphone est éteint ?
3. Le sablier arrive à 0:00 sur le téléphone. Qui décide vraiment que la signature est fermée ?
4. Pourquoi les pointages partent-ils l'un après l'autre ?
5. Un étudiant n'a que deux absences justifiées. Quel est son taux ?
6. Pourquoi une classe sans taux est-elle à la fin de la liste, et non en haut ?
7. Pourquoi un jour avec une absence a-t-il une croix en plus de sa couleur ?
8. La présence change-t-elle une note ?

**Exercice 1.** Dans `src/app/features/presence/pages/class-presence/class-presence.ts`, `LAST_WEEKS` vaut 4. Mets 3, et regarde les cartes des étudiants sur un écran étroit. Puis remets 4.

**Exercice 2.** Dans `src/app/features/presence/services/presence-days.spec.ts`, remplace un `toBe(2)` par `toBe(3)`, et lance les tests. Lis le message d'erreur. Puis remets 2.

### Réponses

1. Parce que le serveur ne prévient pas l'app quand quelque chose change.
2. Plus rien ne part. Au retour, l'app relit tout de suite.
3. Le serveur, avec sa propre horloge.
4. Chaque réponse contient toute la feuille. Une vieille réponse arrivée en dernier effacerait les nouvelles coches à l'écran.
5. Il n'en a pas : « inconnu ». Les absences justifiées sortent du calcul, et il ne reste rien à compter.
6. Parce qu'on ne sait rien d'elle. Un taux inconnu n'est pas un taux de 0 %.
7. Parce que certaines personnes distinguent mal les couleurs.
8. Non. Elle compte des heures, rien d'autre.

## 6. Petit dictionnaire

- **Ouverture** : le moment où l'enseignant permet de signer, pour 5, 10, 15 ou 30 minutes.
- **Statut** : le résultat d'une séance pour un étudiant : présent, en retard, absent ou justifié.
- **Définitif** : un jour après la séance, un statut ne change plus sans motif.
- **Heures comptées** : les heures que la présence de l'étudiant fait compter.
- **Taux de présence** : la part des séances où il était là, sans les absences justifiées.
- **Polling** : redemander à intervalle régulier.
- **Géolocalisation** : trouver où est l'appareil, avec l'accord de la personne.
- **Promesse** : un résultat qui viendra plus tard.
- **Heatmap** : un dessin où la couleur remplace le nombre.
- **Lecteur d'écran** : un programme qui lit la page à voix haute pour une personne qui voit mal.
- **Bullet bar** : une barre avec un repère. La barre montre ce qui est fait, et le repère ce qui est prévu.
