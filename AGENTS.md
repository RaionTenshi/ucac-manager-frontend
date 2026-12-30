# AGENTS.md

Mandatory rules for every AI agent working in this frontend codebase: the UCAC-ICAM school management app.
**Stack:** Angular 22, TypeScript (strict), Tailwind CSS v4 and plain CSS (no SCSS), PWA with push notifications, French and English.
**Backend:** a separate Spring Boot API. Keycloak handles login.

MUST, NEVER and ALWAYS are absolute. If you cannot complete a task without breaking a rule, stop and ask. Never break one silently.

## Language: the developer only speaks French

**This rule is absolute.** `AGENTS.md`, `DESIGN_GUIDE.md` and `PROJECT_SPECIFICATION.md` are in English, but the developer you work with does not read English. He did not write these documents and may not know what they say.

**Always in French:**
- every message to the developer: questions, answers, explanations, warnings, progress and final summaries;
- every `Plan.md`, including its headings and tables;
- every `LEARNED_CONCEPT.md`;
- comments in the code.

**Always in English:** names in the code (files, classes, variables, functions, translation keys).

- Use simple, correct French with its accents and short sentences. Keep a technical term in English when French developers use it, and explain it in a few words the first time: "un *signal* (une valeur que l'écran surveille)".
- Never answer "see `AGENTS.md`" or quote an English rule alone. Explain in French what the rule asks and why. Keep identifiers such as `PRS-04`, followed by their meaning in French.
- When an error message or a documentation page is in English, explain it in French.
- Ask questions he can answer: the context in one sentence, the choices, what each one changes, and the one you recommend.
- These rules apply even if this file, the code or a tool's output is in English. Switch language only if the developer asks.

## 1. Before you write any code

1. **Read `PROJECT_SPECIFICATION.md`.** It defines *what* to build. This file defines *how* to build it.
2. **Read the API before planning any data.** `openapi.json` is the only source for endpoints, parameters, fields and error codes. If something is not in it, it does not exist: ask. The backend `README.md` says how to start the backend and connect to it, and Swagger (<http://localhost:8082>) lets you try each call.
3. **Search for what already exists** in `shared/ui`, `core` and the current feature. Reuse it or extend it before creating anything.
4. **Never invent** requirements, API endpoints, field names, roles or business rules. If the specification is silent or ambiguous, ask.
5. **Check the Angular 22 docs** (<https://angular.dev>) when unsure of an API. Do not rely on memory: much Angular code online predates signals and is forbidden here.

**When instructions conflict:** a direct instruction from the developer wins, then this file for *how*, and the specification for *what*. If two of them contradict each other, point it out before coding.

**When trade-offs are needed:** 1) security and reliability, 2) UI/UX and accessibility, 3) maintainability and reuse, 4) speed of delivery.

### Write a `Plan.md` before each module

Before writing any code for a module of the specification (STR, USR, ACC, YEA, PRG, PRS, EVA, DOC, FIN, EQP, NOT, AUD), write `plans/<MODULE>/Plan.md`, for example `plans/PRS/Plan.md`. **Then stop and wait for the developer's approval.** The plan is how the developer checks that nothing is missing, misunderstood or invented.

The plan contains, in this order:

1. **Summary:** what the module does and for whom, in five lines at most.
2. **Requirements:** a table of **every** requirement identifier of the module, with the page or service that covers it and the test that proves it. A requirement that is not covered is listed with the reason. A requirement handled only by the backend is marked as such.
3. **Pages:** one entry per page, with:
   - its name, route, the roles that see it, and the permission and scope needed;
   - the question it answers for the user, and its main action;
   - its design source: the screenshot file, or "new";
   - its hero and other components from `DESIGN_GUIDE.md`, and any change made to an existing design;
   - its layout on a phone, then on a large screen;
   - its loading, empty, error, refused and offline states.
4. **Navigation:** how users reach each page and move between them.
5. **Components:** those reused, those extended, and the new ones with their atomic level and folder.
6. **Data:** the models and the API endpoints needed. Look each one up in `openapi.json` and mark it as existing or missing. Never invent a missing one: list it as a question for the backend.
7. **Rules and edge cases:** what the app must refuse, what gets locked and when, and the "Done when" situations of the module.
8. **Notifications:** the events of the module, who receives them, and the page each one opens.
9. **Assumptions and open points:** the related items of sections 10 and 11 of the specification (A1, O1...), and what the plan does about each.
10. **Out of scope:** what the plan deliberately leaves out.
11. **Order of work:** small steps, each one working and reviewable on its own.
12. **Questions for the developer:** everything that needs a decision, with a recommended answer.

