# DESIGN_GUIDE.md

How the UCAC-ICAM school management app must look and feel, and which components to use on each page.

- `PROJECT_SPECIFICATION.md` says **what** the app does.
- `AGENTS.md` says **how the code is written**. Its rules on tokens, atomic design, accessibility and security apply to everything here.
- This file says **what the user sees**.

**The goal:** nobody should be able to say "another boring management app". Every page is beautiful, useful, and clearly part of the same product.

## 1. Where a design comes from

1. **Look in `design/screenshots/` first.** It holds the pages already designed in Figma. The set is incomplete.
2. **If the page is there**, keep its layout, navigation and overall look. You may improve it with components from this guide where they show the information better. Never remove anything the screenshot contains.
3. **If the page is not there**, design it with this guide, in the same style as the closest screenshots.
4. **Write it in the `Plan.md`** before coding: the source of each page, the components chosen, and every change made to an existing design with its reason.

If a screenshot contradicts the specification, the specification wins. Point it out.

## 2. Principles

1. **Start with the question.** Write down what the user opens the page to find out. The answer must be the first and largest thing they see, readable in 3 seconds.
2. **One hero per page.** One strong visual component carries the answer. Everything else is quieter.
3. **Show the shape, then the detail.** Visual first, exact figures one tap away.
4. **A table is never the whole page.** Tables are right for searching and comparing rows, but they come with a visual summary above and richer cells inside (section 7).
5. **The visual must fit the data.** A beautiful component that misleads is a bug. If a plain number is clearest, show a large, well-set number.
6. **Design for a thumb first.** On a phone, the hero and the main action are visible without scrolling.
7. **Never invent data to fill a component.** No fake trends, targets or statistics. If the specification or API does not provide it, choose another component.

**The test:** cover the logo and the title. Can you still tell which page it is and what matters on it? If it could be any admin template, start again.

## 3. Visual style

The direction is **a fine printed academic yearbook brought to life**: deep wine red, warm light paper, elegant serif figures, generous space, precise movement.

**Color**
- **Do not choose colors.** Copy the classes from "Which color goes where" in section 6 of `AGENTS.md`.
- About 85% light (`background`, `surface`) and 15% wine (`primary`).
- One dark `primary` panel per page at most, for the hero. This contrast is the app's signature.
- No variation of a color on buttons, backgrounds or cards. Variations are only for graphs and decorative visuals.
- Make pages interesting with shapes, sizes, type, space and graphs, never with extra colors.

**Type**
- `font-title` (Lora) for headings **and for all important figures**. Hero figures are very large (`text-5xl` and above), with a small caption in `font-regular`.
- Use `font-title tabular-nums` for clocks, countdowns and figures in columns. Crimson Text has no equal-width digits, so its columns do not line up.

**Shape and space**
- Cards: `bg-surface rounded-card shadow-card`. Prefer space to borders. Do not put a card inside a card.
- Vary the sizes: one large area and several small ones, not a grid of identical cards.

**Icons and images**
- One icon family in the whole app, the one used in the screenshots. If none is visible, ask.
- No stock photos, emoji, 3D effects, glass effects or random gradients.

**Movement**
- Movement explains a change: a gauge fills, a new item slides in, a signature is confirmed.
- 150 to 300 ms for interface changes, up to 700 ms for a chart appearing once. Nothing loops except something truly live.
- Everything still works with `prefers-reduced-motion`.

## 4. Extra design tokens

Add these to `src/styles/tokens.css`, inside the existing `@theme static` block. They complete the tokens of `AGENTS.md`; no brand value changes.

```css
/* Status: neutral information */
--color-info: #1f5673;

/* GRAPHS AND DECORATIVE VISUALS ONLY, from here to heat-5.
   Never on a button, background, card, border or text. */

/* Empty part of a gauge or bar, grid lines, loading skeletons */
--color-track: #ece4e1;

/* Categories in charts: always in this order */
--color-chart-1: #9d0000;
--color-chart-2: #008a9c;
--color-chart-3: #c08400;
--color-chart-4: #4c63b6;
--color-chart-5: #d0608a;
--color-chart-6: #5a8a2c;

/* Intensity, from little to a lot */
--color-heat-1: #e3a79b;
--color-heat-2: #cc6f60;
--color-heat-3: #b03a30;
--color-heat-4: #8a1008;
--color-heat-5: #4d0400;

--radius-card: 1rem;
--shadow-card: 0 1px 2px rgb(39 6 0 / 0.06), 0 4px 16px rgb(39 6 0 / 0.06);
--shadow-raised: 0 8px 32px rgb(39 6 0 / 0.16);

--animate-rise: rise 0.3s ease-out;
@keyframes rise {
  from {
    opacity: 0;
    translate: 0 0.5rem;
  }
}
--animate-live: live 2s ease-in-out infinite;
@keyframes live {
  50% {
    opacity: 0.4;
  }
}
```

