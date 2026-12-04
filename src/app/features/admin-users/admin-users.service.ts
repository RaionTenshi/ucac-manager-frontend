import { Injectable, inject, signal } from '@angular/core';
import { AdminRolesService } from '../admin-roles/admin-roles.service';
import { ACADEMIC_YEARS, ANNEE_PROMO_OPTIONS, MOCK_USERS } from './admin-users.data';
import {
  AcademicYear,
  AcademicYearDraft,
  AccountDraft,
  AdminUser,
  AdminUserDraft,
  AnneePromoOption,
  CoherenceCheck,
  CreatableProfile,
  ParentLink,
  StatutProgression,
  StudentProgression,
  TypeParent,
  UserProfileLabel,
} from './admin-users.model';

const TERMINAL_STUDENT_STATUSES = new Set<StatutProgression>(['Démissionnaire', 'Diplômé']);

@Injectable({ providedIn: 'root' })
export class AdminUsersService {
  private rolesService = inject(AdminRolesService);

  readonly users = signal<AdminUser[]>(MOCK_USERS.map((user) => this.cloneUser(user)));
  readonly academicYears = signal<AcademicYear[]>(ACADEMIC_YEARS.map((year) => ({ ...year })));
  readonly anneePromoOptions = signal<AnneePromoOption[]>(
    ANNEE_PROMO_OPTIONS.map((option) => ({ ...option })),
  );

  private nextId = Math.max(...MOCK_USERS.map((user) => user.id)) + 1;

  displayName(user: AdminUser): string {
    return `${user.prenom} ${user.nom}`.trim();
  }

  createAccount(draft: AdminUserDraft) {
    const user: AdminUser = {
      ...this.normalizeDraft(draft),
      id: this.nextId++,
    };

    this.users.update((users) => [...users, user]);
    return user.id;
  }

  create(draft: AdminUserDraft) {
    this.createAccount(draft);
  }

  updateAccount(id: number, draft: AdminUserDraft) {
    const normalized = this.normalizeDraft(draft);

    this.users.update((users) =>
      users.map((user) =>
        user.id === id
          ? {
              ...normalized,
              id,
              parentLiens: normalized.parentLiens.filter((link) => link.etudiantId !== id),
            }
          : user,
      ),
    );
  }

  update(id: number, draft: AdminUserDraft) {
    this.updateAccount(id, draft);
  }

  addProfile(
    id: number,
    profiles: Partial<Pick<AdminUserDraft, 'etudiant' | 'permanent' | 'vacataire'>>,
  ) {
    this.users.update((users) =>
      users.map((user) =>
        user.id === id
          ? {
              ...user,
              etudiant: profiles.etudiant
                ? {
                    ...profiles.etudiant,
                    progressions: profiles.etudiant.progressions.map((item) => ({
                      ...item,
                    })),
                  }
                : user.etudiant,
              permanent: profiles.permanent
                ? {
                    ...profiles.permanent,
                    tuteur: profiles.permanent.tuteur
                      ? { ...profiles.permanent.tuteur }
                      : undefined,
                    responsableDepartements: profiles.permanent.responsableDepartements.map(
                      (item) => ({
                        ...item,
                      }),
                    ),
                  }
                : user.permanent,
              vacataire: profiles.vacataire ? { ...profiles.vacataire } : user.vacataire,
            }
          : user,
      ),
    );
  }

  toggleStatus(id: number) {
    this.users.update((users) =>
      users.map((user) => (user.id === id ? { ...user, status: !user.status } : user)),
    );
  }

  profilesOf(user: AdminUser): UserProfileLabel[] {
    const profiles: UserProfileLabel[] = [];

    if (user.etudiant) profiles.push('Étudiant');
    if (user.parentLiens.length > 0) profiles.push('Parent');
    if (user.permanent) profiles.push('Permanent');
    if (user.vacataire) profiles.push('Vacataire');

    return profiles;
  }

  missingProfilesOf(user: AdminUser): CreatableProfile[] {
    const missing: CreatableProfile[] = [];

    if (!user.etudiant) missing.push('etudiant');
    if (!user.permanent) missing.push('permanent');
    if (!user.vacataire) missing.push('vacataire');

    return missing;
  }

  effectiveRolesOf(user: AdminUser): string[] {
    if (!user.status) return [];

    const roles: string[] = [];
    const latestProgression = this.latestProgressionOf(user);

    if (
      user.etudiant &&
      (!latestProgression || !TERMINAL_STUDENT_STATUSES.has(latestProgression.statut))
    ) {
      roles.push('Étudiant');
    }

    if (user.parentLiens.length > 0) roles.push('Parent');

    if (user.permanent) {
      roles.push('Permanent');
      if (this.isActivePeriod(user.permanent.tuteur?.dateFin)) roles.push('Tuteur');
      if (this.departmentsOf(user).length > 0) roles.push('Responsable de formation');
    }

    if (user.vacataire) roles.push('Vacataire');

    return [...roles, ...user.rolesAttribues];
  }