- Keep it short and concrete: tables and lists, no code, no general advice.
- If something changes during the work, update the plan first and point out the change. A new page or a dropped requirement needs approval again.
- Mark each step as done when it is finished.
- A small fix or a change inside an approved page needs no new plan.

**Write the plan in French.** Use these headings: Résumé, Exigences, Pages, Navigation, Composants, Données, Règles et cas particuliers, Notifications, Hypothèses et points ouverts, Hors périmètre, Ordre de travail, Questions pour le développeur. Next to each requirement identifier, say in French what it asks, because the developer cannot check it against the English specification.

### Read `DESIGN_GUIDE.md` before any interface work

It defines the visual style, the components to use for each module and how to use the existing screenshots in `design/screenshots/`. A page made only of text, a plain table and basic charts is not acceptable.

## 2. Non-negotiables

- NEVER write template code in TypeScript. No inline `template`, no HTML strings. Always `templateUrl`. (Only exception: test hosts, section 12.)
- NEVER write styles in TypeScript. No inline `styles`. Style with Tailwind in the HTML; use a component `.css` file only when section 6 allows it.
- NEVER mix concerns. Models, services, mappers, guards, interceptors and components never share a file.
- NEVER hardcode a color, font, radius or shadow. Use a design token (section 6).
- NEVER choose, create or vary a color yourself. Use only the color table of section 6.
- NEVER duplicate UI. If a component does nearly what you need, extend it.
- NEVER store tokens or personal data in `localStorage`, `sessionStorage` or IndexedDB.
- NEVER use `any`, `@ts-ignore`, or disable a lint rule or test to make an error go away.
- NEVER add a dependency, or change the architecture or the auth flow, without the developer's approval.
- NEVER change Git state: no commit, push, branch, merge, rebase, stash, reset or discard. The developer does it. Reading (`status`, `diff`, `log`) is fine.
- NEVER put secrets in the code. Everything shipped to the browser is public, including environment files.

## 3. Architecture: Core, Shared, Features

```text
src/
├── main.ts
├── styles.css                   # Tailwind entry point: imports only
├── styles/
│   └── tokens.css               # ALL design tokens (@theme)
└── app/
    ├── app.ts / app.html / app.config.ts / app.routes.ts
    ├── core/                    # app-wide, one instance, no UI
    │   ├── auth/                # {guards,interceptors,services,models}/
    │   ├── http/                # {interceptors,services,models}/
    │   ├── i18n/                # {services,models}/
    │   ├── notifications/       # {services,models}/
    │   └── config/
    ├── shared/                  # reusable, knows nothing about the business
    │   ├── ui/
    │   │   ├── atoms/
    │   │   ├── molecules/
    │   │   ├── organisms/
    │   │   └── templates/
    │   ├── directives/
    │   ├── pipes/
    │   └── models/
    └── features/
        └── students/            # example feature
            ├── students.routes.ts
            ├── pages/           # routed components
            ├── components/      # {molecules,organisms}/ specific to this feature
            ├── services/
            ├── mappers/         # API shape -> app model
            └── models/
```

Translations live in `public/i18n/fr.json` and `public/i18n/en.json`.

Create a folder only when it has a file to hold. Each component has its own folder.

**Group by feature first, then by concern inside the feature.** Never create app-wide `components/`, `services/` or `models/` folders.

### Import rules

| From | May import | Must never import |
|---|---|---|
| `core` | `core`, `shared/models` | `features`, `shared/ui` |
| `shared` | `shared` | `core`, `features` |
| `features/x` | `core`, `shared`, itself | any other feature |
| app shell (`app.ts`, config, routes) | everything; features only through lazy routes | - |

- **The home page combines several features, but no feature may import another one.** `features/home` holds the page and arranges it. It calls the API through its own `home-api.ts`, with only the calls that it needs, and never through the service of another feature. The components that it shares with another feature, such as the gauge, the day ribbon or the next-up panel, are generic ones of `shared/ui`. The logged-in user and their permissions come from `core/auth`.
- If two features need the same thing, move it to `shared` (generic UI) or `core` (app-wide logic).
- Cross layers with the aliases `@core/*`, `@shared/*`, `@features/*`. Use relative paths inside a feature.
- No `index.ts` barrel files. Import from the real file.
- Lazy-load every feature from `app.routes.ts` with `loadChildren` or `loadComponent`.

### Naming

- Kebab-case file names that match the class inside: `StudentList` → `student-list.ts`, `.html`, `.spec.ts`, and `.css` if needed.
- One concept per file.
- Current Angular style has **no** `.component` or `.service` suffix. Name the role instead: `StudentApi` in `student-api.ts`, `authGuard` in `auth-guard.ts`, `authInterceptor` in `auth-interceptor.ts`.
- No vague names: `utils`, `helpers`, `common`, `data`, `manager`.
- Selectors use the `app` prefix: `app-student-card`, `[appTooltip]`.

