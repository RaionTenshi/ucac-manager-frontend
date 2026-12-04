import { Component, computed, inject, signal } from '@angular/core';
import { SelectField } from '../../shared/components/atoms/select-field/select-field';
import { HasPermission } from '../../shared/directives/has-permission.directive';
import { AdminUser, PermanentFilter, StatutProgression, UserFormResult } from './admin-users.model';
import { AdminUsersService } from './admin-users.service';
import { UserDetailModal } from './user-detail-modal/user-detail-modal';
import { UserEditModal } from './user-edit-modal/user-edit-modal';

type StatusFilter = 'Tous' | 'Actifs' | 'Inactifs';

@Component({
  imports: [SelectField, HasPermission, UserDetailModal, UserEditModal],
  selector: 'app-admin-users',
  styleUrl: './admin-users.scss',
  templateUrl: './admin-users.html',
})
export class AdminUsers {
  service = inject(AdminUsersService);

  users = this.service.users;
  query = signal('');
  statusFilter = signal<StatusFilter | ''>('Tous');
  statusOptions: StatusFilter[] = ['Tous', 'Actifs', 'Inactifs'];
  activeTab = signal<'students' | 'parents' | 'permanents' | 'vacataires'>('students');
  createOpen = signal(false);
  situationFilter = signal<StatutProgression | 'Toutes' | ''>('Toutes');
  siteFilter = signal('');
  entryYearFilter = signal('');
  permanentFilter = signal<PermanentFilter>('all');
  editingUserId = signal<number | null>(null);
  detailUserId = signal<number | null>(null);

  readonly situationOptions: Array<StatutProgression | 'Toutes'> = [
    'Toutes',
    'En cours',
    'Promu',
    'Redouble',
    'Démissionnaire',
    'Diplômé',
  ];

  readonly permanentFilterOptions: Array<{ value: PermanentFilter; label: string }> = [
    { value: 'all', label: 'Tous les permanents' },
    { value: 'activeTutors', label: 'Tuteurs en cours' },
    { value: 'endedTutors', label: 'Tutorat terminé' },
    { value: 'withoutTutor', label: 'Sans tutorat' },
  ];

  readonly tabOptions: Array<{
    id: 'students' | 'parents' | 'permanents' | 'vacataires';
    label: string;
  }> = [
    { id: 'students', label: 'Étudiants' },
    { id: 'parents', label: 'Parents' },
    { id: 'permanents', label: 'Permanents' },
    { id: 'vacataires', label: 'Vacataires' },
  ];

  editingUser = computed(
    () => this.users().find((user) => user.id === this.editingUserId()) ?? null,
  );

  detailUser = computed(() => this.users().find((user) => user.id === this.detailUserId()) ?? null);

  detailOpen = computed(() => this.detailUserId() !== null);

  tabCounts = computed<Record<'students' | 'parents' | 'permanents' | 'vacataires', number>>(
    () => ({
      students: this.users().filter((user) => !!user.etudiant).length,
      parents: this.users().filter((user) => user.parentLiens.length > 0).length,
      permanents: this.users().filter((user) => !!user.permanent).length,
      vacataires: this.users().filter((user) => !!user.vacataire).length,
    }),
  );

  siteOptions = computed(() => [
    ...new Set(
      this.users()
        .map((user) => user.etudiant?.site)
        .filter((site): site is string => !!site),
    ),
  ]);

  entryYearOptions = computed(() => [
    ...new Set(
      this.users()
        .map((user) => this.service.entryYearOf(user))
        .filter((year): year is string => !!year),
    ),
  ]);

  filteredUsers = computed(() => {
    const query = this.query().trim().toLowerCase();
    const status = this.statusFilter();
    const situation = this.situationFilter();
    const site = this.siteFilter();
    const entryYear = this.entryYearFilter();
    const permanentFilter = this.permanentFilter();
    const tab = this.activeTab();
    const isStudents = tab === 'students';

    return this.users()
      .filter((user) => {
        if (tab === 'students') return !!user.etudiant;
        if (tab === 'parents') return user.parentLiens.length > 0;
        if (tab === 'permanents') return !!user.permanent;
        return !!user.vacataire;
      })
      .filter((user) => {
        const matchesStatus =
          status === 'Tous' || status === '' || (status === 'Actifs') === user.status;
        const matchesSituation =
          !isStudents ||
          situation === 'Toutes' ||
          situation === '' ||
          this.service.studentSituationOf(user) === situation;
        const matchesSite = !isStudents || !site || user.etudiant?.site === site;
        const matchesEntryYear =
          !isStudents || !entryYear || this.service.entryYearOf(user) === entryYear;
        const matchesPermanent =
          tab !== 'permanents' || this.matchesPermanentFilter(user, permanentFilter);
        const matchesQuery = !query || this.searchableText(user).includes(query);

        return (
          matchesStatus &&
          matchesSituation &&
          matchesSite &&
          matchesEntryYear &&
          matchesPermanent &&
          matchesQuery
        );
      })
      .sort((a, b) => this.displayName(a).localeCompare(this.displayName(b), 'fr'));
  });