  departmentsOf(user: AdminUser): string[] {
    return (
      user.permanent?.responsableDepartements
        .filter((responsabilite) => this.isActivePeriod(responsabilite.dateFin))
        .map((responsabilite) => responsabilite.departement) ?? []
    );
  }

  firstProgressionOf(user: AdminUser): StudentProgression | undefined {
    return user.etudiant?.progressions.at(0);
  }

  latestProgressionOf(user: AdminUser): StudentProgression | undefined {
    return user.etudiant?.progressions.at(-1);
  }

  anneePromoOf(progression?: StudentProgression): AnneePromoOption | undefined {
    return this.anneePromoOptions().find((item) => item.id === progression?.anneePromoId);
  }

  anneePromoById(id: string): AnneePromoOption | undefined {
    return this.anneePromoOptions().find((item) => item.id === id);
  }

  currentPromotionOf(user: AdminUser): string {
    const option = this.anneePromoOf(this.latestProgressionOf(user));
    return option ? `${option.promotion} • ${option.classe}` : '';
  }

  entryYearOf(user: AdminUser): string {
    return this.firstProgressionOf(user)?.annee ?? '';
  }

  studentSituationOf(user: AdminUser): string {
    return this.latestProgressionOf(user)?.statut ?? 'Sans progression';
  }

  hasExited(user: AdminUser): boolean {
    const latest = this.latestProgressionOf(user);
    return !!latest && TERMINAL_STUDENT_STATUSES.has(latest.statut);
  }

  studentName(id: number): string {
    const user = this.users().find((item) => item.id === id);
    return user ? this.displayName(user) : `Étudiant #${id}`;
  }

  childrenOf(user: AdminUser): Array<{ student: AdminUser; link: ParentLink }> {
    return user.parentLiens
      .map((link) => ({
        student: this.users().find((item) => item.id === link.etudiantId),
        link,
      }))
      .filter((item): item is { student: AdminUser; link: ParentLink } => !!item.student);
  }

  parentsOf(user: AdminUser): Array<{ parent: AdminUser; link: ParentLink }> {
    return this.users()
      .flatMap((parent) =>
        parent.parentLiens
          .filter((link) => link.etudiantId === user.id)
          .map((link) => ({ parent, link })),
      )
      .sort((a, b) => a.link.typeParent.localeCompare(b.link.typeParent, 'fr'));
  }

  parentTypeTaken(etudiantId: number, typeParent: TypeParent, excludeUserId?: number): boolean {
    if (typeParent === 'Tuteur') return false;

    return this.users().some(
      (user) =>
        user.id !== excludeUserId &&
        user.parentLiens.some(
          (link) => link.etudiantId === etudiantId && link.typeParent === typeParent,
        ),
    );
  }

  emailCandidate(email: string, excludeUserId?: number): AdminUser | undefined {
    const normalized = email.trim().toLowerCase();
    if (!normalized) return undefined;

    return this.users().find(
      (user) => user.id !== excludeUserId && user.email.toLowerCase() === normalized,
    );
  }

  addParentLink(parentId: number, link: ParentLink) {
    if (parentId === link.etudiantId) return;
    if (this.parentTypeTaken(link.etudiantId, link.typeParent, parentId)) return;

    this.users.update((users) =>
      users.map((user) => {
        if (user.id !== parentId) return user;
        const exists = user.parentLiens.some((item) => item.etudiantId === link.etudiantId);
        return exists ? user : { ...user, parentLiens: [...user.parentLiens, { ...link }] };
      }),
    );
  }

  addParentAccountAndLink(account: AccountDraft, link: ParentLink) {
    if (this.parentTypeTaken(link.etudiantId, link.typeParent)) return;

    const parentId = this.nextId;
    this.createAccount({
      ...account,
      parentLiens: [link],
      rolesAttribues: [],
    });
    return parentId;
  }

  removeParentLink(parentId: number, etudiantId: number) {
    this.users.update((users) =>
      users.map((user) =>
        user.id === parentId
          ? {
              ...user,
              parentLiens: user.parentLiens.filter((link) => link.etudiantId !== etudiantId),
            }
          : user,
      ),
    );
  }