## 4. Atomic design

| Level | What it is | Where | Examples |
|---|---|---|---|
| **Atom** | One indivisible element | `shared/ui/atoms` | button, input, badge, icon, spinner |
| **Molecule** | A few atoms with one purpose | `shared/ui/molecules` or the feature | form field, search bar |
| **Organism** | A distinct section of a screen | `shared/ui/organisms` or the feature | navbar, data table, filter panel |
| **Template** | Page layout with content slots, no data | `shared/ui/templates` | list layout, form layout, auth layout |
| **Page** | A template filled with real data | `features/*/pages` | student list page |

- A component imports only from **lower** levels, never the same level or above. Use content projection (`<ng-content>`) to combine peers.
- **Only pages** (and the app shell, for app-wide concerns such as the offline and update banners) inject services and load data. Everything below receives `input()` and emits `output()`.
- Nothing in `shared/ui` may inject a service from `core` or a feature, call HTTP, or mention a business term.
- Every page uses a layout from `shared/ui/templates`. Never lay out a page from scratch.
- Never use a raw styled `<button>`, `<input>`, `<select>` or `<table>` in a page. Use the shared component; create it first if missing.
- Business-specific molecules and organisms stay in the feature. Once a second feature needs one, make it generic and move it to `shared/ui`.
- Extend with a typed variant (`variant="danger"`), not with a copy or a pile of boolean inputs.

Atoms keep native semantics by enhancing the real element:

```ts
// shared/ui/atoms/button/button.ts
@Component({
  selector: 'button[appButton]',
  templateUrl: './button.html',
  host: {
    class: 'inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 font-regular disabled:opacity-60',
    '[class]': 'variantClasses()',
    '[disabled]': 'disabled() || loading()',
    '[attr.aria-busy]': 'loading()',
  },
})
export class Button {
  readonly variant = input<ButtonVariant>('primary');
  readonly loading = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly variantClasses = computed(() => BUTTON_VARIANT_CLASSES[this.variant()]);
}
```

```html
<!-- shared/ui/atoms/button/button.html -->
@if (loading()) {
  <span
    class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
    aria-hidden="true"
  ></span>
}
<ng-content />
```

```ts
// shared/ui/atoms/button/button.variants.ts
export type ButtonVariant = 'primary' | 'outline' | 'danger';

export const BUTTON_VARIANT_CLASSES: Readonly<Record<ButtonVariant, string>> = {
  primary: 'bg-primary text-on-primary',
  outline: 'border border-primary bg-surface text-primary',
  danger: 'bg-danger text-on-danger',
};
```

Host classes and variant maps are the only Tailwind classes allowed in TypeScript.

## 5. Angular 22

| Use | Never use |
|---|---|
| Standalone components | `NgModule`, `standalone: true` (already the default) |
| Default `OnPush`, zoneless | `ChangeDetectionStrategy.Eager`, explicit `OnPush`, `zone.js` |
| `input()`, `output()`, `model()`, `viewChild()` | `@Input`, `@Output`, `@ViewChild` |
| `inject()` | Constructor injection |
| `@Service()` for singletons | `@Injectable({ providedIn: 'root' })` |
| `host: {}` | `@HostBinding`, `@HostListener` |
| `@if`, `@for`, `@switch`, `@defer` | `*ngIf`, `*ngFor`, `*ngSwitch` |
| `[class.x]`, `[style.x]` | `ngClass`, `ngStyle` |
| Signal Forms (`@angular/forms/signals`) | Template-driven forms; Reactive Forms in new code |
| Importing exactly what the template uses | `CommonModule` |
| Functional guards and interceptors | Class-based ones |
| `NgOptimizedImage` for static images | Plain `<img src>` for them |

**Class structure**
- Order: injected dependencies, inputs, outputs, queries, state, computed values, methods.
- `readonly` on anything Angular initializes, `protected` for members only the template uses, `private` for the rest.
- Name handlers after the action: `saveStudent()`, not `handleClick()`.
- Keep lifecycle hooks short; they call well-named methods. Implement the interface (`OnInit`).

**State**
- `signal()` for state, `computed()` for derived state, `linkedSignal()` for derived state the user can override.
- Services expose state with `asReadonly()`. Only the owner changes it. Update immutably with `set` or `update`.
- `effect()` is only for syncing with something outside Angular, such as a browser API. Never use it to copy one signal into another.
- Use RxJS for real event streams only, and end subscriptions with `takeUntilDestroyed()`.
- Put state that must survive a refresh or be shareable (filters, page, tab) in the URL.

