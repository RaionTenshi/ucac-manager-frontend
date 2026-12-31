# Ce que j'ai appris : les comptes, les rôles et les droits (ACC)

Ce fichier suit ceux du [module 1](../STR/LEARNED_CONCEPT.md) et du [module 2](../USR/LEARNED_CONCEPT.md). Les idées déjà vues (signal, service, mapper, garde, pagination, classe d'aide...) ne sont pas répétées : ici, seulement ce qui est nouveau. Si une phrase n'est pas claire, demande-moi : je corrigerai ce fichier.

## 1. Ce que fait ce module

Le module 1 a construit l'école. Le module 2 y a fait entrer des gens. Maintenant, on leur donne des **clés**.

- **Le compte** est la carte qui permet de passer la porte de l'app. Une personne peut exister dans l'école sans avoir de carte.
- **L'invitation** est la lettre qui dit : « Voici ta carte, choisis ton mot de passe ».
- **Le rôle** est un trousseau de clés avec un nom, comme « Pilote X2028 ». On le prête pendant un temps, puis on le reprend.
- **Le droit** est une seule clé : « voir les étudiants ». Sa **portée** dit quelles portes elle ouvre : une promotion, un département, toute l'école.

Les pages servent à voir qui peut entrer, à inviter des gens, à prêter ou reprendre un trousseau, et à choisir les clés de chaque trousseau.

**Le plus important :** l'app cache des boutons pour aider, mais c'est toujours le serveur qui décide.

## 2. Les concepts

### Les droits et les rôles

#### 1. Le rôle : un trousseau de clés

**C'est quoi ?** Le gardien ne donne pas trente clés une par une à chaque nouveau professeur. Il prépare un trousseau « professeur » et le prête. Un rôle est ce trousseau : une liste de droits avec un nom.

**Pourquoi on en a besoin ici ?** Il y a 95 droits. Les donner un par un à chaque personne serait long, et on se tromperait. Si le trousseau change, tous ceux qui le portent ont les nouvelles clés d'un coup.

**Où le trouver ?**
- `src/app/features/accounts/models/role.ts`, ligne 3 : la forme d'un rôle.
- `src/app/features/accounts/models/role-period.ts`, ligne 7 : un rôle prêté à quelqu'un, avec un début et une fin.
- `src/app/features/accounts/services/role-api.ts`, ligne 12 : lire et modifier les rôles.

**Le code expliqué :** (`src/app/features/accounts/models/role.ts`, à partir de la ligne 3)

```ts
export interface Role {
  readonly id: number;
  /** Écrit par l'école, en français seulement : montré tel quel dans les deux langues. */
  readonly name: string;
  /** Le rôle Administrateur : il a toujours tous les droits. */
  readonly allRights: boolean;
  readonly staffOnly: boolean;
  readonly deleted: boolean;
  /** Un droit n'y est qu'une fois : il ne peut pas viser deux promotions. */
  readonly grants: readonly Grant[];
}
```

- `name` : le nom écrit sur le trousseau.
- `allRights` : vrai seulement pour l'Administrateur, qui a toujours tout.
- `staffOnly` : seule une personne avec un contrat peut l'avoir.
- `deleted` : le rôle a quitté les listes, mais son histoire se lit encore.
- `grants` : les clés, chacune avec sa portée.

**Le piège à éviter :** croire que « supprimer » un rôle l'efface. La base garde tout : on doit pouvoir dire qui avait ce rôle l'an dernier.

#### 2. Ne pas donner plus que ce qu'on a

**C'est quoi ?** Si tu as la clé de la salle 12, tu ne peux pas en donner une qui ouvre toute l'école. Sinon, chacun pourrait se fabriquer un passe-partout.

**Pourquoi on en a besoin ici ?** Quelqu'un peut avoir le droit de régler les rôles sans être administrateur (règle ACC-13). L'app ferme les cases qu'il ne peut pas donner, et dit pourquoi, au lieu de le laisser se faire refuser à la fin.

**Où le trouver ?**
- `src/app/features/accounts/services/access-rights.ts`, ligne 32 : la règle pour un droit.
- `src/app/features/accounts/services/access-rights.ts`, ligne 44 : la règle pour un rôle entier.
- `src/app/features/accounts/services/access-rights.spec.ts`, ligne 43 : le test qui le prouve.

**Le code expliqué :** (`src/app/features/accounts/services/access-rights.ts`, à partir de la ligne 32)

```ts
mayGive(grant: Grant): boolean {
  return (
    this.administrator() ||
    (this.account.user()?.grants ?? []).some(
      (own) =>
        own.permission === grant.permission &&
        (own.scope === 'SCHOOL' ||
          (own.scope === grant.scope && own.targetId === grant.targetId)),
    )
  );
}
```

- Un administrateur peut tout donner : la réponse est vraie tout de suite.
- Sinon, `some` cherche dans mes droits : y en a-t-il **au moins un** qui convient ?
- Il convient si c'est le même droit, et si je l'ai pour toute l'école ou exactement pour la même cible.

**Le piège à éviter :** prendre cette règle pour une protection. Elle rend l'écran plus clair. La vraie protection est la même règle, vérifiée par le serveur.

#### 3. Une fonction donnée à un composant

**C'est quoi ?** Un enfant colorie un dessin. Il ne connaît pas les règles de la classe. La maîtresse lui dit : « Pour chaque crayon, demande-moi si tu peux ». On peut donner une question à poser, pas seulement une réponse.

**Pourquoi on en a besoin ici ?** Seules les pages ont le droit de parler aux services. Le composant qui montre les cases ne peut donc pas lire mes droits lui-même. La page lui donne une fonction, et il l'appelle pour chaque case.

**Où le trouver ?**
- `src/app/features/accounts/components/organisms/domain-rights/domain-rights.ts`, ligne 59 : la question reçue.
- `src/app/features/accounts/pages/role-rights/role-rights.ts`, ligne 129 : la réponse, écrite par la page.

**Le code expliqué :** (`src/app/features/accounts/pages/role-rights/role-rights.ts`, à partir de la ligne 129)

```ts
protected readonly mayGive = (grant: Grant): boolean => this.access.mayGive(grant);
```

- `(grant: Grant): boolean` : on reçoit un droit, on répond oui ou non.
- `=>` : ce qui suit est la réponse.
- La page passe la question au service `AccessRights`.

**Le piège à éviter :** écrire `[mayGive]="access.mayGive"` dans l'écran. La fonction serait détachée de son service et ne saurait plus où lire les droits.

#### 4. Le texte de secours

**C'est quoi ?** Un nouvel élève arrive et son nom n'est pas encore sur la liste. On ne fait pas comme s'il n'était pas là : on écrit son nom à la main.

**Pourquoi on en a besoin ici ?** Le backend peut ajouter un droit demain. L'app n'a pas encore de texte pour lui. Le cacher serait dangereux : l'administrateur ne verrait pas une clé qui existe.

**Où le trouver ?**
- `src/app/features/accounts/pipes/right-text-pipe.ts`, ligne 11 : choisir le texte.
- `src/app/features/accounts/models/right-texts.ts`, ligne 8 : les 95 textes connus.
- `src/app/features/accounts/services/right-reading.ts`, ligne 41 : les droits inconnus vont dans « Autres droits ».

**Le code expliqué :** (`src/app/features/accounts/pipes/right-text-pipe.ts`, à partir de la ligne 11)

```ts
transform(code: string, rights: readonly Right[] = []): string {
  const key = RIGHT_KEYS[code];
  return key
    ? this.transloco.translate<string>(key)
    : (rights.find((right) => right.code === code)?.description ?? code);
}
```

- On cherche la clé du texte pour ce code.
- Si elle existe, on montre notre texte, dans la bonne langue.
- Sinon, `??` prend le premier qui existe : le texte de l'API, puis le code lui-même.

**Le piège à éviter :** ignorer en silence ce qu'on ne connaît pas.

### Modifier sans rien casser

#### 5. Le brouillon

**C'est quoi ?** Pour un devoir, on écrit d'abord au brouillon. On raye, on change d'avis. La copie propre n'est rendue qu'à la fin.

**Pourquoi on en a besoin ici ?** Régler un rôle demande beaucoup de petits gestes. Si chaque case cochée partait au serveur, de vraies personnes auraient un rôle à moitié fait pendant plusieurs minutes.

**Où le trouver ?**
- `src/app/features/accounts/services/role-draft.ts`, ligne 23 : le brouillon.
- `src/app/features/accounts/pages/role-rights/role-rights.ts`, ligne 132 : un brouillon neuf à chaque lecture du rôle.
- `src/app/features/accounts/services/role-draft.ts`, ligne 38 : a-t-on changé quelque chose ?

**Le code expliqué :** (`src/app/features/accounts/services/role-draft.ts`, à partir de la ligne 52)

```ts
check(right: Right): void {
  const before = this.initial.find((grant) => grant.permission === right.code);
  const only = right.scopes.length === 1 ? (right.scopes[0] ?? null) : null;
  this.set(right.code, before ? choiceOf(before) : { scope: only, targetId: null });
}
```

- `before` : le rôle avait-il déjà ce droit ?
- `only` : s'il n'y a qu'une portée possible, on la prend.
- Un droit qu'on recoche retrouve sa portée d'avant. Un nouveau droit attend que tu choisisses.

**Le piège à éviter :** modifier directement la liste reçue du serveur. On ne saurait plus ce qui a changé, ni revenir en arrière.

#### 6. Comparer avant et après

**C'est quoi ?** Jeu des sept différences : on regarde les deux images, et on note ce qui est apparu, ce qui a disparu et ce qui a changé.

**Pourquoi on en a besoin ici ?** L'API remplace **toute** la liste des droits. Un oubli retirerait un droit à des dizaines de personnes. Avant d'enregistrer, la page montre donc les trois listes.

**Où le trouver ?**
- `src/app/features/accounts/services/role-draft.ts`, ligne 107 : trouver les différences.
- `src/app/features/accounts/components/organisms/changes-summary/changes-summary.ts`, ligne 17 : les montrer.

**Le code expliqué :** (`src/app/features/accounts/services/role-draft.ts`, à partir de la ligne 107)

```ts
export function changesBetween(before: readonly Grant[], after: readonly Grant[]): GrantChanges {
  const beforeOf = (code: string) => before.find((one) => one.permission === code);
  return {
    added: after.filter((one) => !beforeOf(one.permission)),
    removed: before.filter((one) => !after.some((other) => other.permission === one.permission)),
    changed: after.flatMap((to) => {
      const from = beforeOf(to.permission);
      return from && !sameGrant(from, to) ? [{ from, to }] : [];
    }),
  };
}
```

- `beforeOf` retrouve un droit dans l'ancienne liste.
- `added` : il est après, il n'était pas avant.
- `removed` : il était avant, il n'est plus après.
- `changed` : il est dans les deux, mais sa portée ou sa cible est différente.

**Le piège à éviter :** comparer deux objets avec `===`. Deux feuilles avec le même texte restent deux feuilles : il faut comparer ce qui est écrit dessus, comme le fait `sameGrant`.

#### 7. Relire avant d'écraser

**C'est quoi ?** Tu emportes une feuille de la classe pour la corriger. Pendant ce temps, un autre la corrige aussi. Si tu remets la tienne sans regarder, son travail disparaît.

**Pourquoi on en a besoin ici ?** Deux responsables peuvent régler le même rôle en même temps. L'API ne le voit pas : le dernier gagne. La page relit donc le rôle juste avant d'envoyer, et s'arrête s'il a changé.

**Où le trouver ?**
- `src/app/features/accounts/pages/role-rights/role-rights.ts`, ligne 330 : relire, puis envoyer.
- `src/app/features/accounts/services/role-draft.ts`, ligne 119 : est-ce toujours pareil ?
- `src/app/features/accounts/pages/role-rights/role-rights.spec.ts`, ligne 122 : le test.

**Le code expliqué :** (`src/app/features/accounts/pages/role-rights/role-rights.ts`, à partir de la ligne 337)

```ts
return this.api
  .role(id)
  .pipe(
    switchMap((latest) =>
      sameGrants(latest.grants, this.draft().initial)
        ? this.api.replaceGrants(id, grants)
        : of(null),
    ),
  );
```

- On relit le rôle.
- `switchMap` veut dire : « quand la réponse arrive, passe à l'action suivante ».
- Si les droits sont les mêmes qu'au début, on enregistre.
- Sinon, `of(null)` rend une réponse vide sans rien envoyer, et la page prévient.

**Le piège à éviter :** croire que le risque est nul. Entre la lecture et l'envoi, il reste un tout petit instant. Seul le serveur pourrait le fermer complètement.

#### 8. Copier en triant

**C'est quoi ?** Tu recopies la recette d'un gâteau pour une autre fête. Tu changes le nombre de personnes, et tu laisses l'ingrédient que le magasin ne vend plus.

**Pourquoi on en a besoin ici ?** Il y a un rôle « Pilote » par promotion. Reprendre les droits de l'un pour l'autre évite de tout recocher. Mais le serveur refuse les droits qui ne servent à rien : on les met de côté, et on le dit.

**Où le trouver ?**
- `src/app/features/accounts/services/grant-copy.ts`, ligne 20 : la copie.
- `src/app/features/accounts/components/organisms/copy-rights-form/copy-rights-form.ts`, ligne 25 : choisir le rôle et la promotion.

**Le code expliqué :** (`src/app/features/accounts/services/grant-copy.ts`, à partir de la ligne 26)

```ts
const wanted = role.grants.map((grant) =>
  grant.scope === 'PROMOTION' && promotionId !== null
    ? { ...grant, targetId: promotionId }
    : grant,
);
```

- `map` fabrique une nouvelle liste, sans toucher à l'ancienne.
- Un droit qui visait une promotion vise maintenant celle que tu as choisie.
- `{ ...grant, targetId: promotionId }` : la même chose, avec une seule case différente.

**Le piège à éviter :** laisser de côté sans prévenir. L'utilisateur croirait que tout a été copié.

### Envoyer beaucoup, sans risque

#### 9. L'envoi par paquets

**C'est quoi ?** Pour porter 120 livres, on ne prend pas tout dans les bras. On fait trois voyages. Après chaque voyage, on sait combien il en reste, et on peut s'arrêter.

**Pourquoi on en a besoin ici ?** L'API accepte 50 personnes par appel. Les paquets partent l'un après l'autre, l'avancement affiché est vrai, et « Arrêter » agit entre deux paquets.

**Où le trouver ?**
- `src/app/features/accounts/services/invitation-run.ts`, ligne 20 : l'envoi.
- `src/app/features/accounts/services/invitation-run.ts`, ligne 9 : la taille d'un paquet.
- `src/app/features/accounts/services/invitation-run.ts`, ligne 85 : demander l'arrêt.

**Le code expliqué :** (`src/app/features/accounts/services/invitation-run.ts`, à partir de la ligne 93)

```ts
while (this.remaining().length > 0 && !this.stopAsked() && this.problem() === null) {
  await this.sendBatch(this.remaining().slice(0, BATCH_SIZE));
}
```

- `while` : **tant que** c'est vrai, on recommence.
- On continue s'il reste des gens, si personne n'a demandé l'arrêt, et s'il n'y a pas de problème.
- `await` attend la fin d'un paquet avant le suivant.
- `slice(0, BATCH_SIZE)` prend les 50 premiers de ceux qui restent.

**Le piège à éviter :** envoyer tous les paquets en même temps. On ne pourrait plus arrêter, et le serveur serait débordé.

#### 10. « Je ne sais pas si c'est parti »

**C'est quoi ?** Tu postes une lettre, et la boîte tombe dans la rivière. La lettre est-elle partie avant ? Tu ne sais pas. En poster une deuxième pourrait en faire arriver deux.

**Pourquoi on en a besoin ici ?** Quand la réponse du serveur se perd, l'app range ces personnes à part. Elle ne les réinvite jamais toute seule (la règle « ne jamais renvoyer tout seul » du module 2). Elle demande de vérifier dans la liste des comptes.

**Où le trouver ?**
- `src/app/features/accounts/services/invitation-run.ts`, ligne 35 : ceux dont on ne sait rien.
- `src/app/features/accounts/services/invitation-run.ts`, ligne 48 : ceux pour qui rien n'a été tenté.
- `src/app/features/accounts/services/invitation-run.spec.ts`, ligne 81 : le test.

**Le code expliqué :** (`src/app/features/accounts/services/invitation-run.ts`, à partir de la ligne 111)

```ts
} catch (error) {
  const failure = toApiFailure(error);
  this.problem.set(failure);
  // Un refus écrit par le serveur veut dire que rien n'est parti. Sans réponse, ou s'il est tombé
  // en panne en chemin, on ne sait pas.
  if (failure.code === null || failure.code === 'INTERNAL_ERROR') {
    this.lost.update((all) => [...all, ...batch]);
  }
}
```

- `toApiFailure` transforme l'erreur en une forme connue (module 1).
- Un refus clair du serveur a un code : rien n'est parti, on pourra réessayer.
- Sans code, ou avec une panne du serveur, on ne sait pas : ces personnes vont dans `lost`.

**Le piège à éviter :** écrire « échec » quand on ne sait pas. L'utilisateur recommencerait, et la personne recevrait deux emails.

#### 11. Lire page après page (`expand`)

**C'est quoi ?** Tu lis un livre pour quelqu'un. En bas de la page, il est écrit « suite page 2 » : tu tournes. Quand il n'y a plus de suite, tu fermes le livre.

**Pourquoi on en a besoin ici ?** « Choisir toute la promotion » doit prendre tout le monde, même au-delà des 100 personnes d'une page.

**Où le trouver ?**
- `src/app/features/accounts/services/invitation-api.ts`, ligne 38 : lire toute la promotion.
- `src/app/features/accounts/services/account-apis.spec.ts`, ligne 111 : le test.

**Le code expliqué :** (`src/app/features/accounts/services/invitation-api.ts`, à partir de la ligne 45)

```ts
return read(0).pipe(
  expand(({ page, total }) => ((page + 1) * PAGE_SIZE < total ? read(page + 1) : EMPTY)),
  reduce<{ items: readonly Invitee[] }, readonly Invitee[]>(
    (all, { items }) => [...all, ...items],
    [],
  ),
);
```

- `read(0)` lit la première page.
- `expand` regarde la réponse : s'il reste des gens, il lit la page suivante. Sinon, `EMPTY` veut dire « c'est fini ».
- `reduce` colle toutes les pages dans une seule liste, donnée à la fin.

**Le piège à éviter :** oublier la condition d'arrêt. Le livre n'aurait pas de fin, et l'app demanderait des pages pour toujours.

#### 12. Se souvenir d'une page à l'autre

**C'est quoi ?** Au supermarché, ton panier te suit dans tous les rayons. Ce que tu as pris au premier rayon y est encore au dernier.

**Pourquoi on en a besoin ici ?** La liste montre 50 personnes. En tournant la page, les premières disparaissent de l'écran, mais elles doivent rester choisies.

**Où le trouver ?**
- `src/app/features/accounts/pages/invite/invite.ts`, ligne 116 : le panier.
- `src/app/features/accounts/pages/invite/invite.ts`, ligne 252 : enlever du panier.

**Le code expliqué :** (`src/app/features/accounts/pages/invite/invite.ts`, à partir de la ligne 246)

```ts
private add(people: readonly Invitee[]): void {
  this.chosen.update(
    (all) => new Map([...all, ...people.map((one) => [one.personId, one] as const)]),
  );
}
```

- `chosen` est une `Map` (module 2) : un tiroir par personne, avec son numéro sur l'étiquette.
- `update` reçoit l'ancien panier et rend un **nouveau** panier.
- `...all` recopie l'ancien, puis on ajoute les nouveaux. La même personne n'y est jamais deux fois.

**Le piège à éviter :** écrire `this.chosen().set(...)`. On glisserait quelque chose dans l'ancien panier sans que le signal le voie : l'écran ne bougerait pas.

#### 13. Prévenir avant de fermer l'onglet

**C'est quoi ?** Avant que tu sortes, quelqu'un demande : « Tu n'as rien oublié ? »

**Pourquoi on en a besoin ici ?** La question du module 2 marche quand on change de page **dans** l'app. Si on ferme l'onglet ou si on recharge, c'est le navigateur qui doit poser la question.

**Où le trouver ?**
- `src/app/features/accounts/pages/role-rights/role-rights.ts`, ligne 90 : écouter la fermeture.
- `src/app/features/accounts/pages/invite/invite.ts`, ligne 144 : la même chose pendant une invitation.

**Le code expliqué :** (`src/app/features/accounts/pages/role-rights/role-rights.ts`, à partir de la ligne 225)

```ts
protected warnBeforeReload(event: Event): void {
  if (this.hasSomethingToLose()) {
    event.preventDefault();
  }
}
```

- Le navigateur appelle cette fonction juste avant de fermer.
- S'il y a quelque chose à perdre, `preventDefault()` lui dit : « attends, pose la question ».

**Le piège à éviter :** vouloir écrire son propre texte. Le navigateur montre toujours le sien : c'est une protection contre les sites malhonnêtes.

### Le temps

#### 14. Le dernier jour compte en entier

**C'est quoi ?** « Tu peux garder le livre jusqu'à vendredi. » Tu l'as encore vendredi soir. Tu ne le rends pas vendredi à minuit passé d'une seconde.

**Pourquoi on en a besoin ici ?** L'utilisateur choisit un **jour**, mais l'API veut un **moment** (module 2). Un rôle « jusqu'au 30 juin » doit marcher le 30 juin au soir, et la page doit réafficher « 30 juin », pas « 1er juillet ».

**Où le trouver ?**
- `src/app/features/accounts/services/period-days.ts`, ligne 12 : du jour au moment.
- `src/app/features/accounts/services/period-days.ts`, ligne 21 : du moment au jour.
- `src/app/features/accounts/services/period-days.spec.ts`, ligne 9 : le test de minuit.

**Le code expliqué :** (`src/app/features/accounts/services/period-days.ts`, à partir de la ligne 12)

```ts
export function endOfDay(day: string): string {
  return new Date(`${day}T23:59:59`).toISOString();
}
```

- On colle l'heure 23:59:59 au jour choisi.
- Sans fuseau écrit, `new Date` prend celui de l'appareil.
- `toISOString()` l'écrit de la façon que tous les ordinateurs comprennent.

**Le piège à éviter :** envoyer seulement le jour. Il serait lu comme minuit, au **début** du jour : le rôle s'arrêterait un jour trop tôt.

### Des écrans pour beaucoup de choix

#### 15. L'accordéon

**C'est quoi ?** Une armoire avec des tiroirs. Chaque tiroir a une étiquette. On ouvre seulement celui qu'on veut.

**Pourquoi on en a besoin ici ?** 95 droits à la suite feraient une page sans fin sur un téléphone. Rangés par domaine et fermés, ils tiennent sur un écran, et chaque étiquette dit déjà « 3 sur 7 ».

**Où le trouver ?**
- `src/app/shared/ui/molecules/disclosure-section/disclosure-section.ts`, ligne 18 : un tiroir.
- `src/app/features/accounts/pages/role-rights/role-rights.html`, ligne 92 : les tiroirs de la page.

**Le code expliqué :** (`src/app/shared/ui/molecules/disclosure-section/disclosure-section.html`, à partir de la ligne 21)

```html
<div ngAccordionPanel #panel="ngAccordionPanel" [class.hidden]="!open()">
  <ng-template ngAccordionContent>
    <div class="border-t border-outline p-4"><ng-content /></div>
  </ng-template>
</div>
```

- `ngAccordionPanel` vient de `@angular/aria`, l'outil d'Angular qui gère le clavier et prévient les lecteurs d'écran.
- `[class.hidden]` cache le tiroir fermé.
- `ng-template` : le contenu n'est fabriqué qu'à la première ouverture. La page s'affiche donc plus vite.

**Le piège à éviter :** fabriquer son accordéon avec un `div` qu'on clique. Le clavier ne pourrait pas l'ouvrir.

#### 16. Le bouton radio déguisé

**C'est quoi ?** À la fête, un enfant porte un costume de lion. Dessous, c'est toujours lui : il répond quand on l'appelle.

**Pourquoi on en a besoin ici ?** La portée se choisit avec un dessin et un mot. Mais le clavier et les lecteurs d'écran connaissent bien le vrai bouton radio. On le garde donc, invisible, sous le dessin.

**Où le trouver ?**
- `src/app/shared/ui/molecules/icon-radios/icon-radios.ts`, ligne 22 : le composant.
- `src/app/shared/ui/molecules/icon-radios/icon-radios.html`, ligne 15 : le vrai bouton, sous le dessin.

**Le code expliqué :** (`src/app/shared/ui/molecules/icon-radios/icon-radios.html`, à partir de la ligne 14)

```html
<input
  type="radio"
  class="absolute inset-0 cursor-pointer opacity-0"
  [name]="name"
  [value]="option.value"
  [checked]="option.value === value()"
  [disabled]="option.disabled"
  (change)="choose.emit(option.value)"
/>
```

- `type="radio"` : un seul choix possible dans le groupe. Les flèches du clavier passent de l'un à l'autre.
- `opacity-0` le rend transparent, et `inset-0` l'étale sur tout le dessin : on peut toucher partout.
- `(change)` annonce le choix à celui qui utilise le composant.

**Le piège à éviter :** le cacher avec `hidden`. Il disparaîtrait aussi pour le clavier.

#### 17. La grille qui se plie

**C'est quoi ?** Pour comparer trois jouets, tu les poses côte à côte. Si la table est toute petite, tu les regardes un par un.

**Pourquoi on en a besoin ici ?** Sur un grand écran, on voit 2 à 4 rôles en colonnes. À 360 pixels, une seule colonne tient. Une liste en haut choisit laquelle.

**Où le trouver ?**
- `src/app/shared/ui/organisms/comparison-grid/comparison-grid.ts`, ligne 17 : la grille.
- `src/app/features/accounts/pages/role-list/role-list.ts`, ligne 157 : ce qu'on met dedans.

**Le code expliqué :** (`src/app/shared/ui/organisms/comparison-grid/comparison-grid.html`, à partir de la ligne 46)

```html
<td class="px-4 py-2" [class.max-md:hidden]="$index !== shownColumn()">
```

- Une case du tableau.
- `max-md:hidden` veut dire : cachée sur les petits écrans.
- Elle n'est cachée que si ce n'est pas la colonne choisie. Sur un grand écran, elles sont toutes là.

**Le piège à éviter :** faire deux tableaux, un pour chaque taille. Il faudrait corriger chaque erreur deux fois.

#### 18. La barre qui reste

**C'est quoi ?** Sur un cahier très long, un marque-page dépasse toujours : on n'a pas besoin d'aller à la fin pour le trouver.

**Pourquoi on en a besoin ici ?** Le bouton « Vérifier et enregistrer » serait tout en bas d'une longue page. `sticky` (« collant ») le garde visible pendant qu'on descend.

**Où le trouver ?**
- `src/app/shared/ui/molecules/action-bar/action-bar.ts`, ligne 14 : la barre.
- `src/app/features/accounts/pages/role-rights/role-rights.html`, ligne 121 : le réglage des droits.
- `src/app/features/accounts/pages/invite/invite.html`, ligne 141 : les personnes choisies.

**Le code expliqué :** (`src/app/shared/ui/molecules/action-bar/action-bar.html`, à partir de la ligne 1)

```html
<p class="min-w-0 grow basis-40 font-semibold tabular-nums" aria-live="polite">{{ message() }}</p>
<ng-content />
```

- `message()` dit où on en est : « Ajoutés : 2 ».
- `aria-live="polite"` : un lecteur d'écran lit le nouveau texte quand il change, sans couper la parole.
- `<ng-content />` est la place des boutons (module 1).

**Le piège à éviter :** utiliser `fixed`. La barre sortirait de la page et pourrait cacher la dernière ligne pour de bon.

### Tester

#### 19. La doublure

**C'est quoi ?** Au cinéma, un cascadeur remplace l'acteur pour la scène dangereuse. Dans un test, un faux objet remplace le vrai serveur.

**Pourquoi on en a besoin ici ?** On ne veut pas envoyer de vrais emails pour tester. La doublure répond ce qu'on lui demande : « tout va bien », « refusé », ou rien du tout.

**Où le trouver ?**
- `src/app/features/accounts/services/invitation-run.spec.ts`, ligne 31 : la doublure.
- `src/app/features/accounts/services/invitation-run.spec.ts`, ligne 100 : une panne jouée exprès.

**Le code expliqué :** (`src/app/features/accounts/services/invitation-run.spec.ts`, à partir de la ligne 101)

```ts
invite.mockReturnValueOnce(of([answer(1), answer(2, 'IDENTITY_PROVIDER_UNAVAILABLE')]));
const run = newRun();
await run.start(people(2), null);
expect(run.failure()?.message).toBe('Refusé.');
expect(run.remaining().map((one) => one.personId)).toEqual([2]);
```

- `mockReturnValueOnce` : la prochaine fois, réponds ceci. La personne 1 est invitée, la 2 tombe sur une panne.
- On lance l'envoi vers deux personnes.
- `expect` vérifie ensuite que l'app garde la personne 2 pour plus tard.

**Le piège à éviter :** une doublure trop gentille, qui dit toujours oui. Les pannes sont les cas les plus utiles à tester.

## 3. Le voyage d'une action

Suivons une vraie action : **inviter 120 personnes et leur donner un rôle**.

1. **La route.** L'utilisateur ouvre « Inviter ». La garde vérifie le droit d'inviter : `src/app/features/accounts/accounts.routes.ts`, ligne 20.
2. **La liste.** La page demande ceux qu'on peut inviter, 50 à la fois : `src/app/features/accounts/services/invitation-api.ts`, ligne 24. Ceux qui n'ont pas d'email sont dans l'autre liste, « À corriger ».
3. **Le choix.** Il choisit une promotion entière. Le service lit toutes les pages : `src/app/features/accounts/services/invitation-api.ts`, ligne 38. La page les met dans son panier : `src/app/features/accounts/pages/invite/invite.ts`, ligne 246.
4. **Le rôle.** À l'étape « Vérifier », la liste ne propose que les rôles qu'il peut donner : `src/app/features/accounts/services/access-rights.ts`, ligne 44.
5. **L'envoi.** Il appuie sur « Envoyer 120 invitations » : `src/app/features/accounts/pages/invite/invite.ts`, ligne 213. La page passe à l'étape 3 et confie le travail à `InvitationRun`.
6. **Les paquets.** 50, puis 50, puis 20 : `src/app/features/accounts/services/invitation-run.ts`, ligne 100.
7. **Le serveur.** Chaque paquet part par ici, avec deux minutes d'attente au plus : `src/app/features/accounts/services/invitation-api.ts`, ligne 61. Le serveur crée les comptes et demande à Keycloak d'envoyer les emails.
8. **La réponse.** Elle contient une ligne par personne. Le mapper la vérifie : `src/app/features/accounts/mappers/invitation-mapper.ts`, ligne 23.
9. **L'écran.** La barre avance : « 50 sur 120 ». À la fin, le résultat montre combien sont parties et qui il faut revoir : `src/app/features/accounts/components/organisms/invitation-report/invitation-report.ts`, ligne 18.
10. **Et après ?** La personne reçoit l'email et choisit son mot de passe chez Keycloak. Notre app ne voit jamais ce mot de passe.

## 4. La carte des fichiers

Un fichier `.spec.ts` contient des tests. Un fichier `.html` est l'écran du fichier `.ts` qui porte le même nom.

### À la racine et dans `public`

| Fichier | Rôle |
|---|---|
| `public/i18n/en.json` | Les textes en anglais, avec ceux des comptes et des 95 droits. |
| `public/i18n/fr.json` | Les textes en français, avec ceux des comptes et des 95 droits. |
| `public/icons.svg` | Les icônes. 21 dessins ajoutés. |

### `src`

| Fichier | Rôle |
|---|---|

### `src/app` et `src/app/shell`

| Fichier | Rôle |
|---|---|
| `app.routes.ts` | Les adresses de l'app. « /accounts » et « /roles » ajoutées. |
| `shell/shell.ts` | Le cadre de l'app. Le menu « Comptes et rôles » ajouté. |

### `src/app/core`

| Fichier | Rôle |
|---|---|
| `auth/mappers/current-user-mapper.ts` | Vérifie qui est connecté. La lecture d'un droit est partie dans son propre fichier. |
| `auth/models/permission.ts` | Les droits que l'app utilise. Ceux des comptes et des rôles ajoutés. |
| `school-structure/services/school-structure.spec.ts` | Teste `school-structure.ts`. |
| `school-structure/services/school-structure.ts` | Lit la structure de l'école. Les promotions de tous les départements ajoutées. |
| `accounts/mappers/account-mapper.ts` | Vérifie la réponse du serveur sur un compte. |
| `accounts/models/account-state-looks.ts` | Le texte, la couleur et le dessin de chaque état d'un compte. |
| `accounts/models/account.ts` | La forme d'un compte et ses quatre états. |
| `accounts/services/person-account.ts` | Lit le compte d'une personne, pour sa fiche. |
| `auth/mappers/grant-mapper.ts` | Vérifie un droit et sa portée. Sert à l'utilisateur et aux rôles. |
| `http/services/list-params.ts` | Écrit la page, la taille et les filtres d'une demande. Vient du module 2. |
| `people/mappers/name-reader.ts` | Lit le prénom et le nom dans une réponse. Sert à deux modules. |
| `routing/address-number.spec.ts` | Teste `address-number.ts`. |
| `routing/address-number.ts` | Lit un nombre dans l'adresse, et ignore ce qui est faux. |

### `src/app/features`

| Fichier | Rôle |
|---|---|
| `home/pages/home/home.html` | L'écran de `home.ts`. |
| `home/pages/home/home.ts` | L'accueil. Le raccourci « Comptes et rôles » ajouté. |
| `people/components/organisms/duplicate-notice/duplicate-notice.ts` | L'avis de doublon. Prend le nom complet à sa nouvelle place. |
| `people/components/organisms/end-parent-form/end-parent-form.ts` | Retirer un parent. Prend le nom complet à sa nouvelle place. |
| `people/components/organisms/family-view/family-view.ts` | La famille. Prend le nom complet à sa nouvelle place. |
| `people/components/organisms/person-picker/person-picker.ts` | Choisir une personne. Prend le nom complet à sa nouvelle place. |
| `people/components/organisms/record-header/record-header.ts` | Le haut d'une fiche. Prend le nom complet à sa nouvelle place. |
| `people/mappers/contract-mapper.ts` | Vérifie les contrats. Lit les noms avec l'outil commun. |
| `people/mappers/family-mapper.ts` | Vérifie la famille. Lit les noms avec l'outil commun. |
| `people/mappers/person-mapper.ts` | Vérifie une personne. Lit les noms avec l'outil commun. |
| `people/mappers/student-mapper.ts` | Vérifie un étudiant. Lit les noms avec l'outil commun. |
| `people/models/contract.ts` | La forme d'un contrat. Se sert du nom commun. |
| `people/models/family.ts` | La forme d'un lien de famille. Se sert du nom commun. |
| `people/models/incomplete-record.ts` | Un dossier à compléter. Se sert du nom commun. |
| `people/models/person.ts` | La forme d'une personne. Se sert du nom commun. |
| `people/models/student.ts` | La forme d'un étudiant. Se sert du nom commun. |
| `people/models/text-keys.ts` | Les textes des mots de l'API. La forme d'un état est devenue commune. |
| `people/pages/directory/directory.html` | L'écran de `directory.ts`. |
| `people/pages/directory/directory.ts` | L'annuaire. La part « Anciens » filtre maintenant la liste. |
| `people/pages/new-staff/new-staff.ts` | Nouveau membre du personnel. Prend le nom complet à sa nouvelle place. |
| `people/pages/new-student/new-student.ts` | Nouvel étudiant. Prend le nom complet à sa nouvelle place. |
| `people/pages/person-record/person-record.html` | L'écran de `person-record.ts`. |
| `people/pages/person-record/person-record.ts` | La fiche. Montre maintenant l'état du compte. |
| `people/pages/records-to-complete/records-to-complete.html` | L'écran de `records-to-complete.ts`. |
| `people/pages/records-to-complete/records-to-complete.ts` | Les dossiers à compléter. Se sert des outils communs. |
| `people/services/completion-api.ts` | Parle au serveur des dossiers. Se sert de la liste commune. |
| `people/services/contract-api.ts` | Parle au serveur des contrats. Se sert de la liste commune. |
| `people/services/directory-filters.spec.ts` | Teste `directory-filters.ts`. |
| `people/services/directory-filters.ts` | Les filtres de l'annuaire. « Présents » ou « anciens » ajouté. |
| `people/services/directory-rows.ts` | Les lignes de l'annuaire. Se sert du nom commun. |
| `people/services/person-api.ts` | Parle au serveur des personnes. Se sert de la liste commune. |
| `people/services/person-choice.ts` | Choisir quelqu'un. Se sert de la liste commune. |
| `people/services/student-api.ts` | Parle au serveur des étudiants. Se sert de la liste commune. |
| `accounts/accounts.routes.ts` | Les adresses des comptes, et qui peut les ouvrir. |
| `accounts/components/molecules/account-card/account-card.html` | L'écran de `account-card.ts`. |
| `accounts/components/molecules/account-card/account-card.ts` | Un compte en carte, sur téléphone. |
| `accounts/components/molecules/period-card/period-card.html` | L'écran de `period-card.ts`. |
| `accounts/components/molecules/period-card/period-card.ts` | Un rôle tenu pendant un temps : dates, état, raison d'un blocage. |
| `accounts/components/molecules/role-card/role-card.html` | L'écran de `role-card.ts`. |
| `accounts/components/molecules/role-card/role-card.ts` | Un rôle en carte : nombre de droits et portée la plus large. |
| `accounts/components/molecules/scope-tag/scope-tag.html` | L'écran de `scope-tag.ts`. |
| `accounts/components/molecules/scope-tag/scope-tag.ts` | Une portée : un dessin et un mot. |
| `accounts/components/organisms/account-header/account-header.html` | L'écran de `account-header.ts`. |
| `accounts/components/organisms/account-header/account-header.ts` | Le haut de la page d'un compte. |
| `accounts/components/organisms/changes-summary/changes-summary.html` | L'écran de `changes-summary.ts`. |
| `accounts/components/organisms/changes-summary/changes-summary.ts` | Ce qui est ajouté, changé et retiré dans un rôle. |
| `accounts/components/organisms/copy-rights-form/copy-rights-form.html` | L'écran de `copy-rights-form.ts`. |
| `accounts/components/organisms/copy-rights-form/copy-rights-form.ts` | Choisir le rôle dont on reprend les droits. |
| `accounts/components/organisms/deactivation-form/deactivation-form.html` | L'écran de `deactivation-form.ts`. |
| `accounts/components/organisms/deactivation-form/deactivation-form.ts` | Désactiver un compte, avec un motif. |
| `accounts/components/organisms/domain-rights/domain-rights.html` | L'écran de `domain-rights.ts`. |
| `accounts/components/organisms/domain-rights/domain-rights.ts` | Les cases et les portées d'un domaine. |
| `accounts/components/organisms/give-role-form/give-role-form.html` | L'écran de `give-role-form.ts`. |
| `accounts/components/organisms/give-role-form/give-role-form.ts` | Donner un rôle : lequel, et de quel jour à quel jour. |
| `accounts/components/organisms/invitation-report/invitation-report.html` | L'écran de `invitation-report.ts`. |
| `accounts/components/organisms/invitation-report/invitation-report.ts` | Le résultat d'un envoi d'invitations. |
| `accounts/components/organisms/invitee-list/invitee-list.html` | L'écran de `invitee-list.ts`. |
| `accounts/components/organisms/invitee-list/invitee-list.ts` | Les personnes à cocher, ou à corriger. |
| `accounts/components/organisms/rights-list/rights-list.html` | L'écran de `rights-list.ts`. |
| `accounts/components/organisms/rights-list/rights-list.ts` | Les droits d'un rôle, rangés par domaine. |
| `accounts/components/organisms/role-name-form/role-name-form.html` | L'écran de `role-name-form.ts`. |
| `accounts/components/organisms/role-name-form/role-name-form.ts` | Renommer un rôle. |
| `accounts/mappers/invitation-mapper.ts` | Vérifie les réponses sur les invitations. |
| `accounts/mappers/role-mapper.ts` | Vérifie les réponses sur les rôles, les droits et les périodes. |
| `accounts/models/invitation.ts` | Une personne à inviter, et la réponse pour elle. |
| `accounts/models/right-texts.ts` | Le texte de chaque droit, et les domaines avec leur dessin. |
| `accounts/models/role-period.ts` | Un rôle tenu pendant un temps. |
| `accounts/models/role.ts` | La forme d'un rôle et d'un droit. |
| `accounts/models/scope-looks.ts` | Le mot et le dessin de chaque portée. |
| `accounts/models/status-looks.ts` | Le texte, la couleur et le dessin des états d'un rôle et des emails à corriger. |
| `accounts/pages/account-detail/account-detail.html` | L'écran de `account-detail.ts`. |
| `accounts/pages/account-detail/account-detail.ts` | La page d'un compte : ses rôles, le désactiver, le réactiver. |
| `accounts/pages/account-list/account-list.html` | L'écran de `account-list.ts`. |
| `accounts/pages/account-list/account-list.ts` | La page « Comptes ». |
| `accounts/pages/invite/invite.html` | L'écran de `invite.ts`. |
| `accounts/pages/invite/invite.ts` | La page « Inviter », en trois étapes. |
| `accounts/pages/role-detail/role-detail.html` | L'écran de `role-detail.ts`. |
| `accounts/pages/role-detail/role-detail.spec.ts` | Teste `role-detail.ts`. |
| `accounts/pages/role-detail/role-detail.ts` | La page d'un rôle : ses droits et ceux qui l'ont eu. |
| `accounts/pages/role-list/role-list.html` | L'écran de `role-list.ts`. |
| `accounts/pages/role-list/role-list.ts` | La page « Rôles » : cartes, comparaison et rôles supprimés. |
| `accounts/pages/role-rights/role-rights.html` | L'écran de `role-rights.ts`. |
| `accounts/pages/role-rights/role-rights.spec.ts` | Teste `role-rights.ts`. |
| `accounts/pages/role-rights/role-rights.ts` | Créer un rôle, ou régler ses droits. |
| `accounts/pipes/right-text-pipe.ts` | Écrit un droit en mots simples. |
| `accounts/pipes/scope-text-pipe.ts` | Écrit une portée : « Promotion X2028 ». |
| `accounts/roles.routes.ts` | Les adresses des rôles, et qui peut les ouvrir. |
| `accounts/services/access-rights.spec.ts` | Teste `access-rights.ts`. |
| `accounts/services/access-rights.ts` | Ce que l'utilisateur peut faire et donner dans ce module. |
| `accounts/services/account-api.ts` | Parle au serveur des comptes et de leurs rôles. |
| `accounts/services/account-apis.spec.ts` | Teste les trois services qui parlent au serveur. |
| `accounts/services/account-filters.spec.ts` | Teste `account-filters.ts`. |
| `accounts/services/account-filters.ts` | Les filtres de la liste des comptes, dans l'adresse. |
| `accounts/services/grant-copy.spec.ts` | Teste `grant-copy.ts`. |
| `accounts/services/grant-copy.ts` | Prépare les droits repris d'un autre rôle. |
| `accounts/services/invitation-api.ts` | Parle au serveur des invitations. |
| `accounts/services/invitation-run.spec.ts` | Teste `invitation-run.ts`. |
| `accounts/services/invitation-run.ts` | Envoie les invitations par paquets de 50. |
| `accounts/services/period-days.spec.ts` | Teste `period-days.ts`. |
| `accounts/services/period-days.ts` | Passe d'un jour à un moment, et l'inverse. |
| `accounts/services/period-reading.spec.ts` | Teste `period-reading.ts`. |
| `accounts/services/period-reading.ts` | Un rôle est-il en cours ? L'avait-on cette année-là ? |
| `accounts/services/right-reading.spec.ts` | Teste `right-reading.ts`. |
| `accounts/services/right-reading.ts` | Un droit sert-il à quelque chose ? Range les droits par domaine. |
| `accounts/services/role-api.ts` | Parle au serveur des rôles et de leurs droits. |
| `accounts/services/role-draft.spec.ts` | Teste `role-draft.ts`. |
| `accounts/services/role-draft.ts` | Le brouillon des droits d'un rôle, et les différences. |
| `accounts/services/scope-targets.ts` | Les promotions, départements et sites qu'une portée peut viser. |

### `src/app/shared`

| Fichier | Rôle |
|---|---|
| `ui/atoms/icon/icon-names.ts` | Les noms des icônes. 21 ajoutés. |
| `ui/organisms/confirm-dialog/confirm-dialog.html` | L'écran de `confirm-dialog.ts`. |
| `ui/organisms/confirm-dialog/confirm-dialog.ts` | La question de confirmation. Son bouton n'est plus toujours rouge. |
| `ui/organisms/search-select/search-options.ts` | Cherche sans les accents. Cette partie sert maintenant ailleurs. |
| `models/person-name.ts` | Un prénom et un nom, qui peuvent manquer. |
| `models/status-look.ts` | La forme d'un état à montrer : texte, couleur, dessin. |
| `pipes/full-name-of.ts` | Écrit un nom complet, même s'il manque un morceau. Vient du module 2. |
| `pipes/full-name-pipe.ts` | Le même, dans un écran. Vient du module 2. |
| `ui/molecules/action-bar/action-bar.html` | L'écran de `action-bar.ts`. |
| `ui/molecules/action-bar/action-bar.ts` | Une barre qui reste visible en bas de la page. |
| `ui/molecules/disclosure-section/disclosure-section.html` | L'écran de `disclosure-section.ts`. |
| `ui/molecules/disclosure-section/disclosure-section.ts` | Une partie qu'on ouvre et qu'on ferme. |
| `ui/molecules/icon-radios/icon-radios.html` | L'écran de `icon-radios.ts`. |
| `ui/molecules/icon-radios/icon-radios.ts` | Un choix parmi plusieurs, avec des dessins. |
| `ui/organisms/comparison-grid/comparison-grid.html` | L'écran de `comparison-grid.ts`. |
| `ui/organisms/comparison-grid/comparison-grid.ts` | Compare quelques éléments, ligne par ligne. |
| `ui/organisms/comparison-grid/comparison.ts` | La forme de ce que la grille compare. |

## 5. Vérifie que tu as compris

**Questions**

1. Quelle est la différence entre un droit, une portée et un rôle ?
2. Pourquoi les cases cochées ne partent-elles pas tout de suite au serveur ?
3. Le réseau coupe pendant un paquet de 50 invitations. Que fait l'app de ces 50 personnes ?
4. Pourquoi la page relit-elle le rôle juste avant d'enregistrer ?
5. Un rôle va « jusqu'au 30 juin ». Quelle heure l'app envoie-t-elle ?
6. Le backend ajoute un droit que l'app ne connaît pas. Que voit l'administrateur ?
7. Quelqu'un modifie l'app dans son navigateur pour faire apparaître un bouton interdit. Est-ce grave ?
8. Pourquoi garder un vrai bouton radio sous le dessin ?

**Exercice 1 : changer la taille d'un paquet.** Ouvre `src/app/features/accounts/services/invitation-run.ts`, ligne 9. Mets 60 à la place de 50 et lance `npx ng test --watch=false`. Lis le nom des tests qui échouent. Remets 50 : au-delà, le vrai serveur refuserait.

**Exercice 2 : comparer jusqu'à trois rôles.** Dans `src/app/features/accounts/pages/role-list/role-list.ts`, ligne 39, mets 3 à la place de 4. Ouvre « Rôles », puis « Comparer », et essaie d'en choisir quatre. Remets 4.

**Réponses**

1. Un droit est une clé. La portée dit quelles portes elle ouvre. Un rôle est un trousseau de clés avec un nom.
2. De vraies personnes portent ce rôle. Elles auraient un rôle à moitié réglé pendant ce temps.
3. Elle les range dans « Sans réponse du serveur » et demande de vérifier. Elle ne les réinvite pas toute seule.
4. Pour ne pas effacer le travail de quelqu'un qui l'aurait changé pendant ce temps.
5. 23:59:59, pour que le rôle marche encore toute la journée du 30.
6. Le texte donné par l'API, ou le code du droit, dans « Autres droits ». Il n'est jamais caché.
7. Non. Le serveur vérifie chaque demande et refusera.
8. Pour que le clavier et les lecteurs d'écran marchent sans rien réinventer.

## 6. Petit dictionnaire

- **Accordéon** : des parties qu'on ouvre et qu'on ferme.
- **Compte** : ce qui permet à une personne de se connecter.
- **Doublure** (*mock*) : un faux objet qui remplace le vrai dans un test.
- **Droit** : la permission de faire une seule chose.
- **expand** : lire la suite tant qu'il y en a une.
- **Invitation** : l'email qui permet de choisir son mot de passe.
- **Paquet** (*batch*) : un petit groupe envoyé en une fois.
- **Période** : le temps pendant lequel quelqu'un a un rôle.
- **Portée** : jusqu'où va un droit.
- **reduce** : réunir beaucoup de morceaux en un seul.
- **Rôle** : une liste de droits avec un nom.
- **sticky** : qui reste visible quand on fait défiler la page.
- **switchMap** : quand une réponse arrive, passer à la demande suivante.
- **Titulaire** : la personne qui a un rôle.