  availableProgressionYears(user: AdminUser): AcademicYear[] {
    if (!user.etudiant || this.hasExited(user)) return [];

    const usedYears = new Set(user.etudiant.progressions.map((item) => item.annee));
    const latest = this.latestProgressionOf(user);

    return this.academicYears()
      .filter((year) => !usedYears.has(year.id) && (!latest || year.id > latest.annee))
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  anneePromoOptionsForYear(year: string): AnneePromoOption[] {
    return this.anneePromoOptions().filter((option) => option.annee === year);
  }

  canAddProgression(user: AdminUser): boolean {
    return !!user.etudiant && !this.hasExited(user);
  }

  addProgression(userId: number, progression: StudentProgression) {
    const user = this.users().find((item) => item.id === userId);
    const option = this.anneePromoOptions().find((item) => item.id === progression.anneePromoId);

    if (!user?.etudiant || !option || option.annee !== progression.annee) return;
    if (!this.canAddProgression(user)) return;
    if (!this.availableProgressionYears(user).some((year) => year.id === progression.annee)) {
      return;
    }
    if (progression.statut === 'Diplômé' && option.classe !== 'X5') return;

    this.users.update((users) =>
      users.map((item) =>
        item.id === userId && item.etudiant
          ? {
              ...item,
              etudiant: {
                ...item.etudiant,
                progressions: [...item.etudiant.progressions, { ...progression }].sort((a, b) =>
                  a.annee.localeCompare(b.annee),
                ),
              },
            }
          : item,
      ),
    );
  }

  /**
   * Change le statut d'une ligne de progression existante (clôture d'année).
   * Seule la dernière ligne peut être modifiée ; Diplômé exige la classe X5.
   */
  setProgressionStatut(userId: number, annee: string, statut: StatutProgression): boolean {
    const user = this.users().find((item) => item.id === userId);
    if (!user?.etudiant) return false;

    const latest = this.latestProgressionOf(user);
    if (!latest || latest.annee !== annee) return false;

    const option = this.anneePromoOptions().find((item) => item.id === latest.anneePromoId);
    if (statut === 'Diplômé' && option?.classe !== 'X5') return false;

    this.users.update((users) =>
      users.map((item) =>
        item.id === userId && item.etudiant
          ? {
              ...item,
              etudiant: {
                ...item.etudiant,
                progressions: item.etudiant.progressions.map((progression) =>
                  progression.annee === annee ? { ...progression, statut } : progression,
                ),
              },
            }
          : item,
      ),
    );
    return true;
  }

  endTutorat(userId: number) {
    this.users.update((users) =>
      users.map((user) => {
        const tuteur = user.permanent?.tuteur;
        if (user.id !== userId || !tuteur || !this.isActivePeriod(tuteur.dateFin)) {
          return user;
        }

        return {
          ...user,
          permanent: {
            ...user.permanent!,
            tuteur: { ...tuteur, dateFin: this.today() },
          },
        };
      }),
    );
  }

  updateAssignedRoles(userId: number, roles: string[]) {
    const allowed = this.rolesService.roleLibelles();
    const allowedRoles = roles.filter((role) => allowed.includes(role));

    this.users.update((users) =>
      users.map((user) => (user.id === userId ? { ...user, rolesAttribues: allowedRoles } : user)),
    );
  }

  removeAssignedRoleEverywhere(libelle: string) {
    this.users.update((users) =>
      users.map((user) =>
        user.rolesAttribues.includes(libelle)
          ? { ...user, rolesAttribues: user.rolesAttribues.filter((role) => role !== libelle) }
          : user,
      ),
    );
  }

  renameAssignedRoleEverywhere(oldLibelle: string, newLibelle: string) {
    this.users.update((users) =>
      users.map((user) =>
        user.rolesAttribues.includes(oldLibelle)
          ? {
              ...user,
              rolesAttribues: user.rolesAttribues.map((role) =>
                role === oldLibelle ? newLibelle : role,
              ),
            }
          : user,
      ),
    );
  }

  createAcademicYear(draft: AcademicYearDraft) {
    const exists = this.academicYears().some((year) => year.id === draft.id);
    if (exists || !draft.id || draft.fin <= draft.debut) return;

    this.academicYears.update((years) => [
      ...years.map((year) => ({ ...year, enCours: draft.enCours ? false : year.enCours })),
      { ...draft, enCours: !!draft.enCours },
    ]);
    this.generateAnneePromoForYear(draft.id);
  }

  /**
   * Génère les combinaisons promotion·classe d'une nouvelle année :
   * chaque promotion de la dernière année existante monte d'un niveau
   * (les X5 ont fini), et une nouvelle promotion entre en X1
   * (X2032 pour une rentrée en 2027 : année de début + 5).
   */
  private generateAnneePromoForYear(annee: string) {
    const previousYears = [
      ...new Set(this.anneePromoOptions().map((option) => option.annee)),
    ].sort();
    const lastYear = previousYears.filter((year) => year < annee).at(-1);
    if (!lastYear) return;

    const derniereOptions = this.anneePromoOptions().filter((option) => option.annee === lastYear);
    const additions: AnneePromoOption[] = [];

    for (const option of derniereOptions) {
      const niveau = parseInt(option.classe.replace(/\D/g, ''), 10) || 0;
      if (niveau >= 5) continue; // la promotion a fini son cycle

      const classe = `X${niveau + 1}`;
      additions.push({
        id: `${annee}-${option.promotion.toLowerCase()}-${classe.toLowerCase()}`,
        promotion: option.promotion,
        classe,
        annee,
        label: `${option.promotion} • ${classe} • ${annee}`,
      });
    }

    // Nouvelle promotion entrante en X1 : X(année de début + 5).
    const debut = parseInt(annee.split('-')[0], 10);
    if (!Number.isNaN(debut)) {
      const nouvellePromo = `X${debut + 5}`;
      if (
        !additions.some((option) => option.promotion === nouvellePromo && option.classe === 'X1')
      ) {
        additions.push({
          id: `${annee}-${nouvellePromo.toLowerCase()}-x1`,
          promotion: nouvellePromo,
          classe: 'X1',
          annee,
          label: `${nouvellePromo} • X1 • ${annee}`,
        });
      }
    }

    if (additions.length) {
      this.anneePromoOptions.update((options) => [...options, ...additions]);
    }
  }

  setCurrentAcademicYear(id: string) {
    this.academicYears.update((years) =>
      years.map((year) => ({ ...year, enCours: year.id === id })),
    );
  }

  coherenceChecks(): CoherenceCheck[] {
    const students = this.users().filter((user) => user.etudiant);

    return [
      {
        code: 'v_etudiant_sans_progression',
        label: 'Étudiants sans aucune ligne de progression',
        values: students
          .filter((user) => user.etudiant!.progressions.length === 0)
          .map((user) => this.displayName(user)),
      },
      {
        code: 'v_parent_est_son_propre_enfant',
        label: 'Comptes parents de leur propre profil étudiant',
        values: this.users()
          .filter((user) => user.parentLiens.some((link) => link.etudiantId === user.id))
          .map((user) => this.displayName(user)),
      },
      {
        code: 'v_progression_apres_sortie',
        label: 'Progressions après une sortie',
        values: students
          .filter((user) =>
            user
              .etudiant!.progressions.slice(0, -1)
              .some((progression) => TERMINAL_STUDENT_STATUSES.has(progression.statut)),
          )
          .map((user) => this.displayName(user)),
      },
      {
        code: 'v_diplome_hors_derniere_classe',
        label: 'Diplômés hors de la dernière classe',
        values: students
          .filter((user) =>
            user.etudiant!.progressions.some((progression) => {
              const option = this.anneePromoOf(progression);
              return progression.statut === 'Diplômé' && option?.classe !== 'X5';
            }),
          )
          .map((user) => this.displayName(user)),
      },
    ];
  }

  isActivePeriod(dateFin?: string): boolean {
    return !dateFin || dateFin >= this.today();
  }

  today(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private normalizeDraft(draft: AdminUserDraft): AdminUserDraft {
    return {
      nom: draft.nom.trim(),
      prenom: draft.prenom.trim(),
      email: draft.email.trim(),
      email2: draft.email2?.trim(),
      telephone1: draft.telephone1.trim(),
      telephone2: draft.telephone2?.trim(),
      status: draft.status,
      etudiant: draft.etudiant
        ? {
            ...draft.etudiant,
            progressions: draft.etudiant.progressions.map((progression) => ({
              ...progression,
            })),
          }
        : undefined,
      parentLiens: draft.parentLiens.map((link) => ({ ...link })),
      permanent: draft.permanent
        ? {
            ...draft.permanent,
            tuteur: draft.permanent.tuteur ? { ...draft.permanent.tuteur } : undefined,
            responsableDepartements: draft.permanent.responsableDepartements.map(
              (responsabilite) => ({ ...responsabilite }),
            ),
          }
        : undefined,
      vacataire: draft.vacataire ? { ...draft.vacataire } : undefined,
      rolesAttribues: [...draft.rolesAttribues],
    };
  }

  private cloneUser(user: AdminUser): AdminUser {
    return { ...this.normalizeDraft(user), id: user.id };
  }
}