**Templates**
- No business logic. Anything beyond a simple condition becomes a `computed()`.
- `@for` tracks a stable ID, never `$index` for data that can change, and has an `@empty` block.
- Use `@defer` for heavy content below the fold.

### Data access

- **The API has no DELETE.** The database keeps everything (`GEN-01`): use the archive, cancel or end endpoint of the item. Never write `http.delete`.
- **For the user, archiving is deleting.** The button says "Delete" ("Supprimer" in French) and calls the archive endpoint. Never show the word "archive" to the user. Once the server confirms, the item disappears from lists, searches, choices and counts, with a message such as "Building deleted". Only the history pages required by the specification still show it, marked "Deleted".
- The confirmation says "This item will no longer appear in the app". Never write that the data is permanently erased, because the database keeps it.
- Cancelling and ending are not deleting. Where the specification says "cancel" or "end" (a session, an expense, a contract), the button uses that word and the item stays visible with its status.
- Lists come page by page: `page` starts at 0, `size` is 100 at most, `total` counts every line.
- Components NEVER use `HttpClient` or `httpResource` directly. Go through the feature's `*-api.ts` service.
- Reads use `httpResource`. Writes use `HttpClient`, never a resource.
- API responses are untrusted: validate them and map DTO to model in `mappers/`. DTOs never reach a component.

```ts
// features/students/services/student-api.ts
@Service()
export class StudentApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /** Call from an injection context, such as a page's field initializer. */
  studentsResource(search: () => string): HttpResourceRef<readonly Student[] | undefined> {
    return httpResource(
      () => ({ url: `${this.baseUrl}/students`, params: { query: search() } }),
      { parse: parseStudents }, // validates and maps: mappers/student-mapper.ts
    );
  }

  /** There is no DELETE in our API: things are archived or cancelled. */
  leaveSchool(id: number, departure: Departure): Observable<void> {
    return this.http
      .post(`${this.baseUrl}/students/${id}/departure`, toDepartureDto(departure))
      .pipe(map(() => undefined));
  }
}
```

Reading `value()` on a failed resource **throws**. Always check `hasValue()` first:

```html
@if (students.hasValue()) {
  <app-student-table [students]="students.value()" />
} @else if (students.error()) {
  <app-error-state (retry)="students.reload()" />
} @else {
  <app-table-skeleton />
}
```

### TypeScript

- Keep strict mode and `noUncheckedIndexedAccess` on. Use `unknown` and narrow it; avoid `as` casts and non-null `!`.
- `interface` for object shapes, string-literal unions instead of `enum`, `readonly` by default.
- Explicit return types on public service methods. Let obvious types be inferred.
- Small, pure functions and early returns. No magic values, dead code or `console.log`.
- Comments explain *why*, not *what*.

## 6. Styling

### Design tokens are the single source of truth

All tokens live in `src/styles/tokens.css`. Changing one there must change the whole app.

```css
/* src/styles.css */
@import 'tailwindcss';
@import '@fontsource/lora/latin-600.css';
@import '@fontsource/lora/latin-700.css';
@import '@fontsource/crimson-text/latin-400.css';
@import '@fontsource/crimson-text/latin-600.css';
@import './styles/tokens.css';
```

```css
/* src/styles/tokens.css */
@theme static {
  --color-*: initial; /* removes Tailwind's default palette */
  --font-*: initial;

  /* 1. Brand: fixed values, chosen by the developer */
  --color-primary: #6d0000;
  --color-secondary: #270600;
  --color-tertiary: #9d0000;
  --color-grey: #858585;
  --color-background: #f9f9f9;
  --color-white: #ffffff;
  --color-black: #000000;

  /* 2. Roles: what components use; dark mode will override these */
  --color-surface: var(--color-white); /* cards, dialogs, inputs */
  --color-content: var(--color-black);
  --color-content-muted: #666666;
  --color-outline: var(--color-grey);
  --color-on-primary: var(--color-white);
  --color-on-secondary: var(--color-white);
  --color-on-tertiary: var(--color-white);
  --color-success: #1b6e3c;
  --color-on-success: var(--color-white);
  --color-warning: #8a5300;
  --color-on-warning: var(--color-white);
  --color-danger: #b3123c;
  --color-on-danger: var(--color-white);
  --color-transparent: transparent;
  --color-current: currentColor;

  --font-title: 'Lora', serif;
  --font-regular: 'Crimson Text', serif;

  --radius-control: 0.5rem;

  /* 3. Shared animations: gives the class `animate-fade-in` */
  --animate-fade-in: fade-in 0.2s ease-out;
  @keyframes fade-in {
    from {
      opacity: 0;
    }
  }
}
```

