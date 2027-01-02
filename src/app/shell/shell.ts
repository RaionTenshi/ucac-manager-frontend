import { Component, computed, DestroyRef, DOCUMENT, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { filter } from 'rxjs';
import { Permission, PERMISSIONS, YEAR_PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { LanguageChoice } from '@core/auth/services/language-choice';
import { LoginSession } from '@core/auth/services/login-session';
import { Confirmation } from '@core/feedback/services/confirmation';
import { LANGUAGE_NAMES, LANGUAGES } from '@shared/models/language';
import { ConfirmationMessage } from '@shared/ui/molecules/confirmation-message/confirmation-message';
import { ProfileMenu } from '@shared/ui/organisms/profile-menu/profile-menu';
import { NavigationItem, NavigationLink } from '@shared/ui/organisms/sidebar/navigation-item';
import { AppFrame } from '@shared/ui/templates/app-frame/app-frame';

/** Le cadre autour de toutes les pages d'un compte actif. */
@Component({
  selector: 'app-shell',
  imports: [AppFrame, ConfirmationMessage, ProfileMenu, RouterOutlet, TranslocoPipe],
  templateUrl: './shell.html',
})
export class Shell {
  private readonly account = inject(CurrentAccount);
  private readonly session = inject(LoginSession);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly languageChoice = inject(LanguageChoice);
  private readonly confirmation = inject(Confirmation);

  private readonly url = signal(this.router.url);

  protected readonly language = this.languageChoice.current;
  protected readonly languageProblem = this.languageChoice.problem;
  protected readonly confirmationText = this.confirmation.text;
  protected readonly languages = LANGUAGES.map((language) => ({
    value: language,
    label: LANGUAGE_NAMES[language],
    lang: language,
  }));
  protected readonly userName = computed(() => {
    const user = this.account.user();
    return [user?.firstName, user?.lastName].filter(Boolean).join(' ') || (user?.email ?? '');
  });
  /** Un module n'apparaît que s'il existe et que l'utilisateur peut le voir. */
  protected readonly items = computed<readonly NavigationItem[]>(() => {
    const text = (key: string) => this.transloco.translate(key, {}, this.language());
    const items: NavigationItem[] = [
      {
        label: text('navigation.home'),
        icon: 'squares-four',
        link: '/',
        exact: true,
        children: [],
      },
      {
        label: text('timetable.title'),
        icon: 'calendar-blank',
        link: '/timetable',
        exact: false,
        children: [],
      },
    ];
    const presence = this.presenceLinks(text);
    if (presence[0]) {
      items.push({
        label: text('navigation.presence'),
        icon: 'check-square',
        link: presence[0].link,
        exact: false,
        children: presence,
      });
    }
    const seesPeople =
      this.account.has(PERMISSIONS.viewStudents) || this.account.has(PERMISSIONS.viewStaff);
    if (seesPeople) {
      items.push({
        label: text('navigation.people'),
        icon: 'users',
        link: '/people',
        exact: false,
        children: [
          { label: text('people.directory.title'), link: '/people', exact: true },
          ...(this.account.has(PERMISSIONS.createStudents)
            ? [{ label: text('people.import.title'), link: '/people/import', exact: false }]
            : []),
          { label: text('people.completion.title'), link: '/people/to-complete', exact: false },
        ],
      });
    }
    if (YEAR_PERMISSIONS.some((one) => this.account.has(one))) {
      items.push({
        label: text('navigation.years'),
        icon: 'calendar-check',
        link: '/years',
        exact: false,
        children: [
          { label: text('years.list.title'), link: '/years', exact: true },
          ...(this.account.has(PERMISSIONS.viewProgressions)
            ? [{ label: text('years.results.menu'), link: '/years/results', exact: false }]
            : []),
        ],
      });
    }
    const teaching = this.teachingLinks(text);
    if (teaching[0]) {
      items.push({
        label: text('navigation.teaching'),
        icon: 'books',
        link: teaching[0].link,
        exact: false,
        children: teaching,
      });
    }
    if (this.account.has(PERMISSIONS.viewStructure)) {
      items.push({
        label: text('navigation.structure'),
        icon: 'tree-structure',
        link: '/structure',
        exact: false,
        children: [
          { label: text('navigation.overview'), link: '/structure', exact: true },
          { label: text('navigation.specialties'), link: '/structure/specialties', exact: false },
        ],
      });
    }
    const accounts = this.accountLinks(text);
    if (accounts[0]) {
      items.push({
        label: text('navigation.accounts'),
        icon: 'user-gear',
        link: accounts[0].link,
        exact: false,
        children: accounts,
      });
    }
    return items;
  });
  protected readonly sectionTitle = computed(() => {
    // Une séance s'ouvre depuis plusieurs pages : elle va avec l'emploi du temps.
    const asked = pathOf(this.url());
    const path = asked.startsWith('/sessions') ? '/timetable' : asked;
    // Une partie du menu peut mener à deux adresses, comme « /accounts » et « /roles ».
    const section = this.items().find((item) =>
      [item, ...item.children].some(({ link }) => link !== '/' && path.startsWith(link)),
    );
    return (section ?? this.items()[0])?.label ?? '';
  });

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((event) => this.followNavigation(event.urlAfterRedirects));
  }

  protected chooseLanguage(language: (typeof LANGUAGES)[number]): void {
    void this.languageChoice.choose(language);
  }

  /** Chacun peut lire sa propre fiche. */
  protected openOwnRecord(): void {
    void this.router.navigate(['/people', this.account.user()?.personId]);
  }

  protected logout(): void {
    this.session.logout().catch((error: unknown) => {
      console.error("La déconnexion n'a pas pu s'ouvrir.", error);
    });
  }

  protected dismissConfirmation(): void {
    this.confirmation.dismiss();
  }

  private presenceLinks(text: (key: string) => string): readonly NavigationLink[] {
    const situations = this.account.user()?.situations ?? [];
    return [
      ...(situations.includes('STUDENT')
        ? [
            { label: text('presence.sign.menu'), link: '/sign', exact: false },
            { label: text('presence.report.ownTitle'), link: '/presence/me', exact: false },
          ]
        : []),
      ...(this.account.has(PERMISSIONS.viewPresence)
        ? [{ label: text('presence.classes.menu'), link: '/presence', exact: true }]
        : []),
      ...(this.account.has(PERMISSIONS.viewHours)
        ? [{ label: text('presence.hours.staff'), link: '/hours', exact: true }]
        : []),
      ...(situations.includes('STAFF')
        ? [{ label: text('presence.hours.own'), link: '/hours/me', exact: false }]
        : []),
    ];
  }

  private teachingLinks(text: (key: string) => string): readonly NavigationLink[] {
    const { viewProgrammes, viewCourses, planTeaching, deleteCourses, viewTimetables } =
      PERMISSIONS;
    const isStudent = this.account.user()?.situations.includes('STUDENT') ?? false;
    return [
      ...(this.account.has(viewProgrammes)
        ? [{ label: text('teaching.programme.menu'), link: '/programme', exact: false }]
        : isStudent
          ? [{ label: text('teaching.programme.ownMenu'), link: '/programme', exact: false }]
          : []),
      ...(this.account.has(viewTimetables)
        ? [{ label: text('teaching.activities.title'), link: '/activities', exact: true }]
        : []),
      ...(this.account.has(viewCourses)
        ? [{ label: text('teaching.catalogue.title'), link: '/catalogue', exact: false }]
        : []),
      ...(this.account.has(planTeaching) || this.account.has(deleteCourses)
        ? [{ label: text('teaching.types.title'), link: '/activities/types', exact: false }]
        : []),
    ];
  }

  /** Les comptes et les rôles ont chacun leurs droits : on peut voir les uns sans les autres. */
  private accountLinks(text: (key: string) => string): readonly NavigationLink[] {
    const { inviteUsers, viewAccounts, assignRoles, createRoles, updateRoles } = PERMISSIONS;
    const hasOne = (...permissions: readonly Permission[]) =>
      permissions.some((one) => this.account.has(one));
    return [
      ...(hasOne(inviteUsers, viewAccounts, assignRoles)
        ? [{ label: text('accounts.list.title'), link: '/accounts', exact: true }]
        : []),
      ...(hasOne(inviteUsers)
        ? [{ label: text('accounts.invite.title'), link: '/accounts/invite', exact: false }]
        : []),
      ...(hasOne(createRoles, updateRoles, assignRoles)
        ? [{ label: text('accounts.roles.title'), link: '/roles', exact: false }]
        : []),
    ];
  }

  /** Sur une nouvelle page, le clavier et le lecteur d'écran repartent du contenu. */
  private followNavigation(url: string): void {
    const samePage = pathOf(url) === pathOf(this.url());
    this.url.set(url);
    if (!samePage) {
      this.document.querySelector('main')?.focus({ preventScroll: true });
    }
  }
}

function pathOf(url: string): string {
  return url.split(/[?#]/)[0] ?? '';
}