### One meaning per color, everywhere

| Meaning | Token | Used for |
|---|---|---|
| Good, done | `success` | Present, published, approved, returned |
| Attention | `warning` | Late, ending soon, to confirm, low stock |
| Problem | `danger` | Absent, refused, overdue, over budget |
| Neutral information | `info` | Justified, planned, reserved |
| Inactive | `content-muted` | Deleted, cancelled, not held, closed |

- Always pair the color with an icon and a word.
- A status colors its icon and its word only. The background stays `surface`.
- Status colors never identify a chart category, and chart colors never express a status.

## 5. Component catalog

Build each one once in `shared/ui`, driven by inputs, with no business term inside. Feature-specific versions wrap them. Before building one, check whether it exists.

### Figures and progress

| Component | Level | What it shows | Use it for | Do not use it for |
|---|---|---|---|---|
| **Gauge** | atom | An arc filled to a value, large figure in the center | One value against a real limit: hours done, budget used | Letter grades, values without a maximum, more than 2 per screen |
| **Progress ring** | atom | Small ring around an icon or avatar | Compact progress in a list or header | The main message |
| **Concentric rings** | molecule | 2 or 3 nested arcs on the same maximum | Hours scheduled and done, against hours planned | Values with different units |
| **Bullet bar** | atom | Bar with a target mark | Comparing many items to their target: hours per module | A single hero value |
| **Segmented bar** | molecule | One bar divided into labeled parts | A whole and its parts: stock, account states | More than 6 parts |
| **Big figure** | molecule | Very large number, caption, optional small trend | A number that needs no chart | Rows of 6 identical boxes |
| **Countdown ring** | molecule | Time left, draining around a figure | A signature about to close | Anything that is not live |

### Time

| Component | Level | What it shows | Use it for |
|---|---|---|---|
| **Day ribbon** | organism | Vertical timeline of one day, blocks sized by duration, "now" line | Timetable on a phone |
| **Week canvas** | organism | Seven-day time grid with blocks and "now" line | Timetable on a large screen |
| **Lane view** | organism | One row per class or person, time from left to right | Comparing several timetables, spotting free time |
| **Next-up panel** | organism | Dark panel: what is next, where, in how long | Top of student and staff home pages |
| **Calendar heatmap** | organism | One square per day, colored by intensity | Activity over a year |
| **Span timeline** | organism | Horizontal bars with start and end dates | Contracts, roles held, loans |
| **Story timeline** | organism | Vertical events with icon, author and time | Audit log, history of an item |

### Status and process

| Component | Level | What it shows | Use it for |
|---|---|---|---|
| **Status chip** | atom | Icon and word in the status color, on `surface` | Every status in the app |
| **Step tracker** | molecule | Steps passed, current step, what comes next | Requests, purchases, documents |
| **Readiness checklist** | organism | What is ready, what blocks, link to fix each item | Closing a year, publishing notes |
| **Rule notice** | molecule | Which rule refused the action, and what to do next | Every refusal (`GEN-08`) |
| **Change comparison** | molecule | Old value → new value, side by side | Audit log, second import, corrections |

### People and structure

| Component | Level | What it shows | Use it for |
|---|---|---|---|
| **Avatar wall** | organism | Grid of people that light up as their status changes | Live presence |
| **Avatar stack** | molecule | Overlapping avatars and "+12" | Groups, staff of a session |
| **Group board** | organism | Columns of people that can be moved | Creating groups |
| **Level path** | organism | Steps X1 to X5 with the route taken | Student progression, promotion moving up |
| **Family link** | organism | Student in the center, parents linked around | Parent and student records |
| **Permission matrix** | organism | Permissions by role, scope shown in each cell | Roles |

### Charts