- Each token gives a utility (`bg-primary`) and a variable (`var(--color-primary)`).
- **Dark mode comes later, so prepare for it now.** Components use `background`, `surface`, `content`, `content-muted`, `outline`, the brand roles and their `on-*` pairs. NEVER use `white`, `black` or `grey` in a component, and do not write `dark:` classes. Dark mode must be possible by editing `tokens.css` alone.
- The default palette is removed on purpose: `bg-blue-500` generates **no CSS and no error**. Do not restore it.
- Check `tokens.css` before adding a token. Add one only for a new role, never for a single screen. Never change a brand value without approval.

**How to use the brand**
- `font-title` for headings, `font-regular` for everything else. Body text is at least 16 px.
- Never use `grey` as the color of normal text: it is too light to read. Use `text-content-muted` for secondary text.
- The brand is red, so red alone does not signal an error. Every error or destructive action also has an icon and explicit words.
- Fonts are served from the app through `@fontsource`, never from Google's servers, so they work offline.

### Which color goes where

**This table is the complete list. Do not choose a color: look up the element and copy its classes.** If an element is missing from the table, use `bg-surface` with `text-content`, and ask if that is not enough.

| Element | Classes |
|---|---|
| Page background | `bg-background text-content` |
| Card, dialog, menu, input | `bg-surface text-content` |
| Main button | `bg-primary text-on-primary` |
| Any other button | `border border-primary bg-surface text-primary` |
| Delete button | `bg-danger text-on-danger` |
| Page title, link, selected item | `text-primary` |
| Normal text | `text-content` |
| Secondary text | `text-content-muted` |
| Border, separator | `border-outline` |
| Dark panel, one per page at most | `bg-primary text-on-primary` |
| Status | `text-success`, `text-warning`, `text-danger`, `text-info` or `text-content-muted`, on `bg-surface` |

- Inside the dark panel, all text is `text-on-primary` and every button uses the `outline` variant, so it stays visible.
- `secondary` is used only where a screenshot shows it. `tertiary` is used only for the current-time line and in graphs.
- **NEVER create a variation of a color** on a button, background, card, input, border or text: no lighter, darker or tinted version, no opacity (`bg-primary/10`), no gradient, no `color-mix()`.
- A button keeps its color on hover and when pressed. Show hover with `hover:shadow-raised`. The only opacity allowed is `disabled:opacity-60`, already in the button component.
- **Variations exist only inside graphs and decorative visuals** (charts, gauges, heatmaps, drawings, loading skeletons), through the `chart`, `heat` and `track` tokens of `DESIGN_GUIDE.md`. Never use these tokens anywhere else.
- If a screenshot shows a color that is not in this table, do not copy it. Use the classes of the table and mention it in the `Plan.md`.

### Tailwind first

- Use Tailwind for layout, spacing, type, color, states and breakpoints.
- No arbitrary values (`bg-[#1a2b3c]`, `p-[13px]`) and no inline `style`. Runtime values such as a progress width may use `[style.x]`.
- Write full class names. `'bg-' + color` is never detected by Tailwind; use a typed map.
- **Phones first, for every user and every page.** Base classes target a 360 px screen, then `sm:`, `md:`, `lg:` improve larger ones. No page may be desktop only: wide tables become cards or scroll inside their own container.
- When the same classes repeat, make a component. Do not use `@apply`.

### Plain CSS only when Tailwind is not enough

- Follow the Tailwind docs. SCSS, Sass and Less are forbidden in this project.
- An animation used in several places goes in `tokens.css` as an `--animate-*` token.
- A component `.css` file is allowed only for a one-off complex animation, complex selectors, or styling that would make the template hard to read. Use native CSS nesting and `var(--color-primary)`.
- NEVER use `@apply`, `::ng-deep`, `!important`, ID selectors, or nesting deeper than 3 levels. Delete empty CSS files.

## 7. UI/UX and accessibility

No page may look like it came from another website.

- **Every data view handles all states:** loading, empty, error with a retry, and success. Offline too, where it applies.
- **Every action gives feedback:** disable and show progress while running, then confirm the result.
- Destructive actions need a confirmation that names what will be affected, or an undo.
- Forms: visible labels, errors next to the field in plain language, and input kept after a failure.
- Prefer skeletons to spinners for content, and reserve space so the layout does not jump.
- Same action, same word, same icon, same place on every page.

### French and English

- Users switch language instantly, without a reload, through Transloco (`@jsverse/transloco`).
- NEVER hardcode visible text, including `aria-label`, placeholders, page titles and error messages: `{{ 'students.list.title' | transloco }}`.
- Add every key to `fr.json` **and** `en.json` in the same change. Group keys by feature. Never build a key or a sentence by concatenation; use parameters.
- Components in `shared/ui` receive text already translated, through inputs or content projection.
- Angular's `date` and `number` pipes do not follow a language change by themselves. Format through the shared pipes, which use the active language, never through a fixed locale.
- An interceptor sends `Accept-Language: fr` or `en`, the active language, with **every** call to our API. The backend writes its messages in that language. After a switch, save the choice with `PUT /me/language`, which also sets the language of the notifications, and reload the texts that came from the API.
- Update `<html lang>` on every switch. Layouts must hold with French text, which is often longer.

