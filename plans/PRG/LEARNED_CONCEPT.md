# Ce que j'ai appris : les programmes et les emplois du temps (PRG)

Ce fichier suit ceux du [module 1](../STR/LEARNED_CONCEPT.md), du [module 2](../USR/LEARNED_CONCEPT.md), du [module 3](../ACC/LEARNED_CONCEPT.md) et du [module 4](../YEA/LEARNED_CONCEPT.md). Les idées déjà vues (signal, service, mapper, panneau, brouillon, liste longue, filtres dans l'adresse...) ne sont pas répétées : ici, seulement ce qui est nouveau. Si une phrase n'est pas claire, demande-moi : je corrigerai ce fichier.

## 1. Ce que fait ce module

Imagine une cuisine d'école.

- **Le catalogue** est le livre de recettes : des UE (unités d'enseignement), faites de modules, qui valent des crédits.
- **Le programme** est le menu de l'année d'une classe : quelles UE, à quel semestre.
- **Une activité** est un plat du menu : « Anglais, 40 heures, pour X1 ».
- **Une séance** est un repas servi : mardi de 8 h à 10 h, avec cet intervenant.
- **L'emploi du temps** est l'affiche à l'entrée : chacun y lit ses repas de la semaine.
- **Les groupes de Prosit** sont les tables : qui travaille avec qui.

Le module prépare tout cela, montre à chacun sa semaine, et met sur l'accueil la prochaine séance.

## 2. Les concepts

### Le temps

#### 1. L'heure de l'école (le fuseau horaire)

**C'est quoi ?** Quand il est midi à Douala, il fait nuit à Tokyo. Chaque région du monde règle ses horloges à sa façon : c'est un *fuseau horaire*. Un même moment s'écrit donc avec des heures différentes selon le lieu.

**Pourquoi on en a besoin ici ?** Un parent peut vivre à Paris. Sans règle, son téléphone écrirait 9 h en été pour un cours de 8 h. L'app montre toujours l'heure de l'école, et le dit si l'appareil est réglé autrement.

**Où le trouver ?**
- `src/app/core/calendar/services/school-time.ts`, ligne 19 : lire un moment à l'heure de l'école.
- `src/app/core/calendar/services/school-time.ts`, ligne 24 : écrire une heure de l'école pour le serveur.
- `src/app/core/calendar/services/school-time.spec.ts`, ligne 17 : un appareil réglé ailleurs, testé.

**Le code expliqué :** (`src/app/core/calendar/services/school-time.ts`, à partir de la ligne 35)

```ts
export function isOnSchoolTime(now: Date, deviceZone?: string): boolean {
  const [school, device] = [read(schoolWall, now), read(wallFormatter(deviceZone), now)];
  return school.day === device.day && school.time === device.time;
}
```

- `read(schoolWall, now)` lit l'horloge accrochée au mur de l'école.
- `read(wallFormatter(deviceZone), now)` lit l'horloge de l'appareil.
- La fonction répond « oui » si les deux montrent le même jour et la même heure.

**Le piège à éviter :** utiliser `getHours()`. Cette fonction lit l'horloge de l'appareil, pas celle de l'école.

#### 2. L'heure qui avance

**C'est quoi ?** Un gardien regarde l'horloge toutes les trente secondes et change le chiffre sur le tableau. Quand il quitte son poste, il doit arrêter, sinon il continue pour rien. `setInterval` est ce gardien : il refait une action à intervalle régulier.

**Pourquoi on en a besoin ici ?** « Dans 12 min » doit devenir « Dans 11 min » sans recharger la page.

**Où le trouver ?** `src/app/core/calendar/services/school-clock.ts`, ligne 7.

**Le code expliqué :** (`src/app/core/calendar/services/school-clock.ts`, à partir de la ligne 12)

```ts
constructor() {
  const timer = setInterval(() => this.moment.set(new Date()), REFRESH_MS);
  inject(DestroyRef).onDestroy(() => clearInterval(timer));
}
```

- `setInterval(...)` range l'heure dans le signal toutes les `REFRESH_MS`, soit 30 secondes.
- Tous les écrans qui lisent ce signal se mettent à jour seuls.
- `onDestroy(...)` arrête le gardien quand le service disparaît.

**Le piège à éviter :** oublier `clearInterval`. Le gardien travaillerait encore après la fin.

#### 3. Une réponse qui vieillit

**C'est quoi ?** Une photo du four dit « le gâteau cuit ». Une heure plus tard, la photo dit toujours la même chose, mais le gâteau est prêt. Une réponse du serveur est une photo.

**Pourquoi on en a besoin ici ?** Le serveur a répondu « prévue » à 7 h 50. À 8 h 05, la page est encore ouverte : la séance doit apparaître « en cours ».

**Où le trouver ?**
- `src/app/core/sessions/services/session-timing.ts`, ligne 11 : l'état maintenant.
- `src/app/core/sessions/services/session-timing.spec.ts`, ligne 14 : une page restée ouverte, testée.

**Le code expliqué :** (`src/app/core/sessions/services/session-timing.ts`, à partir de la ligne 22)

```ts
return TIMED_STATES.indexOf(byClock) > TIMED_STATES.indexOf(session.state)
  ? byClock
  : session.state;
```

- `TIMED_STATES` range les états dans l'ordre : prévue, en cours, finie.
- `indexOf` donne la place d'un état dans cet ordre : 0, 1 ou 2.
- On garde l'état de l'horloge seulement s'il est **plus loin** que celui du serveur. Une séance ne recule jamais.
- Une séance annulée n'est pas dans la liste : la fonction la rend telle quelle, plus haut.

**Le piège à éviter :** s'en servir pour donner un droit. L'horloge d'un téléphone peut être fausse : le serveur vérifie avec la sienne.

#### 4. Répéter chaque semaine

**C'est quoi ?** Sur un calendrier, tu entoures un mardi, puis tu descends d'une ligne, et encore, jusqu'à la fin. En code, une boucle `for` fait ce geste.

**Pourquoi on en a besoin ici ?** L'anglais a lieu chaque mardi. Saisir vingt séances à la main serait long, avec des oublis.

**Où le trouver ?**
- `src/app/features/teaching/services/session-series.ts`, ligne 29 : les jours.
- `src/app/features/teaching/services/session-series.spec.ts`, ligne 13 : le dernier jour compris, testé.

**Le code expliqué :** (`src/app/features/teaching/services/session-series.ts`, à partir de la ligne 32)

```ts
for (let day = first; day <= until; day = addDays(day, DAYS_A_WEEK)) {
  days.push(day);
}
```

- On part de `first`, on continue tant que `day` n'a pas dépassé `until`.
- `addDays(day, 7)` passe à la semaine suivante.
- `days.push(day)` ajoute le jour à la liste.

Toute la série part en **une** demande : le serveur l'enregistre en entier, ou pas du tout (module 2, « Tout ou rien »).

**Le piège à éviter :** une fin vide. La boucle ne s'arrêterait pas comme prévu : c'est pourquoi la fonction vérifie d'abord `first && until`.

### Dessiner un calendrier

#### 5. Un dessin qui ne connaît pas l'école

**C'est quoi ?** Une boîte à biscuits peut ranger des biscuits, des boutons ou des perles. Elle ne sait pas ce qu'elle contient. Un bloc du calendrier fait pareil : il connaît un titre, une heure et une couleur, mais pas le mot « séance ».

**Pourquoi on en a besoin ici ?** Le ruban du jour, la semaine, les couloirs et l'accueil dessinent le même bloc. Plus tard, d'autres modules pourront y mettre autre chose, par exemple une soutenance.

**Où le trouver ?**
- `src/app/shared/models/time-block.ts`, ligne 8 : ce qu'un bloc doit contenir.
- `src/app/core/sessions/services/session-blocks.ts`, ligne 28 : transformer des séances en blocs.
- `src/app/shared/ui/molecules/time-block/time-block-card.ts`, ligne 22 : le dessin.

**Le code expliqué :** (`src/app/core/sessions/services/session-blocks.ts`, à partir de la ligne 29)

```ts
const running = sessions.filter((one) => stateAt(one, now) === 'RUNNING');
return sessions.map((one) =>
  this.blockOf(one, now, canHighlight && running.length === 1 && running[0] === one),
);
```

- On compte d'abord les séances en cours.
- Un bloc est sombre seulement s'il est **le seul** en cours : une page n'a qu'un panneau sombre.
- `canHighlight` est faux sur l'accueil, où le grand panneau est déjà sombre.

**Le piège à éviter :** donner la séance entière au dessin. Il faudrait alors changer le dessin à chaque nouveauté de l'école.

#### 6. Poser des blocs côte à côte

**C'est quoi ?** Des voitures arrivent sur un parking. Chacune prend la première place libre. Si aucune n'est libre, on ajoute une place.

**Pourquoi on en a besoin ici ?** Deux cours à 10 h seraient dessinés l'un sur l'autre, et on n'en verrait qu'un.

**Où le trouver ?**
- `src/app/shared/ui/molecules/time-block/block-columns.ts`, ligne 43 : ranger les blocs.
- `src/app/shared/ui/molecules/time-block/block-columns.ts`, ligne 29 : trouver la hauteur d'une heure.
- `src/app/shared/ui/molecules/time-block/block-columns.spec.ts`, ligne 16 : testé.

**Le code expliqué :** (`src/app/shared/ui/molecules/time-block/block-columns.ts`, à partir de la ligne 57)

```ts
const free = ends.findIndex((end) => end <= block.start);
const column = free === -1 ? ends.length : free;
ends[column] = block.end;
cluster.push({ block, column });
```

- `ends` retient l'heure où chaque colonne se libère.
- `findIndex` cherche la première colonne déjà libre. Il répond `-1` s'il n'y en a pas.
- Dans ce cas, `ends.length` est le numéro d'une nouvelle colonne.
- On note la nouvelle heure de fin, puis on retient la place du bloc.

**Le piège à éviter :** oublier de trier les blocs par heure de début. Le rangement serait faux.

#### 7. Glisser le doigt

**C'est quoi ?** Tu tournes la page d'un livre en la poussant. Le téléphone ne voit que deux choses : où le doigt se pose, et où il se lève. Le reste est un calcul.

**Pourquoi on en a besoin ici ?** Passer au jour suivant d'un geste est naturel sur un téléphone. Mais faire défiler la page de haut en bas ne doit pas changer le jour.

**Où le trouver ?**
- `src/app/shared/directives/swipe.ts`, ligne 15 : la directive (module 1).
- `src/app/shared/directives/swipe.ts`, ligne 26 : décider si c'est un vrai glissement.

**Le code expliqué :** (`src/app/shared/directives/swipe.ts`, à partir de la ligne 29)

```ts
const [across, down] = [touch.clientX - this.origin.x, touch.clientY - this.origin.y];
if (Math.abs(across) >= SHORTEST_SWIPE && Math.abs(across) > 2 * Math.abs(down)) {
  (across < 0 ? this.forward : this.back).emit();
}
```

- `across` est la distance de côté, `down` la distance de haut en bas.
- `Math.abs` enlève le signe : 80 vers la gauche ou vers la droite, c'est 80.
- Il faut au moins 60 points, et deux fois plus de côté que de haut en bas.
- Vers la gauche, on avance ; vers la droite, on revient.

**Le piège à éviter :** en faire le seul moyen. Au clavier ou avec un lecteur d'écran, on ne glisse pas : les boutons des jours restent toujours là.

### Montrer sans inventer

#### 8. Un nombre inconnu n'est pas zéro

**C'est quoi ?** Une boîte sans étiquette n'est pas une boîte vide. On ne sait pas ce qu'elle contient.

**Pourquoi on en a besoin ici ?** Beaucoup de modules n'ont pas encore de crédits. Écrire 0 serait faux, et personne ne penserait à les remplir. L'app écrit « Crédits à compléter » et dessine une barre en pointillés. Seule la somme des crédits manque : les notes se calculent sans eux.

**Où le trouver ?**
- `src/app/shared/ui/organisms/block-map/block-map.ts`, ligne 19 : la carte du programme.
- `src/app/shared/ui/organisms/block-map/block-map.html`, ligne 21 : les deux dessins.

**Le code expliqué :** (`src/app/shared/ui/organisms/block-map/block-map.html`, à partir de la ligne 21)

```html
@if (block.size === null) {
  <div class="mt-2 h-2 rounded-full border border-dashed border-outline"></div>
} @else {
```

- `null` veut dire : « on ne sait pas ».
- Dans ce cas, la barre a un bord en pointillés (`border-dashed`) et aucun remplissage.

**Le piège à éviter :** écrire `block.size || 0`. On ne verrait plus la différence entre « zéro » et « inconnu ».

#### 9. Le plus en retard d'abord

**C'est quoi ?** À l'infirmerie, on soigne d'abord celui qui a le plus mal, pas celui dont le nom commence par A. Trier, c'est donner à l'ordinateur une règle pour comparer deux choses.

**Pourquoi on en a besoin ici ?** La liste des activités répond à une question : « qu'est-ce qui prend du retard ? ». La réponse doit être en haut.

**Où le trouver ?**
- `src/app/features/teaching/services/activity-lines.ts`, ligne 16 : calculer et trier.
- `src/app/shared/ui/atoms/bullet-bar/bullet-bar.ts`, ligne 13 : la barre et son repère.

**Le code expliqué :** (`src/app/features/teaching/services/activity-lines.ts`, à partir de la ligne 28)

```ts
(a, b) =>
  (b.missing ?? -1) - (a.missing ?? -1) || a.activity.name.localeCompare(b.activity.name),
```

- `b - a` met le plus grand nombre en premier.
- `?? -1` : une activité sans total passe après toutes les autres, même après celles à qui il ne manque rien.
- `||` : si la différence est 0, on passe à la règle suivante, le nom.

**Le piège à éviter :** trier une seule page reçue du serveur. Le plus en retard est peut-être sur la page suivante. Ici, l'app lit toute la liste (jusqu'à 500), puis trie.

#### 10. Demander plus seulement si besoin

**C'est quoi ?** Tu cherches ton goûter. Tu regardes d'abord dans ton sac. Tu vas à la cuisine seulement si le sac est vide.

**Pourquoi on en a besoin ici ?** L'accueil cherche la prochaine séance. Elle est presque toujours dans la semaine. Lire trois mois à chaque ouverture serait lent sur un petit réseau.

**Où le trouver ?** `src/app/features/home/services/own-sessions.ts`, ligne 16.

**Le code expliqué :** (`src/app/features/home/services/own-sessions.ts`, à partir de la ligne 32)

```ts
private readonly laterList = this.api.ownSessionsResource(() =>
  valueOf(this.soonList) !== null && this.nextSoon() === null
    ? { from: addDays(this.day(), SOON_DAYS + 1), to: addDays(this.day(), LATER_DAYS) }
    : undefined,
);
```

- `valueOf(this.soonList) !== null` : la première lecture a répondu.
- `this.nextSoon() === null` : elle n'a rien trouvé à venir.
- Les deux sont vrais : on demande la suite. Sinon `undefined`, et rien ne part (module 1, `httpResource`).

**Le piège à éviter :** oublier la première condition. Avant la réponse, « rien trouvé » est vrai aussi, et la deuxième demande partirait à chaque fois.

### Changer sans se tromper

#### 11. Le type décide des questions

**C'est quoi ?** Chez le médecin, on ne demande pas à un enfant s'il conduit. Les questions dépendent de la personne. Ici, elles dépendent du type d'activité.

**Pourquoi on en a besoin ici ?** Un cours a un module. Une visite a une entreprise. Une conférence se signe sur place. L'école peut créer ses propres types : l'app ne doit donc jamais comparer des noms comme « Visite ».

**Où le trouver ?**
- `src/app/features/teaching/services/type-needs.ts`, ligne 18 : ce qu'un type demande.
- `src/app/features/teaching/services/session-series.ts`, ligne 67 : les signatures, selon le type.

**Le code expliqué :** (`src/app/features/teaching/services/session-series.ts`, à partir de la ligne 72)

```ts
switch (mode) {
  case 'NONE':
    return [];
```

- `switch` choisit un chemin selon la valeur, comme un aiguillage de train.
- `NONE` : ce type n'a pas de signature, la liste est vide.
- Les deux autres chemins suivent plus bas : l'intervenant ouvre la signature, ou l'étudiant signe seul.

**Le piège à éviter :** écrire `if (type.name === 'Cours')`. Si l'école renomme le type, l'app se trompe.

#### 12. Annuler, déclarer non tenue, corriger

**C'est quoi ?** Dans un cahier de classe, on ne déchire pas une page : on la barre et on écrit pourquoi.

**Pourquoi on en a besoin ici ?** Des personnes ont été prévenues de la séance. Si elle disparaissait, elles ne comprendraient pas. Trois actions existent donc :
- **annuler** une séance pas encore commencée ;
- **déclarer non tenue** une séance qui n'a pas eu lieu comme prévu ;
- **corriger** une séance commencée, avec un motif.

**Où le trouver ?**
- `src/app/features/teaching/services/session-actions.ts`, ligne 46 : quelle action montrer.
- `src/app/features/teaching/services/session-api.ts`, ligne 60 : l'envoi.

**Le code expliqué :** (`src/app/features/teaching/services/session-actions.ts`, à partir de la ligne 58)

```ts
if (session.state === 'PLANNED') {
  return {
    ...NOTHING,
    change: may(PERMISSIONS.createSessions),
    cancel: may(PERMISSIONS.cancelSessions),
  };
}
```

- `...NOTHING` part de « rien n'est permis ».
- On ouvre ensuite seulement deux portes : changer et annuler.
- `may(...)` vérifie le droit sur **toutes** les classes de l'activité, pas une seule.

**Le piège à éviter :** partir de « tout est permis » et fermer des portes. Un oubli laisserait une porte ouverte.

#### 13. Relire, puis envoyer (`switchMap`)

**C'est quoi ?** Avant d'écrire sur le tableau, tu regardes si quelqu'un l'a changé pendant que tu réfléchissais. `switchMap` enchaîne deux demandes : la réponse de la première décide de la deuxième.

**Pourquoi on en a besoin ici ?** Deux responsables peuvent préparer les mêmes groupes. Sans cette lecture, le deuxième effacerait le travail du premier sans le savoir. L'idée vient du module 3, « Relire avant d'écraser » ; `switchMap` est nouveau.

**Où le trouver ?**
- `src/app/features/teaching/pages/class-groups/class-groups.ts`, ligne 285 : l'enregistrement.
- `src/app/features/teaching/services/group-draft.ts`, ligne 83 : comparer.
- `src/app/features/teaching/pages/class-groups/class-groups.spec.ts`, ligne 188 : testé.

**Le code expliqué :** (`src/app/features/teaching/pages/class-groups/class-groups.ts`, à partir de la ligne 295)

```ts
switchMap((fresh) =>
  sameGroups(fresh, known) ? this.api.saveMembers(placementId, changes) : of(null),
),
```

- `fresh` est la liste que le serveur vient de donner.
- Si elle est la même qu'au début, on envoie.
- Sinon, `of(null)` donne une réponse toute faite, sans rien envoyer. La page dit alors que les groupes ont changé.

**Le piège à éviter :** croire que c'est parfait. Quelqu'un peut encore écrire entre la lecture et l'envoi. Ce moment est très court, et le serveur garde le dernier mot.

#### 14. Un échange en un seul envoi

**C'est quoi ?** Deux enfants échangent leurs places. S'ils bougent l'un après l'autre, le premier trouve la chaise encore occupée. S'ils bougent en même temps, tout va bien.

**Pourquoi on en a besoin ici ?** Un étudiant ne peut pas être dans deux groupes. Pour échanger Ada et Bo, il faut envoyer les deux groupes ensemble.

**Où le trouver ?**
- `src/app/features/teaching/services/group-draft.ts`, ligne 52 : déplacer dans le brouillon.
- `src/app/features/teaching/services/group-draft.ts`, ligne 72 : ce qu'on envoie.
- `src/app/features/teaching/services/group-draft.spec.ts`, ligne 22 : l'échange, testé.

**Le code expliqué :** (`src/app/features/teaching/services/group-draft.ts`, à partir de la ligne 76)

```ts
const before = draftOf(groups);
return [...draft]
  .filter(([id, members]) => !sameSet(members, before.get(id) ?? []))
  .map(([groupId, studentIds]) => ({ groupId, studentIds }));
```

- `before` est la situation de départ.
- `filter` garde seulement les groupes dont les membres ont changé.
- `map` écrit chaque groupe dans la forme que le serveur attend, avec sa liste **complète**.

**Le piège à éviter :** n'envoyer que les nouveaux. Le serveur remplace toute la liste : les absents quitteraient le groupe.

#### 15. Un refus pour chaque séance

**C'est quoi ?** Le maître rend vingt copies. Il ne dit pas « il y a une faute », il écrit sur chaque copie ce qui ne va pas.

**Pourquoi on en a besoin ici ?** Sur vingt mardis, deux peuvent tomber en même temps qu'un autre cours. L'app montre lesquels, et propose d'enlever ces jours.

**Où le trouver ?**
- `src/app/features/teaching/services/session-refusals.ts`, ligne 17 : ranger les refus par séance.
- `src/app/core/http/services/to-api-failure.ts`, ligne 52 : lire ce qui a déjà lieu à cette heure.

**Le code expliqué :** (`src/app/features/teaching/services/session-refusals.ts`, à partir de la ligne 22)

```ts
const place = Number(PLACE.exec(field ?? '')?.[1] ?? 0);
```

- Le serveur écrit `sessions[3]` : la quatrième séance de l'envoi, car on compte à partir de 0 (module 4, « Retrouver quelqu'un par sa place »).
- `PLACE.exec(...)` en sort le 3. Sans numéro, `?? 0` désigne la première, qui est alors la seule.