| Component | Level | Use it for |
|---|---|---|
| **Sparkline** | atom | A tiny trend beside a figure |
| **Ranked bars** | organism | Comparing categories, largest first |
| **Stacked bars** | organism | Parts of a whole over time |
| **Line or area chart** | organism | Change over time |
| **Waterfall** | organism | How a starting amount became the balance |
| **Flow diagram** | organism | How a group splits into results |
| **Matrix heatmap** | organism | Two dimensions, such as class by week |
| **Letter ladder** | molecule | Letter grades A to E (section 8) |

## 6. What to use on each module

The page list is decided in the `Plan.md`. This table says what makes each area worth looking at.

### School structure (STR)

- **Structure overview:** a visual tree from site to department to classes, not nested lists. Each class card shows its level, current promotion and specialties.
- **Promotions:** a **level path** X1 to X5 with each promotion standing on its current level (`STR-05`).
- **Buildings (`STR-07`):** a card with the building's name and a circle drawn to scale for the signing radius, which grows and shrinks as the value changes. A real map needs an external service, so ask first.

### People and contracts (USR)

- **Directory:** search first, then person cards on a phone and a rich table on a large screen.
- **Person page:** a yearbook-style header with name, roles and situation, then a single **story timeline** of their life at the school (`USR-01`).
- **Contracts:** a **span timeline**. A permanent contract fades out to the right because it has no end date (`USR-06`). Renewals follow each other, and the end of a contract approaching turns to `warning`.
- **Ending a contract:** a **readiness checklist** of the sessions still to reassign (`USR-09`).
- **Parents:** the **family link** view, with the main contact marked (`USR-12`).
- **Excel import:** the import experience of section 7.

### Accounts, roles and permissions (ACC)

- **Accounts:** a **segmented bar** of not invited, invited, active and deactivated. Tapping a part filters the list (`ACC-04`).
- **Roles:** a **permission matrix**, with one icon per scope that widens from "own data" to "the whole school" (`ACC-08`). On a phone, one role at a time.
- **Role history:** a **span timeline** of who held a role and when (`ACC-09`).

### Academic year and progression (YEA)

- **Year:** a horizontal track with planned, open and closed years. The open year is the dark hero panel, showing how far through it we are.
- **Closing a year:** a **readiness checklist** naming undecided students, with warnings for unpublished notes (`YEA-04`). The final button stays disabled until it is complete.
- **Yearly results:** a **flow diagram** from the class to Promoted, Repeating, Graduated and Left (`YEA-07`). Below it, students in columns by result, confirmed one by one or as a group.
- **Student path:** a **level path**. Repeating a year is a loop on the same step, and leaving then returning is a gap (`YEA-14`). Use neutral wording: this is a personal page.

### Programme, activities and groups (PRG)

- **Programme:** a two-semester curriculum map. Each UE is a block whose size follows its credits, with its modules inside (`PRG-01`). On a phone, it becomes a stacked list with credit bars.
- **Activity page:** **concentric rings** or a **bullet bar** for hours done and scheduled against hours planned (`PRG-14`), then its sessions on a ribbon.
- **Hours of all activities:** a list of **bullet bars**, furthest behind first.
- **Timetable:** section 7.1, the showpiece of the app.
- **Groups:** a **group board** (`PRG-16`). Moving a person must also work without dragging, with a "Move to" menu.

### Sessions and presence (PRS)

- **Signing, student:** section 7.2.
- **Running a session, teacher:** section 7.3.
- **My presence, student:** a **calendar heatmap** of the year and a big figure for hours counted. Tapping a day shows its sessions and signatures.
- **Presence of a class:** a **matrix heatmap** of students by week, then **ranked bars** by module (`PRS-13`). Justified is shown apart and never counted against the student (`PRS-09`).
- **Staff hours:** **bullet bars** of real hours against planned hours.

### Evaluations and notes (EVA)

- **Student notes:** a semester page in yearbook style. Each UE is a panel with its letter very large, opening to modules, evaluations and competences (`EVA-14`).
- **Competences:** the **letter ladder** (section 8).
- **Class results:** the number of students per letter as bars from A to E, then the detailed table with letter cells (`EVA-15`).
- **Evaluations to handle:** columns for to import, imported and hidden, and published.
- **Second import:** a **change comparison** of every student whose result will change (`EVA-12`).
- **Resit:** both results shown side by side, the better one highlighted (`EVA-07`).
- **Publishing:** show exactly who will be able to see what before confirming.