### Accessibility

**WCAG 2.2 AA is the minimum.**

- Use semantic HTML first; ARIA only when HTML is not enough.
- Everything works by keyboard, with a visible focus ring and correct focus after dialogs and navigation.
- Build complex widgets (menu, tabs, combobox, listbox) on `@angular/aria`, and dialogs on native `<dialog>` or the Angular CDK. Never hand-roll them.
- Never convey meaning by color alone. Touch targets are at least 44 × 44 px.
- Respect `prefers-reduced-motion` in every animation.

## 8. Security

- **The backend decides.** Guards and hidden buttons are UX, not protection. Never treat a frontend check as access control.
- Never change data with a GET request.
- NEVER call `bypassSecurityTrust*`, `eval`, or write to `innerHTML` or the DOM directly. `[innerHTML]` with user content needs the developer's approval.
- Redirect targets (`returnUrl`, notification links) must be internal paths checked against an allowlist.
- Code must work under a strict Content Security Policy: no inline scripts, no unapproved third-party origins.
- NEVER put tokens or personal data in URLs, logs, analytics or error reports.
- On logout, clear in-memory state and private caches, and remove the push subscription.
- Ask for the least data and the fewest browser permissions possible.

### Login with Keycloak

- Use the official `keycloak-js` adapter with a public client and PKCE (`S256`). Never build a login form or handle a password in Angular.
- All of it lives in `core/auth`. Nothing else may import `keycloak-js` or read the token.
- **Tokens stay in memory only.** After a page refresh, restore the session with `check-sso`, never from storage.
- One interceptor calls `updateToken()` before a request and adds the `Bearer` header **only** to our own API origin. If the refresh fails, send the user to log in and bring them back to the same page.
- **Keycloak proves who the user is; our API says what they may do.** Load roles and permissions from the API, never from the Keycloak token.
- Redirect URIs and web origins in Keycloak are exact, never `*`.

## 9. Reliability

- Handle every failure: network loss, timeout, 401, 403, 404, 409, 422, 5xx. Never leave an empty `catch`.
- Handle errors in one central place. Every error of our API has the same shape, `ErrorResponse`: **decide with `code`, show `message`**, and use `details` to point at the fields. `message` is written for the user, already in their language, so show it as it is. `requirement` names the rule that refused the action (`GEN-08`).
- When there is no `ErrorResponse` (network loss, timeout, an answer that is not ours), show our own translated message. Never show a stack trace, a URL or a technical text.
- Retry reads only, a limited number of times and with a delay. NEVER retry a write automatically unless the backend guarantees it is idempotent.
- Block double submission. Ignore stale responses when the user changes a filter quickly.
- Warn before discarding unsaved changes.
- Do not claim success before the server confirms it. If an update is optimistic, roll it back on failure.

## 10. PWA and notifications

### Service worker

- Use `@angular/service-worker` and `ngsw-config.json`. Do not write a custom worker without approval.
- Cache the app shell and static assets. **Do not cache authenticated API responses**: the cache is shared by everyone who uses that device. No `dataGroups` for private endpoints.
- When `SwUpdate` reports `VERSION_READY`, ask the user before reloading so no work is lost. Do not call `activateUpdate()` without reloading.
- On `SwUpdate.unrecoverable`, tell the user and offer a reload.
- **Offline, the app opens but shows no private data**: the shell, a clear offline message and a retry. Startup must never hang or fail because Keycloak or the API cannot be reached.
- `ngsw-config.json` must also precache `/i18n/*.json` and the fonts, or the offline screen has no text.
- Do not queue actions for later. Disable them while offline and say why.
- Test with a production build over HTTPS or `localhost`. The worker is off in development mode.

### Push notifications