  setTab(tab: 'students' | 'parents' | 'permanents' | 'vacataires') {
    this.activeTab.set(tab);
    this.situationFilter.set('Toutes');
    this.siteFilter.set('');
    this.entryYearFilter.set('');
    this.permanentFilter.set('all');
  }

  displayName(user: AdminUser) {
    return this.service.displayName(user);
  }

  phonesLabel(user: AdminUser) {
    return [user.telephone1, user.telephone2].filter(Boolean).join(' · ') || '—';
  }

  tutoratLabel(user: AdminUser) {
    const tuteur = user.permanent?.tuteur;
    if (!tuteur) return 'Pas tuteur';
    return this.service.isActivePeriod(tuteur.dateFin)
      ? 'En cours'
      : `Terminé le ${tuteur.dateFin}`;
  }

  childrenOf(user: AdminUser) {
    return this.service.childrenOf(user);
  }

  autresProfils(user: AdminUser): string[] {
    return this.service.profilesOf(user).filter((profile) => profile !== 'Parent');
  }

  openCreate() {
    this.createOpen.set(true);
  }

  closeCreate() {
    this.createOpen.set(false);
  }

  saveCreate(result: UserFormResult) {
    const newId = this.service.createAccount({
      ...result.account,
      etudiant: result.etudiant,
      permanent: result.permanent,
      vacataire: result.vacataire,
      parentLiens: result.parentLiens ?? [],
      rolesAttribues: [],
    });

    for (const parent of result.parents ?? []) {
      if (parent.parentId) {
        this.service.addParentLink(parent.parentId, {
          etudiantId: newId,
          typeParent: parent.typeParent,
        });
      } else if (parent.account) {
        this.service.addParentAccountAndLink(parent.account, {
          etudiantId: newId,
          typeParent: parent.typeParent,
        });
      }
    }

    this.closeCreate();
  }

  openUser(user: AdminUser) {
    this.detailUserId.set(user.id);
  }

  closeDetail() {
    this.detailUserId.set(null);
  }

  selectUser(id: number) {
    this.detailUserId.set(id);
  }

  saveRoles(roles: string[]) {
    const user = this.detailUser();
    if (user) this.service.updateAssignedRoles(user.id, roles);
  }

  openEdit(user: AdminUser) {
    this.editingUserId.set(user.id);
  }

  closeEdit() {
    this.editingUserId.set(null);
  }

  saveEdit(result: UserFormResult) {
    const user = this.editingUser();
    if (!user) return;

    this.service.updateAccount(user.id, {
      ...result.account,
      etudiant: result.etudiant ?? user.etudiant,
      permanent: result.permanent ?? user.permanent,
      vacataire: result.vacataire ?? user.vacataire,
      parentLiens: user.parentLiens,
      rolesAttribues: user.rolesAttribues,
    });
    this.closeEdit();
  }

  toggleStatus(user: AdminUser) {
    this.service.toggleStatus(user.id);
  }

  private matchesPermanentFilter(user: AdminUser, filter: PermanentFilter) {
    if (!user.permanent) return false;
    const hasTutor = !!user.permanent.tuteur;
    const active = hasTutor && this.service.isActivePeriod(user.permanent.tuteur?.dateFin);

    if (filter === 'activeTutors') return active;
    if (filter === 'endedTutors') return hasTutor && !active;
    if (filter === 'withoutTutor') return !hasTutor;
    return true;
  }

  private searchableText(user: AdminUser) {
    return [
      this.displayName(user),
      user.nom,
      user.prenom,
      user.email,
      user.email2,
      user.telephone1,
      user.telephone2,
      user.etudiant?.matricule,
      user.etudiant?.site,
      ...this.service.profilesOf(user),
      ...this.service.effectiveRolesOf(user),
      ...user.rolesAttribues,
      ...this.service.departmentsOf(user),
      this.service.currentPromotionOf(user),
      this.service.studentSituationOf(user),
      this.service.entryYearOf(user),
      ...this.service.childrenOf(user).map((item) => this.displayName(item.student)),
      ...this.service.parentsOf(user).map((item) => this.displayName(item.parent)),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
  }
}