### Official documents (DOC)

- **Choosing a document:** small paper-like previews, not a dropdown list.
- **Request:** a **step tracker**: requested, approved or refused, generated, downloaded (`DOC-02`).
- **Ready document:** looks like a ticket that can be used once. Warn clearly before the only download, and mark the ticket as used afterwards (`DOC-04`).
- **Approvals:** a queue handled one card at a time, with the reason required for a refusal.

### Budget and expenses (FIN)

- **Department budget:** one **gauge** for the whole budget as the hero, then one **bullet bar** per category.
- **Category:** a **waterfall** that follows the rule exactly: voted, plus carried in, minus carried out, minus expenses, minus vacataire hours due, equals the balance (`FIN-02`).
- **Over budget:** the vacataire category can pass 100% (`FIN-03`). The gauge stays full, turns to `danger`, and the text gives the amount over.
- **Expenses:** **stacked bars** by month, **ranked bars** by activity.
- **Vacataire ledger:** per person, bars by month with hours and amount due. "Rate missing" is a visible warning, never zero (`FIN-09`). **Vacataires never see it** (`FIN-10`).
- **Outings:** a travel-ticket card with destination, dates, amount granted and amount spent.
- Amounts are in CFA francs, without decimals, with a space between thousands.

### Equipment (EQP)

- **Catalogue:** visual cards with an icon, the main specifications and a **segmented bar** of the stock.
- **Stock:** on loan, reserved and available. For 12 multimeters with 3 on loan and 2 reserved, 7 are available. In the request form, the bar updates as the user changes the quantity.
- **Requests:** a **step tracker** with the state (`EQP-05` to `EQP-11`).
- **Loans:** a **span timeline** of what must come back and when, overdue first.
- **Purchases:** one **step tracker** from the student's request to the expense and the stock entry.
- **Stock history:** a step-shaped line that moves only when a movement is recorded.

### Notifications (NOT) and audit log (AUD)

- **Notification center:** grouped by day, one icon per type, unread clearly marked, and the action available directly in the item.
- **Audit log:** a **story timeline** with a **change comparison** in each entry. Search and filters stay visible at the top.

## 7. Signature experiences

These pages are used the most. Give them the most care.

### 7.1 Timetable

**On a phone: the day ribbon**
- A strip of days at the top, with dots showing how full each day is. Swiping changes the day; buttons do the same.
- Each session is a block whose height follows its duration, so a 4-hour workshop looks longer than a 1-hour lecture. Free time between sessions is shown in light text, such as "2 h free".
- A `tertiary` line marks the current time. The session in progress is a dark `primary` panel with its progress; past ones use `text-content-muted`.

**On a large screen: the week canvas**
- Blocks are placed by real start and end times. An activity lasting several days becomes one ribbon across the top.
- Authorised people can switch to the **lane view** to compare classes (`PRG-15`).

**Every block shows** the name, time, staff and an icon for the activity type. The icon and a word identify the type, never a color.

| State | Look |
|---|---|
| Planned | `surface` card with a `primary` left edge |
| In progress | Dark panel, small pulsing dot, time left |
| Done | `surface` card, `text-content-muted`, with the student's own status chip |
| Cancelled | Dashed outline, name struck through, reason visible (`PRG-12`) |
| Not held | Muted, "Not held" chip (`PRG-13`) |

Tapping a block opens a sheet from the bottom on a phone, or a side panel on a large screen. Always offer a simple list version, which screen readers use.

### 7.2 Signing presence (student)

- The whole screen has one purpose: a very large round **"I am present"** button in `primary`, inside a **countdown ring** showing the time left.
- **One press signs. No code, no hold, no second confirmation** (`PRS-02`).
- Below it, one dot per signature of the session, with the hours each is worth.
- For a self-signed session, explain why the position is needed **before** the browser asks. While checking, waves spread from the button.
- Success appears only once the server confirms: the ring closes, a check is drawn, and the time is shown.
- Refused (`PRS-04`): a **rule notice** says whether the person is too far, the position is unavailable, or the time has passed, and what they can do. Never show or store their position.

### 7.3 Running a session (teacher)

- Top: a dark panel with the session, a live count such as "24 of 31", and one large button to open or close the signature.
- Center: the **avatar wall**. Each student lights up with a check when they sign. Always show the name, not only a photo or initials.
- Tapping a student changes their status in one gesture. A filter shows only those who have not signed.
- End of session: the proposed final statuses, with exceptions first, so the teacher checks a few names and not the whole class (`PRS-06`). Show how long is left before the statuses become final.