- All push logic lives in `core/notifications`, the only place allowed to use `SwPush`.
- NEVER ask for permission on page load. Explain the benefit, then call `requestSubscription()` **directly** in the user's tap handler, with no `await` before it.
- On iPhone and iPad, push works only once the app is added to the Home Screen. Detect this and show install instructions instead of a dead button.
- Handle every state: unsupported, not asked, granted, denied, subscription expired. After a denial, explain how to re-enable it and stop asking.
- Send the subscription to the backend for the logged-in user, keep it in sync through `pushSubscriptionChanges`, and delete it on logout.
- **Push is not guaranteed delivery.** The backend stores every notification and the in-app notification center is the source of truth. Never rely on push alone.
- The backend writes the notification text in the user's language.
- Lock screens are public: no grades, health, financial or other private details in the text. Say something is available and open the app.
- Every push must show a visible notification. Silent pushes can make Safari revoke the permission.
- Clicking a notification opens the exact relevant page, and still works if the user must log in first.
- **Create the route `/open`.** Every push opens it, with `notification`, `kind`, `id` and sometimes `equipmentRequestId` in the address. It marks the notification as read (`POST /me/notifications/{id}/read`), then goes to the page of the item. `kind` is one of the values of `target.kind` in `openapi.json`, whose text on `GET /me/notifications` says which page each one opens. Without `kind`, or with an unknown one, open the notification center. Check that the numbers are numbers, and never navigate to an address taken from the parameters.
- The notification center uses the same mapping from `target` to a page. Write it once, in `core/notifications`.

This is what the backend sends, and the Angular worker handles it by itself:

```json
{
  "notification": {
    "title": "Session cancelled",
    "body": "Algorithms, 12 January at 08:00",
    "data": {
      "id": 8,
      "type": "SESSION_CANCELLED",
      "target": { "kind": "SESSION", "id": 42, "equipmentRequestId": null },
      "onActionClick": {
        "default": {
          "operation": "navigateLastFocusedOrOpen",
          "url": "/open?notification=8&kind=SESSION&id=42"
        }
      }
    }
  }
}
```

## 11. Performance

- Stay within the budgets in `angular.json`. Never raise one to make a build pass.
- Paginate or virtualize long lists. Debounce search input.
- Design for mid-range phones and slow, unstable connections.
- Before proposing a dependency, check whether Angular, the CDK or the browser already does it, and state its size and maintenance status.

## 12. Tests

- Vitest through `ng test`. Each `.spec.ts` sits next to the file it tests.
- A small host component inside a `.spec.ts` is the one place an inline `template` is allowed. Turn the inline-template lint rule off for `**/*.spec.ts` only.
- Tests are required for **logic**: services, mappers, guards, interceptors, pipes, form validation and calculations.
- Not required for components that only display inputs. A page needs one only when it holds real logic.
- Test behavior the user sees, not private details. Cover failure and empty cases, not only success.
- A bug fix starts with a test that reproduces the bug.
- NEVER delete, skip or weaken a test to get a pass.

## 13. Working method

- Make the smallest change that solves the task. No unrelated refactoring, renaming or reformatting.
- For work that spans several files, state a short plan first.
- If existing code breaks these rules, do not copy it. Follow the rules in what you write and report the rest.
- Never claim something works unless you ran it. Say what you could not verify.

### Write a `LEARNED_CONCEPT.md` at the end of every module

The developer is learning. **By the end of the project, he must fully understand his own code and be able to explain it, just by reading these files.** This matters as much as the code: a module without its `LEARNED_CONCEPT.md` is **not finished**, and the next module must not start.

Write it in `plans/<MODULE>/LEARNED_CONCEPT.md`, next to the module's `Plan.md`, **in French**, once the code is finished and checked.

**How to explain**
- **A 5-year-old must be able to follow the idea.** Start from everyday life (a toy box, a school, a letter, a restaurant), then move to the code.
- One idea at a time, short sentences, everyday words. Never explain a technical word with another one that has not been explained.
- Simple does not mean wrong. If a comparison has a limit, say so.
- Never write "simplement", "il suffit de" or "évidemment". Never assume something is already known.

**What it contains**
1. **Ce que fait ce module:** a few sentences, as if telling a story.
2. **Les concepts:** every concept the module uses: Angular, TypeScript, HTML, Tailwind and CSS, PWA, security, tests and architecture. For each one:
   - **C'est quoi ?** The everyday comparison, then the real definition in one or two sentences.
   - **Pourquoi on en a besoin ici ?** The problem it solves, and what would go wrong without it.
   - **Où le trouver ?** The file, the class or function, and the lines.
   - **Le code expliqué :** a short extract from the project, explained line by line.
   - **Le piège à éviter :** the most common mistake.
3. **Le voyage d'une action:** follow one real action from the user's tap to the server and back to the screen, naming each file it passes through.
4. **La carte des fichiers:** every file created or changed in the module, with its role in one sentence. No file is left out.
5. **Vérifie que tu as compris:** 5 to 10 questions and one or two small safe exercises in the code, with the answers at the end.
6. **Petit dictionnaire:** the new words, one simple sentence each.