**Le piège à éviter :** chercher la place dans la liste affichée maintenant. Elle a pu changer. Il faut la liste qui a été envoyée.

### La même page pour chacun

#### 16. De qui montrer la semaine ?

**C'est quoi ?** À la cantine, l'élève prend son plateau, le parent demande celui de son enfant, et le chef voit toutes les tables. La même salle, trois besoins.

**Pourquoi on en a besoin ici ?** Une seule page « Emploi du temps » sert à un étudiant, à un parent, à un intervenant et à un responsable.

**Où le trouver ?** `src/app/features/teaching/services/timetable-owners.ts`, ligne 75.

**Le code expliqué :** (`src/app/features/teaching/services/timetable-owners.ts`, à partir de la ligne 81)

```ts
if (asked && (asked.kind === 'me' || this.canBrowse())) {
  return asked;
}
if (this.hasOwn()) {
  return { kind: 'me' };
}
if (this.canBrowse()) {
  return { kind: 'all' };
}
```

- D'abord ce que l'adresse demande, si l'utilisateur peut choisir.
- Sinon sa propre semaine, s'il en a une.
- Sinon tout ce qu'il a le droit de voir.
- Un parent arrive plus bas dans la fonction : on lui montre son premier enfant.

**Le piège à éviter :** croire que cela protège. Quelqu'un peut écrire une autre adresse : c'est le serveur qui refuse (module 4, « Ne pas montrer n'est pas protéger »).

## 3. Le voyage d'une action

Une responsable planifie l'anglais chaque mardi, de 8 h à 10 h.

1. **La page.** Elle ouvre l'activité « Anglais » : `src/app/features/teaching/pages/activity-detail/activity-detail.ts`, ligne 86. Elle appuie sur « Planifier », et un panneau s'ouvre.
2. **Le formulaire.** Elle choisit le premier mardi, l'heure, l'intervenant et la date de fin : `src/app/features/teaching/components/organisms/session-form/session-form.ts`, ligne 88.
3. **Les jours.** L'app calcule tous les mardis : `src/app/features/teaching/services/session-series.ts`, ligne 29.
4. **Elle valide.** Le formulaire vérifie qu'il reste un jour et que les heures sont justes : `src/app/features/teaching/components/organisms/session-form/session-form.ts`, ligne 253.
5. **L'heure de l'école.** Chaque séance est écrite avec le bon fuseau horaire : `src/app/features/teaching/services/session-series.ts`, ligne 52.
6. **Le formulaire prévient la page,** qui lance l'envoi. Le panneau bloque le bouton pour éviter une double pression : `src/app/features/teaching/pages/activity-detail/activity-detail.ts`, ligne 279.
7. **L'appel.** Une seule demande part, avec toutes les séances : `src/app/features/teaching/services/session-api.ts`, ligne 50. Les intercepteurs du module 1 ajoutent le jeton et la langue.
8. **Le serveur.** Il vérifie les contrats et les horaires, puis enregistre tout, ou rien. Il prévient ensuite les personnes concernées.
9. **Si c'est oui.** Le mapper vérifie la réponse : `src/app/core/sessions/mappers/session-mapper.ts`, ligne 25. Un message confirme, et la page relit les séances et les heures.
10. **Si c'est non.** Les refus sont rangés par séance : `src/app/features/teaching/services/session-refusals.ts`, ligne 17. Le panneau reste ouvert, avec la saisie.

## 4. La carte des fichiers

Un fichier `.spec.ts` contient des tests. Un fichier `.html` est l'écran du fichier `.ts` qui porte le même nom.

### À la racine et dans `public`

| Fichier | Rôle |
|---|---|
| `public/i18n/en.json` | Les textes en anglais, avec ceux du module. |
| `public/i18n/fr.json` | Les textes en français, avec ceux du module. |
| `public/icons.svg` | Les dessins des icônes. Ceux du module ajoutés. |

### `src/app` et `src/app/shell`

| Fichier | Rôle |
|---|---|
| `app.routes.ts` | Les grandes adresses de l'app. Programmes, activités, séances et emploi du temps ajoutés. |
| `shell/shell.ts` | Le cadre de l'app. Les menus « Emploi du temps » et « Enseignement » ajoutés. |

### `src/app/core`

| Fichier | Rôle |
|---|---|
| `auth/models/permission.ts` | Les droits que l'app utilise. Ceux du module ajoutés. |
| `calendar/services/calendar-week.spec.ts` | Teste `calendar-week.ts`. |
| `calendar/services/calendar-week.ts` | Le lundi et les sept jours d'une semaine. |
| `calendar/services/school-clock.ts` | L'heure qui avance toutes les 30 secondes. |
| `calendar/services/school-time.spec.ts` | Teste `school-time.ts`. |
| `calendar/services/school-time.ts` | Lit et écrit les heures de l'école. |
| `enrolment/services/enrolment-choices.spec.ts` | Teste `enrolment-choices.ts`. |
| `forms/services/list-rules.ts` | La règle d'une liste à choix : au moins un, pas trop. |
| `forms/services/text-rules.ts` | Les règles d'un texte obligatoire. Peut ne s'appliquer que dans certains cas. |
| `http/models/api-failure.ts` | La forme d'une erreur. Le conflit d'horaire ajouté. |
| `http/services/long-list.ts` | Lit toutes les pages d'une liste. Ses filtres acceptent aussi du texte. |
| `http/services/to-api-failure.spec.ts` | Teste `to-api-failure.ts`. |
| `http/services/to-api-failure.ts` | Transforme toute erreur en une forme unique. Lit aussi le conflit d'horaire. |
| `people/mappers/child-mapper.ts` | Vérifie les enfants d'un parent. Vient de l'accueil. |
| `people/models/child.ts` | L'enfant d'un parent connecté. Vient de l'accueil. |
| `progressions/mappers/progression-mapper.spec.ts` | Teste `progression-mapper.ts`. |
| `progressions/mappers/progression-mapper.ts` | Vérifie une année d'un étudiant. Le numéro de sa classe ajouté. |
| `progressions/models/progression.ts` | La forme d'une année d'un étudiant. Le numéro de sa classe ajouté. |
| `school-structure/mappers/school-structure-mappers.spec.ts` | Teste `school-structure-mappers.ts`. |
| `school-structure/mappers/school-structure-mappers.ts` | Vérifie la structure de l'école. Spécialités et bâtiments ajoutés. |
| `school-structure/models/building.ts` | La forme d'un bâtiment. Vient de la structure. |
| `school-structure/models/promotion.ts` | La forme d'une promotion. Son département ajouté. |
| `school-structure/models/specialty.ts` | La forme d'une spécialité. Vient de la structure. |
| `school-structure/services/school-structure.ts` | Lit la structure de l'école. Spécialités et bâtiments ajoutés. |
| `sessions/mappers/session-mapper.spec.ts` | Teste `session-mapper.ts`. |
| `sessions/mappers/session-mapper.ts` | Vérifie une séance. |
| `sessions/models/presence-mode.ts` | Qui ouvre la signature. |
| `sessions/models/session-state-looks.ts` | Le texte, la couleur et le dessin de chaque état d'une séance. |
| `sessions/models/session.ts` | La forme d'une séance. |
| `sessions/services/session-blocks.spec.ts` | Teste `session-blocks.ts`. |
| `sessions/services/session-blocks.ts` | Transforme des séances en blocs de calendrier. |
| `sessions/services/session-timing.spec.ts` | Teste `session-timing.ts`. |
| `sessions/services/session-timing.ts` | L'état d'une séance maintenant, et la prochaine. |

### `src/app/features`

| Fichier | Rôle |
|---|---|
| `home/pages/home/home.html` | L'écran de `home.ts`. |
| `home/pages/home/home.spec.ts` | Teste `home.ts`. |
| `home/pages/home/home.ts` | L'accueil. Montre d'abord la prochaine séance. |
| `home/services/home-api.ts` | Les appels de l'accueil. Mes séances ajoutées. |
| `home/services/own-sessions.ts` | Cherche la prochaine séance et celles d'aujourd'hui. |
| `people/pages/person-record/person-record.html` | L'écran de `person-record.ts`. |
| `people/pages/person-record/person-record.ts` | La fiche. Liens vers l'emploi du temps et les séances qui bloquent. |
| `people/services/life-story.spec.ts` | Teste `life-story.ts`. |
| `structure/components/molecules/building-card/building-card.ts` | La carte d'un bâtiment. Lit sa fiche dans `core`. |
| `structure/components/molecules/specialty-card/specialty-card.ts` | La carte d'une spécialité. Lit sa fiche dans `core`. |
| `structure/components/organisms/building-form/building-form.ts` | Le formulaire d'un bâtiment. Lit sa fiche dans `core`. |
| `structure/components/organisms/school-tree/school-tree.ts` | L'arbre de l'école. Lit les bâtiments dans `core`. |
| `structure/components/organisms/specialty-form/specialty-form.ts` | Le formulaire d'une spécialité. Lit sa fiche dans `core`. |
| `structure/pages/department-detail/department-detail.spec.ts` | Teste `department-detail.ts`. |
| `structure/pages/overview/overview.ts` | La vue d'ensemble. Lit les bâtiments et les spécialités dans `core`. |
| `structure/pages/promotion-detail/promotion-detail.html` | L'écran de `promotion-detail.ts`. |
| `structure/pages/promotion-detail/promotion-detail.ts` | La page d'une promotion. Un lien vers son programme ajouté. |
| `structure/pages/site-detail/site-detail.ts` | La page d'un site. Lit les bâtiments dans `core`. |
| `structure/pages/specialty-list/specialty-list.ts` | La liste des spécialités. Les lit dans `core`. |
| `structure/services/placement-rules.spec.ts` | Teste `placement-rules.ts`. |
| `structure/services/site-api.ts` | Change les sites et les bâtiments. Leur lecture est dans `core`. |
| `structure/services/specialty-api.ts` | Change les spécialités. Leur lecture est dans `core`. |
| `teaching/activities.routes.ts` | Les adresses des activités et de leurs types. |
| `teaching/components/molecules/activity-card/activity-card.html` | L'écran de `activity-card.ts`. |
| `teaching/components/molecules/activity-card/activity-card.ts` | La carte d'une activité, pour le téléphone. |
| `teaching/components/molecules/hours-bar/hours-bar.html` | L'écran de `hours-bar.ts`. |
| `teaching/components/molecules/hours-bar/hours-bar.ts` | Les heures faites, planifiées et qui manquent. |
| `teaching/components/molecules/type-card/type-card.html` | L'écran de `type-card.ts`. |
| `teaching/components/molecules/type-card/type-card.ts` | Un type d'activité et ce qu'il demande. |
| `teaching/components/molecules/type-picker/type-picker.html` | L'écran de `type-picker.ts`. |
| `teaching/components/molecules/type-picker/type-picker.ts` | Choisir un type en voyant ce qu'il demande. |
| `teaching/components/molecules/unit-card/unit-card.html` | L'écran de `unit-card.ts`. |
| `teaching/components/molecules/unit-card/unit-card.ts` | Une UE du catalogue et ses modules. |
| `teaching/components/molecules/unit-picker/unit-picker.html` | L'écran de `unit-picker.ts`. |
| `teaching/components/molecules/unit-picker/unit-picker.ts` | Cocher des UE dans une liste. |
| `teaching/components/organisms/activity-form/activity-form.html` | L'écran de `activity-form.ts`. |
| `teaching/components/organisms/activity-form/activity-form.ts` | Le formulaire d'une activité. |
| `teaching/components/organisms/company-picker/company-picker.html` | L'écran de `company-picker.ts`. |
| `teaching/components/organisms/company-picker/company-picker.ts` | Choisir ou ajouter des entreprises. |
| `teaching/components/organisms/group-form/group-form.html` | L'écran de `group-form.ts`. |
| `teaching/components/organisms/group-form/group-form.ts` | Le nom et les UE d'un groupe. |
| `teaching/components/organisms/module-form/module-form.html` | L'écran de `module-form.ts`. |
| `teaching/components/organisms/module-form/module-form.ts` | Le formulaire d'un module. |
| `teaching/components/organisms/programme-form/programme-form.html` | L'écran de `programme-form.ts`. |
| `teaching/components/organisms/programme-form/programme-form.ts` | Ajouter, déplacer ou remplacer une UE d'un programme. |
| `../shared/ui/organisms/reason-form/reason-form.ts` et `.html` | Écrire un motif. Déplacé dans `shared` au module 6, car la présence s'en sert aussi. |
| `teaching/components/organisms/session-card/session-card.html` | L'écran de `session-card.ts`. |
| `teaching/components/organisms/session-card/session-card.ts` | Une séance dans une liste. |
| `teaching/components/organisms/session-facts/session-facts.html` | L'écran de `session-facts.ts`. |
| `teaching/components/organisms/session-facts/session-facts.ts` | L'essentiel d'une séance, dans le panneau du calendrier. |
| `teaching/components/organisms/session-form/session-form.html` | L'écran de `session-form.ts`. |
| `teaching/components/organisms/session-form/session-form.spec.ts` | Teste `session-form.ts`. |
| `teaching/components/organisms/session-form/session-form.ts` | Planifier, déplacer ou corriger une séance. |
| `teaching/components/organisms/type-form/type-form.html` | L'écran de `type-form.ts`. |
| `teaching/components/organisms/type-form/type-form.ts` | Le formulaire d'un type d'activité. |
| `teaching/components/organisms/unit-form/unit-form.html` | L'écran de `unit-form.ts`. |
| `teaching/components/organisms/unit-form/unit-form.ts` | Le formulaire d'une UE. |
| `teaching/components/organisms/version-form/version-form.html` | L'écran de `version-form.ts`. |
| `teaching/components/organisms/version-form/version-form.ts` | La prochaine version d'une UE. |
| `teaching/mappers/activity-mapper.spec.ts` | Teste `activity-mapper.ts`. |
| `teaching/mappers/activity-mapper.ts` | Vérifie les activités, leurs heures et leurs choix. |
| `teaching/mappers/activity-type-mapper.ts` | Vérifie les types d'activité. |
| `teaching/mappers/catalogue-mapper.ts` | Vérifie les UE et les modules. |
| `teaching/mappers/group-mapper.ts` | Vérifie les groupes de Prosit. |
| `teaching/mappers/programme-mapper.ts` | Vérifie un programme et les semestres. |
| `teaching/mappers/teaching-mappers.spec.ts` | Teste les mappers du catalogue, du programme et des types. |
| `teaching/models/activity-hours.ts` | Les heures d'une activité. |
| `teaching/models/activity-type.ts` | Un type et ce qu'il demande. |
| `teaching/models/activity.ts` | Une activité et ses classes. |
| `teaching/models/class-group.ts` | Un groupe avec ses membres. |
| `teaching/models/company.ts` | Une entreprise. |
| `teaching/models/course-module.ts` | Un module du catalogue. |
| `teaching/models/host-choice.ts` | Quelqu'un qui peut animer une séance. |
| `teaching/models/participant.ts` | Un étudiant qui participe. |
| `teaching/models/programme-class.ts` | Une classe pendant une année. |
| `teaching/models/programme-unit.ts` | Une UE dans un programme. |
| `teaching/models/prosit-group.ts` | Un groupe à choisir pour une activité. |
| `teaching/models/session-draft.ts` | Une séance dans la forme que le serveur attend. |
| `teaching/models/session-overlap.ts` | Deux séances en même temps. |
| `teaching/models/teaching-unit.ts` | Une UE du catalogue. |
| `teaching/pages/activity-detail/activity-detail.html` | L'écran de `activity-detail.ts`. |
| `teaching/pages/activity-detail/activity-detail.spec.ts` | Teste `activity-detail.ts`. |
| `teaching/pages/activity-detail/activity-detail.ts` | La page d'une activité. |
| `teaching/pages/activity-list/activity-list.html` | L'écran de `activity-list.ts`. |
| `teaching/pages/activity-list/activity-list.ts` | La page « Activités », les retards en premier. |
| `teaching/pages/activity-types/activity-types.html` | L'écran de `activity-types.ts`. |
| `teaching/pages/activity-types/activity-types.spec.ts` | Teste `activity-types.ts`. |
| `teaching/pages/activity-types/activity-types.ts` | La page « Types d'activité ». |
| `teaching/pages/catalogue/catalogue.html` | L'écran de `catalogue.ts`. |
| `teaching/pages/catalogue/catalogue.spec.ts` | Teste `catalogue.ts`. |
| `teaching/pages/catalogue/catalogue.ts` | La page « Catalogue ». |
| `teaching/pages/class-groups/class-groups.html` | L'écran de `class-groups.ts`. |
| `teaching/pages/class-groups/class-groups.spec.ts` | Teste `class-groups.ts`. |
| `teaching/pages/class-groups/class-groups.ts` | La page des groupes de Prosit. |
| `teaching/pages/class-programme/class-programme.html` | L'écran de `class-programme.ts`. |
| `teaching/pages/class-programme/class-programme.spec.ts` | Teste `class-programme.ts`. |
| `teaching/pages/class-programme/class-programme.ts` | La page du programme d'une classe. |
| `teaching/pages/new-activity/new-activity.html` | L'écran de `new-activity.ts`. |
| `teaching/pages/new-activity/new-activity.ts` | Créer une activité en trois étapes. |
| `teaching/pages/session-detail/session-detail.html` | L'écran de `session-detail.ts`. |
| `teaching/pages/session-detail/session-detail.ts` | La page d'une séance. |
| `teaching/pages/timetable/timetable.html` | L'écran de `timetable.ts`. |
| `teaching/pages/timetable/timetable.spec.ts` | Teste `timetable.ts`. |
| `teaching/pages/timetable/timetable.ts` | La page « Emploi du temps ». |
| `teaching/pipes/module-title-pipe.ts` | Le titre d'un module dans la langue affichée. Devenu `src/app/shared/pipes/local-title-pipe.ts` au [module 6](../PRS/LEARNED_CONCEPT.md). |
| `teaching/programme.routes.ts` | Les adresses des programmes et des groupes. |
| `teaching/services/activity-api.ts` | Les appels des activités et de leurs heures. |
| `teaching/services/activity-apis.spec.ts` | Teste les appels des activités et des séances. |
| `teaching/services/activity-choices.ts` | Entre quoi choisir dans le formulaire d'une activité. |
| `teaching/services/activity-limits.ts` | Les limites de l'API pour une activité. |
| `teaching/services/activity-lines.spec.ts` | Teste `activity-lines.ts`. |
| `teaching/services/activity-lines.ts` | Ajoute les heures, et trie les retards d'abord. |
| `teaching/services/activity-list-address.spec.ts` | Teste `activity-list-address.ts`. |
| `teaching/services/activity-list-address.ts` | Lit et écrit les filtres dans l'adresse. |
| `teaching/services/activity-locks.ts` | Ce qui ne change plus à cause des séances. |
| `teaching/services/activity-type-api.ts` | Les appels des types d'activité. |
| `teaching/services/catalogue-address.spec.ts` | Teste `catalogue-address.ts`. |
| `teaching/services/catalogue-address.ts` | Lit et écrit la vue du catalogue dans l'adresse. |
| `teaching/services/catalogue-limits.ts` | La limite du nombre de modules d'une UE. |
| `teaching/services/choice-api.ts` | Lit les groupes, les entreprises et les intervenants. |
| `teaching/services/class-choice.ts` | Quelle classe montrer, et entre lesquelles choisir. |
| `teaching/services/class-lanes.spec.ts` | Teste `class-lanes.ts`. |
| `teaching/services/class-lanes.ts` | Range les séances, un couloir par classe. |
| `teaching/services/course-module-api.ts` | Les appels des modules. |
| `teaching/services/group-api.ts` | Les appels des groupes. |
| `teaching/services/group-draft.spec.ts` | Teste `group-draft.ts`. |
| `teaching/services/group-draft.ts` | Le brouillon des groupes : déplacer et comparer. |
| `teaching/services/group-refusals.spec.ts` | Teste `group-refusals.ts`. |
| `teaching/services/group-refusals.ts` | Retrouve l'étudiant refusé. |
| `teaching/services/programme-api.ts` | Les appels des programmes. |
| `teaching/services/programme-classes.spec.ts` | Teste `programme-classes.ts`. |
| `teaching/services/programme-classes.ts` | Les classes qui ont un programme. |
| `teaching/services/programme-map.ts` | Écrit un programme pour la carte en colonnes. |
| `teaching/services/programme-reading.spec.ts` | Teste `programme-reading.ts`. |
| `teaching/services/programme-reading.ts` | Range un programme par semestre, compte les crédits. |
| `teaching/services/session-actions.spec.ts` | Teste `session-actions.ts`. |
| `teaching/services/session-actions.ts` | Ce qu'on peut faire d'une séance maintenant. |
| `teaching/services/session-api.ts` | Les appels des séances. |
| `teaching/services/session-choices.ts` | Entre quoi choisir dans le formulaire d'une séance. |
| `teaching/services/session-refusals.spec.ts` | Teste `session-refusals.ts`. |
| `teaching/services/session-refusals.ts` | Range les refus par séance. |
| `teaching/services/session-series.spec.ts` | Teste `session-series.ts`. |
| `teaching/services/session-series.ts` | Les jours d'une série, et l'écriture des séances. |
| `teaching/services/teaching-apis.spec.ts` | Teste les appels du catalogue, des programmes et des types. |
| `teaching/services/teaching-unit-api.ts` | Les appels des UE. |
| `teaching/services/timetable-address.spec.ts` | Teste `timetable-address.ts`. |
| `teaching/services/timetable-address.ts` | Lit et écrit la vue de l'emploi du temps dans l'adresse. |
| `teaching/services/timetable-api.ts` | Les appels des emplois du temps. |
| `teaching/services/timetable-owners.ts` | De qui montrer l'emploi du temps. |
| `teaching/services/type-needs.spec.ts` | Teste `type-needs.ts`. |
| `teaching/services/type-needs.ts` | Ce qu'un type demande, en dessins et en mots. |
| `teaching/services/year-classes.ts` | Toutes les classes d'une année. |
| `teaching/timetable.routes.ts` | Les adresses des emplois du temps. |
| `years/components/molecules/path-year-card/path-year-card.html` | L'écran de `path-year-card.ts`. |
| `years/components/molecules/path-year-card/path-year-card.ts` | La carte d'une année. Un lien vers le programme ajouté. |
| `years/pages/student-progress/student-progress.html` | L'écran de `student-progress.ts`. |
| `years/pages/student-progress/student-progress.spec.ts` | Teste `student-progress.ts`. |
| `years/pages/student-progress/student-progress.ts` | Le parcours d'un étudiant. Donne ce lien à chaque carte. |
| `years/pages/year-closing/year-closing.spec.ts` | Teste `year-closing.ts`. |
| `years/pages/year-results/year-results.spec.ts` | Teste `year-results.ts`. |
| `years/services/path-rules.spec.ts` | Teste `path-rules.ts`. |
| `years/services/year-classes.spec.ts` | Teste `year-classes.ts`. |

### `src/app/shared`

| Fichier | Rôle |
|---|---|
| `directives/swipe.spec.ts` | Teste `swipe.ts`. |
| `directives/swipe.ts` | Reconnaît un doigt qui glisse de côté. |
| `models/time-block.ts` | La forme d'un bloc de calendrier. |
| `pipes/field-error-pipe.ts` | L'erreur sous un champ. De nouvelles erreurs ajoutées. |
| `pipes/local-date-pipe.ts` | Écrit un jour. Le jour de la semaine et le numéro seuls ajoutés. |
| `ui/atoms/bullet-bar/bullet-bar.html` | L'écran de `bullet-bar.ts`. |
| `ui/atoms/bullet-bar/bullet-bar.ts` | Une barre avec un repère pour le but à atteindre. |
| `ui/atoms/icon/icon-names.ts` | Les noms des icônes. Ceux du module ajoutés. |
| `ui/molecules/avatar-stack/avatar-stack.html` | L'écran de `avatar-stack.ts`. |
| `ui/molecules/avatar-stack/avatar-stack.ts` | Plusieurs personnes, l'une contre l'autre. |
| `ui/molecules/change-comparison/change-comparison.html` | L'écran de `change-comparison.ts`. |
| `ui/molecules/change-comparison/change-comparison.ts` | Avant et après, côte à côte. |
| `ui/molecules/change-comparison/compared-items.spec.ts` | Teste `compared-items.ts`. |
| `ui/molecules/change-comparison/compared-items.ts` | Trouve ce qui n'est que d'un côté. |
| `ui/molecules/day-strip/day-strip.html` | L'écran de `day-strip.ts`. |
| `ui/molecules/day-strip/day-strip.ts` | Les sept jours à choisir, avec des points. |
| `ui/molecules/ring-gauge/ring-gauge.html` | L'écran de `ring-gauge.ts`. |
| `ui/molecules/ring-gauge/ring-gauge.ts` | Deux mesures en anneaux. |
| `ui/molecules/ring-gauge/ring-layout.spec.ts` | Teste `ring-layout.ts`. |
| `ui/molecules/ring-gauge/ring-layout.ts` | Calcule les anneaux. |
| `ui/molecules/time-block/block-columns.spec.ts` | Teste `block-columns.ts`. |
| `ui/molecules/time-block/block-columns.ts` | Range les blocs côte à côte, et trouve leur place. |
| `ui/molecules/time-block/time-block-card.html` | L'écran de `time-block-card.ts`. |
| `ui/molecules/time-block/time-block-card.ts` | Le dessin d'un bloc. |
| `ui/organisms/block-map/block-map.html` | L'écran de `block-map.ts`. |
| `ui/organisms/block-map/block-map.ts` | Des blocs en colonnes, plus ou moins grands. |
| `ui/organisms/block-map/map-column.ts` | La forme d'une colonne de cette carte. |
| `ui/organisms/day-ribbon/day-entries.spec.ts` | Teste `day-entries.ts`. |
| `ui/organisms/day-ribbon/day-entries.ts` | Ajoute le temps libre et l'heure actuelle entre les blocs. |
| `ui/organisms/day-ribbon/day-ribbon.html` | L'écran de `day-ribbon.ts`. |
| `ui/organisms/day-ribbon/day-ribbon.ts` | Le ruban d'une journée, pour le téléphone. |
| `ui/organisms/detail-sheet/detail-sheet.html` | L'écran de `detail-sheet.ts`. |
| `ui/organisms/detail-sheet/detail-sheet.ts` | Un détail qui s'ouvre en bas ou à droite. |
| `ui/organisms/group-board/group-board.html` | L'écran de `group-board.ts`. |
| `ui/organisms/group-board/group-board.ts` | Des personnes en colonnes, à cocher. |
| `ui/organisms/lane-view/lane-view.html` | L'écran de `lane-view.ts`. |
| `ui/organisms/lane-view/lane-view.ts` | Un couloir par classe, pour comparer. |
| `ui/organisms/next-up-panel/next-up-panel.html` | L'écran de `next-up-panel.ts`. |
| `ui/organisms/next-up-panel/next-up-panel.ts` | Le panneau sombre de la prochaine séance. |
| `ui/organisms/week-canvas/week-canvas.html` | L'écran de `week-canvas.ts`. |
| `ui/organisms/week-canvas/week-canvas.ts` | La semaine en sept colonnes, pour un grand écran. |

Sept fichiers ont été enlevés. Les fiches d'une spécialité et d'un bâtiment (`features/structure/models` et `mappers`) et celle d'un enfant (`features/home/models/child.ts`) sont maintenant dans `core`, car deux parties de l'app s'en servent (module 2, « Déménager du code partagé »). `shared/pipes/local-time-pipe.ts` et son test n'existent plus : l'app lit maintenant toutes les heures à l'heure de l'école.

## 5. Vérifie que tu as compris

**Questions**

1. Un parent à Paris ouvre l'emploi du temps en été. Quelle heure voit-il pour un cours de 8 h à Douala ?
2. La page est ouverte depuis 7 h 50. Pourquoi la séance de 8 h devient-elle « en cours » sans recharger ?
3. Pourquoi le bloc du calendrier ne connaît-il pas le mot « séance » ?
4. Un module n'a pas de crédits. Pourquoi ne pas écrire 0 ?
5. Une activité n'a pas d'heures prévues. Où est-elle dans la liste, et pourquoi ?
6. Pourquoi envoyer deux groupes ensemble pour échanger deux étudiants ?
7. Sur vingt séances, une seule est refusée. Combien sont enregistrées ?
8. Quelle est la différence entre « supprimer » une activité et « annuler » une séance ?

**Exercice 1 : changer la journée d'école.** Ouvre `src/app/shared/ui/molecules/time-block/block-columns.ts`, ligne 5. Mets `to: 20` à la place de `to: 18` et regarde la semaine sur un grand écran : la grille descend jusqu'à 20 h. Lance `npx ng test --watch=false` : un test échoue, car il connaît les heures d'origine. Remets 18.

**Exercice 2 : casser le tri.** Ouvre `src/app/features/teaching/services/activity-lines.ts`, ligne 29. Échange `a` et `b` dans cette ligne, puis lance les tests. Lis le nom de celui qui échoue. Remets la ligne comme avant.

**Réponses**

1. 8 h, avec une phrase qui dit que ces heures sont celles de Douala.
2. `SchoolClock` change l'heure toutes les 30 secondes, et `stateAt` recalcule l'état.
3. Pour servir à quatre écrans, et plus tard à autre chose que des séances.
4. Zéro est une vraie valeur. Ici, on ne sait pas : il faut le dire pour que quelqu'un complète.
5. À la fin. Sans total, on ne peut pas dire qu'elle est en retard.
6. Un étudiant ne peut pas être dans deux groupes, même un instant.
7. Aucune. Tout est enregistré, ou rien. On enlève le jour refusé, puis on renvoie.
8. Une activité supprimée n'apparaît plus dans l'app. Une séance annulée reste visible, barrée, avec son état.

## 6. Petit dictionnaire

- **Activité** : ce qu'on organise pour une ou plusieurs classes, par exemple un cours ou une visite.
- **Chevauchement** : deux séances en même temps pour la même personne ou la même classe.
- **Couloir** : la ligne d'une classe, quand on compare les classes.
- **Crédits** : un nombre porté par un module. Ceux d'une UE sont la somme de ceux de ses modules. Ils ne comptent pas dans le calcul des notes.
- **Fuseau horaire** : la région du monde dont les horloges montrent la même heure.
- **Intervenant** : la personne qui anime une séance.
- **Module** : ce qu'on enseigne. Il fait partie d'une UE.
- **Prosit** : un travail en groupe sur un problème à résoudre.
- **Séance** : un rendez-vous d'une activité, avec un jour et une heure.
- **setInterval** : refaire une action à intervalle régulier.
- **Signature** : la preuve de présence d'un étudiant.
- **Swipe** : glisser le doigt sur l'écran.
- **switchMap** : enchaîner une deuxième demande avec la réponse de la première.
- **UE** : une unité d'enseignement, c'est-à-dire un ensemble de modules.