### 7.4 Importing an Excel file

1. **Choose:** a large drop area, the empty model to download, and the columns expected.
2. **Check:** progress while the server verifies.
3. **Errors:** a mini spreadsheet showing only the faulty lines, the wrong cells marked with their cause. A clear sentence says that nothing was saved.
4. **Confirm:** a summary of what will be created or changed.

### 7.5 Tables that are not boring

- A visual summary above the table. Tapping it filters the rows.
- Richer cells: avatar and name together, status chips, letter badges, small **bullet bars**, sparklines.
- Strong first column, thin `outline` row lines, header that stays visible, right-aligned figures.
- On a phone, each row becomes a designed card with the 3 or 4 facts that matter.

### 7.6 Home page of each role

Home pages only arrange information the specification already gives that role.

| Role | Hero | Then |
|---|---|---|
| Student | **Next-up panel**, which becomes the signing button when a signature is open | Day ribbon, presence, latest published notes, requests in progress |
| Staff | Next session, or the live session to run | Day ribbon, statuses to check before they become final, own hours |
| Parent | The child, with a switch if there are several | Presence, latest published notes, level path. Nothing else (`ACC-15`) |
| Responsable de formation | Budget **gauge** | Approvals waiting, activities behind on hours, contracts ending soon |
| Responsable des notes | Evaluations by state | Last import, evaluations ready to publish |
| Responsable du matériel | Requests waiting | Overdue loans, low availability |
| Pilote, Co-pilote | Their promotion | Presence heatmap, upcoming sessions |
| Delegate | Same as a student | Progress of the promotion outing |
| Former student | Their **level path** | Documents to request |
| Administrator | State of the academic year | Accounts by state, contracts ending soon |

A person with several roles gets one home page that combines them, most urgent first.

### 7.7 Empty, loading, error and success

- **Empty:** a small line drawing in `primary`, one sentence that explains, and the action to take. "No session today. Next one: Thursday at 8:00" is better than "No data".
- **Loading:** a skeleton with the real shape of the component, such as an arc for a gauge.
- **Error:** what happened, whether anything was lost, and a retry.
- **Success:** a short, elegant confirmation. No confetti.

## 8. Letter grades

Results are letters from A to E, and E exists only for the final result (`EVA-04`).

- **Never** turn a letter into a percentage, a number, an average or a gauge. The specification defines no such conversion.
- Use a **letter ladder**: the possible letters as steps, with the one obtained filled and large. For competences, one row each, aligned to compare at a glance.
- Use shades of wine from the `heat` tokens for the distribution of a class, not a traffic light. Only a final E uses `danger`.
- A student sees only their own notes: no ranking, no comparison with classmates.

## 9. Chart rules

**Choose the form from the question**

| Question | Form |
|---|---|
| How much of a limit is used? | Gauge if it is the hero, bullet bar in a list |
| Which is the largest? | Ranked bars |
| How does it change over time? | Line or area |
| What is it made of? | Segmented bar, or stacked bars over time |
| How did we get to this figure? | Waterfall |
| Where are the strong and weak areas? | Matrix heatmap |
| How does a group split? | Flow diagram |

**Always**
- Start bars at zero. One vertical axis per chart, never two.
- Give the chart a title that says what it shows, with the unit and the period.
- Label values directly when there are few. Draw grid lines in `track`.
- With 2 or more categories, show a legend. Use the `chart` colors in order, and keep the same color for the same thing on every page. Beyond 6, group the rest as "Other".
- Give every chart a text summary for screen readers and a "View as table" option.
- Show the exact value on tap and on keyboard focus, not only on mouse hover.

**Never**
- Pie charts, 3D charts, radar charts, or a rainbow of colors.
- A chart for one or two numbers: use a **big figure**.
- A page full of gauges. Two per screen at most.

**How to build them**
- Draw charts as SVG in the Angular template, styled with Tailwind classes such as `fill-chart-1` and `stroke-primary`. They then follow the design tokens and the future dark mode.
- Simple shapes (gauge, ring, bars, segments) need no library.
- For scales, lines, areas and stacks, use `d3-scale` and `d3-shape` for the **calculations only**. Never let D3 touch the page (no `d3-selection`).
- No other chart library.
- Put the calculations in a separate file next to the component, such as `waterfall-layout.ts`, and test them.
- Dialogs, dragging and long lists use `@angular/cdk`; menus, tabs, grids and lists use `@angular/aria`.
- Load charts below the first screen with `@defer`.