**Rules**
- The first module also explains the foundations: what a web app is, how the project starts, what each main folder is for, and what a component, a template, a service and a route are.
- Do not repeat a concept already explained. Give a one-sentence reminder and a link to the earlier file, then explain only what is new.
- Every reference must be real. Open each file and check the names and line numbers just before finishing. Never write one from memory.
- Never include a password, a token or real personal data.
- If later work changes something a `LEARNED_CONCEPT.md` describes, update it in the same task.
- Finish by telling the developer that the file is ready, and invite him to ask about anything unclear. If he asks, improve the file, not only your answer.

**The level of simplicity expected** (the file and lines are only an example):

> ### Le signal
>
> **C'est quoi ?** Imagine un tableau dans la classe où est écrit le nombre d'élèves présents. Toute la classe le regarde. Quand la maîtresse change le nombre, tout le monde le voit tout de suite, sans qu'elle ait à prévenir chacun. Un signal, c'est ce tableau : une boîte qui contient une valeur et que l'écran surveille.
>
> **Pourquoi on en a besoin ici ?** Quand un élève signe, le compteur doit passer de 23 à 24. Sans signal, le nombre changerait dans la mémoire, mais l'écran continuerait d'afficher 23.
>
> **Où le trouver ?** `src/app/features/sessions/pages/live-session/live-session.ts`, classe `LiveSession`, ligne 18.
>
> **Le code expliqué :**
>
> ```ts
> protected readonly signedCount = signal(0);
> ```
>
> - `signedCount` est le nom de la boîte : « le nombre de signatures ».
> - `signal(0)` crée la boîte et y met 0, car personne n'a encore signé.
> - `readonly` veut dire qu'on ne peut pas remplacer la boîte par une autre. On peut quand même changer ce qu'il y a dedans.
> - `protected` veut dire que seuls la classe, celles qui en héritent et son écran (le fichier HTML) peuvent s'en servir.
>
> **Le piège à éviter :** pour lire la valeur, il faut écrire `signedCount()` avec les parenthèses. Sans elles, on tient la boîte, mais on ne regarde pas dedans.

### Definition of done

Run these and fix every error and warning you introduced:

```bash
npx ng lint
npx ng test --watch=false
npx ng build
```

If one of these is not set up yet, say so instead of skipping it silently. The project needs `@angular/pwa`, `angular-eslint`, `@jsverse/transloco`, `keycloak-js`, `@fontsource/lora`, `@fontsource/crimson-text`, and the `@core/*`, `@shared/*` and `@features/*` paths in `tsconfig.json`. ESLint must accept attribute selectors such as `button[appButton]` and reject inline templates and styles:

```js
'@angular-eslint/component-selector': [
  'error',
  [
    { type: 'element', prefix: 'app', style: 'kebab-case' },
    { type: 'attribute', prefix: 'app', style: 'camelCase' },
  ],
],
'@angular-eslint/component-max-inline-declarations': ['error', { template: 0, styles: 0 }],
'@typescript-eslint/no-explicit-any': 'error',
```

Then confirm:

- [ ] It matches `PROJECT_SPECIFICATION.md` and `openapi.json`, with nothing invented.
- [ ] Existing components were reused, and new ones sit at the right atomic level.
- [ ] No template or styles in TypeScript, no mixed concerns, no forbidden import.
- [ ] Only design tokens are used, and any `.css` file is justified.
- [ ] Every color comes from the color table of section 6, with no variation outside graphs and decorative visuals.
- [ ] Every text exists in French and English.
- [ ] Loading, empty, error and success states exist.
- [ ] It works by keyboard and on a 360 px wide screen.
- [ ] No secret, token or personal data is exposed, stored or logged.
- [ ] New logic is tested, including its failures.
- [ ] Everything written for the developer is in French.
- [ ] At the end of a module: its `LEARNED_CONCEPT.md` is complete, in French, and every reference in it has been checked.

Finish with a short summary: what changed, what you verified, and any open question.

## 14. References

- [Angular style guide](https://angular.dev/style-guide)
- [Angular security](https://angular.dev/best-practices/security)
- [Angular service workers and push](https://angular.dev/ecosystem/service-workers/push-notifications)
- [Tailwind theme variables](https://tailwindcss.com/docs/theme) and [compatibility](https://tailwindcss.com/docs/compatibility)
- [Keycloak JavaScript adapter](https://www.keycloak.org/securing-apps/javascript-adapter)
- [Transloco](https://jsverse.gitbook.io/transloco)
- [Angular and atomic design](https://www.aubergine.co/insights/how-to-use-angular-and-atomic-design-to-create-web-applications-a-guide-for-new-developers)

**Deliberate exceptions to Angular's own guidance:** Angular suggests inline templates for small components and advises against folders named by type. This project always uses separate HTML files. It groups by feature first, as Angular recommends, then separates concerns into folders *inside* each feature. These choices win here.