## 10. Reference component: the gauge

Follow this example for the structure and quality of the other visual components. The SVG path length is set to 100, so no geometry calculation is needed.

```ts
// shared/ui/atoms/gauge/gauge.ts
import { Component, computed, input } from '@angular/core';
import { GAUGE_TONE_CLASSES, GaugeTone } from './gauge.variants';

/** The gauge draws three quarters of a circle whose path length is 100. */
const ARC_LENGTH = 75;

@Component({
  selector: 'app-gauge',
  templateUrl: './gauge.html',
  host: {
    class: 'relative block size-40',
    role: 'meter',
    'aria-valuemin': '0',
    '[attr.aria-valuemax]': 'max()',
    '[attr.aria-valuenow]': 'clampedValue()',
    '[attr.aria-valuetext]': 'valueText() + " " + caption()',
    '[attr.aria-label]': 'label()',
  },
})
export class Gauge {
  readonly value = input.required<number>();
  readonly max = input.required<number>();
  /** Already formatted and translated by the page. */
  readonly valueText = input.required<string>();
  readonly caption = input.required<string>();
  readonly label = input.required<string>();
  readonly tone = input<GaugeTone>('primary');

  protected readonly clampedValue = computed(() => Math.min(Math.max(this.value(), 0), this.max()));
  protected readonly ratio = computed(() => (this.max() > 0 ? this.clampedValue() / this.max() : 0));
  protected readonly valueArc = computed(() => `${this.ratio() * ARC_LENGTH} 100`);
  protected readonly toneClass = computed(() => GAUGE_TONE_CLASSES[this.tone()]);
}
```

```ts
// shared/ui/atoms/gauge/gauge.variants.ts
export type GaugeTone = 'primary' | 'success' | 'warning' | 'danger';

export const GAUGE_TONE_CLASSES: Readonly<Record<GaugeTone, string>> = {
  primary: 'stroke-primary',
  success: 'stroke-success',
  warning: 'stroke-warning',
  danger: 'stroke-danger',
};
```

```html
<!-- shared/ui/atoms/gauge/gauge.html -->
<svg viewBox="0 0 120 120" class="size-full" aria-hidden="true">
  <g fill="none" stroke-width="10" stroke-linecap="round" transform="rotate(135 60 60)">
    <circle cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="75 100" class="stroke-track" />
    @if (ratio() > 0) {
      <circle
        cx="60"
        cy="60"
        r="52"
        pathLength="100"
        [attr.stroke-dasharray]="valueArc()"
        class="transition-all duration-700 ease-out motion-reduce:transition-none"
        [class]="toneClass()"
      />
    }
  </g>
</svg>
<div class="absolute inset-0 grid place-content-center text-center">
  <span class="font-title text-3xl font-bold text-content">{{ valueText() }}</span>
  <span class="text-sm text-content-muted">{{ caption() }}</span>
</div>
```

```html
<!-- In a page: the text is translated and formatted before it reaches the gauge -->
<app-gauge
  [value]="hoursDone()"
  [max]="hoursPlanned()"
  [valueText]="hoursDoneText()"
  [caption]="'activities.hours.ofPlanned' | transloco: { planned: hoursPlanned() }"
  [label]="'activities.hours.label' | transloco"
/>
```

## 11. Checklist for every page

- [ ] The page's question is written in the `Plan.md`, and the hero answers it in 3 seconds.
- [ ] There is one hero, and it is not a table or a row of identical boxes.
- [ ] Each component suits its data, and nothing shown is invented.
- [ ] It passes the test of section 2: it could not be any admin template.
- [ ] It clearly belongs with the pages in `design/screenshots/`.
- [ ] Statuses use the color, icon and word of section 4.
- [ ] Every color comes from the color table of `AGENTS.md`, and no variation appears outside graphs and decorative visuals.
- [ ] It works at 360 px, by keyboard, and with reduced motion.
- [ ] Empty, loading, error and success are designed, not only coded.
- [ ] Longer French text and realistic data, such as long names and a class of 60, do not break it.
