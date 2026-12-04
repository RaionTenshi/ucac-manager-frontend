import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { DEPARTEMENT_OPTIONS, NATIONALITE_OPTIONS, SITE_OPTIONS } from '../admin-users.data';
import { AdminUser, StatutProgression, TypeParent, UserFormResult } from '../admin-users.model';
import { AdminUsersService } from '../admin-users.service';

export type UserEditMode = 'create' | 'edit';

interface ParentRow {
  mode: 'existing' | 'new';
  parentId: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  typeParent: TypeParent;
}

@Component({
  imports: [],
  selector: 'app-user-edit-modal',
  styleUrl: './user-edit-modal.scss',
  templateUrl: './user-edit-modal.html',
})
export class UserEditModal {
  service = inject(AdminUsersService);

  user = input<AdminUser | null>(null);
  mode = input<UserEditMode>('edit');

  closed = output<void>();
  saved = output<UserFormResult>();

  departementOptions = DEPARTEMENT_OPTIONS;
  nationaliteOptions = NATIONALITE_OPTIONS;
  siteOptions = SITE_OPTIONS;
  typeParentOptions: TypeParent[] = ['Père', 'Mère', 'Tuteur'];
  statutOptions: StatutProgression[] = [
    'En cours',
    'Promu',
    'Redouble',
    'Démissionnaire',
    'Diplômé',
  ];

  // ---- Compte ----
  nom = signal('');
  prenom = signal('');
  email = signal('');
  email2 = signal('');
  telephone1 = signal('');
  telephone2 = signal('');
  actif = signal(true);

  // ---- Choix du profil (création, un seul) ----
  profileChoice = signal<'' | 'etudiant' | 'permanent' | 'vacataire'>('');

  // ---- Profil étudiant ----
  sexe = signal<'M' | 'F'>('M');
  dateNaissance = signal('');
  lieuNaissance = signal('');
  nationalite = signal('');
  site = signal('');
  matricule = signal('');

  // Première progression (création) / ajout (édition)
  progAnnee = signal('');
  progAnneePromoId = signal('');
  progStatut = signal<StatutProgression>('En cours');

  // ---- Profil permanent ----
  dateEmbauche = signal('');
  isTuteur = signal(false);
  tuteurDateFin = signal('');
  responsableDepartements = signal<string[]>([]);
  responsableDateDebut = signal('');

  // ---- Profil vacataire ----
  qualification = signal('');
  fonctionActuelle = signal('');
  premiereIntervention = signal('');
  grade = signal('');

  // ---- Parents de l'étudiant (création) ----
  parentRows = signal<ParentRow[]>([]);
  createParentFormOpen = signal(false);
  cpMode = signal<'existing' | 'new'>('existing');
  cpParentId = signal(0);
  cpType = signal<TypeParent>('Tuteur');
  cpNom = signal('');
  cpPrenom = signal('');
  cpEmail = signal('');
  cpTelephone = signal('');
  cpError = signal('');

  // ---- Ajout de lien parent (édition, utilisateur étudiant) ----
  parentFormOpen = signal(false);
  parentMode = signal<'existing' | 'new'>('existing');
  parentId = signal(0);
  parentType = signal<TypeParent>('Tuteur');
  parentError = signal('');
  newParentNom = signal('');
  newParentPrenom = signal('');
  newParentEmail = signal('');
  newParentTelephone = signal('');

  // ---- Ajout de lien enfant (édition) ----
  childStudentId = signal(0);
  childType = signal<TypeParent>('Tuteur');
  childError = signal('');

  private initialized = false;

  constructor() {
    effect(() => {
      if (this.initialized) return;
      const user = this.user();
      if (this.mode() === 'edit' && !user) return;
      this.initialized = true;

      if (!user) return;

      this.nom.set(user.nom);
      this.prenom.set(user.prenom);
      this.email.set(user.email);
      this.email2.set(user.email2 ?? '');
      this.telephone1.set(user.telephone1);
      this.telephone2.set(user.telephone2 ?? '');
      this.actif.set(user.status);

      if (user.etudiant) {
        this.sexe.set(user.etudiant.sexe);
        this.dateNaissance.set(user.etudiant.dateNaissance);
        this.lieuNaissance.set(user.etudiant.lieuNaissance);
        this.nationalite.set(user.etudiant.nationalite);
        this.site.set(user.etudiant.site);
        this.matricule.set(user.etudiant.matricule);
      }

      if (user.permanent) {
        this.dateEmbauche.set(user.permanent.dateEmbauche);
        this.isTuteur.set(!!user.permanent.tuteur);
        this.tuteurDateFin.set(user.permanent.tuteur?.dateFin ?? '');
        this.responsableDepartements.set(
          user.permanent.responsableDepartements.map((item) => item.departement),
        );
        this.responsableDateDebut.set(user.permanent.responsableDepartements[0]?.dateDebut ?? '');
      }

      if (user.vacataire) {
        this.qualification.set(user.vacataire.qualification);
        this.fonctionActuelle.set(user.vacataire.fonctionActuelle ?? '');
        this.premiereIntervention.set(user.vacataire.premiereIntervention);
        this.grade.set(user.vacataire.grade ?? '');
      }
    });
  }

  // ---- Visibilité des sections ----

  showEtudiant = computed(() =>
    this.mode() === 'create' ? this.profileChoice() === 'etudiant' : !!this.user()?.etudiant,
  );
  showPermanent = computed(() =>
    this.mode() === 'create' ? this.profileChoice() === 'permanent' : !!this.user()?.permanent,
  );
  showVacataire = computed(() =>
    this.mode() === 'create' ? this.profileChoice() === 'vacataire' : !!this.user()?.vacataire,
  );

  title = computed(() =>
    this.mode() === 'create'
      ? 'Ajouter un utilisateur'
      : `Modifier — ${this.user() ? this.service.displayName(this.user()!) : ''}`,
  );

  // ---- Progression ----

  academicYears = this.service.academicYears;

  yearOptions = computed(() => {
    if (this.mode() === 'create') {
      return [...this.service.academicYears()].sort((a, b) => b.id.localeCompare(a.id));
    }
    const user = this.user();
    return user ? this.service.availableProgressionYears(user) : [];
  });

  progOptions = computed(() => this.service.anneePromoOptionsForYear(this.progAnnee()));

  canAddProgression = computed(() => {
    const user = this.user();
    return !!user && this.service.canAddProgression(user) && this.yearOptions().length > 0;
  });

  existingProgressions = computed(() =>
    [...(this.user()?.etudiant?.progressions ?? [])].sort((a, b) => b.annee.localeCompare(a.annee)),
  );

  openEditProgression() {
    const firstYear = this.yearOptions()[0];
    this.progAnnee.set(firstYear?.id ?? '');
    this.progAnneePromoId.set('');
    this.progStatut.set('En cours');
  }

  onProgAnneeChange(value: string) {
    this.progAnnee.set(value);
    this.progAnneePromoId.set('');
  }

  addProgressionLine() {
    const user = this.user();
    if (!user || !this.progAnnee() || !this.progAnneePromoId()) return;

    this.service.addProgression(user.id, {
      annee: this.progAnnee(),
      anneePromoId: this.progAnneePromoId(),
      statut: this.progStatut(),
    });
    this.progAnneePromoId.set('');
    this.progStatut.set('En cours');
  }

  promotionOf(anneePromoId: string): string {
    return this.service.anneePromoById(anneePromoId)?.promotion ?? '—';
  }

  classeOf(anneePromoId: string): string {
    return this.service.anneePromoById(anneePromoId)?.classe ?? '—';
  }

  // ---- Liens familiaux ----

  parents = computed(() => {
    const user = this.user();
    return user ? this.service.parentsOf(user) : [];
  });

  children = computed(() => {
    const user = this.user();
    return user ? this.service.childrenOf(user) : [];
  });

  studentOptions = computed(() =>
    this.service
      .users()
      .filter((user) => !!user.etudiant && user.id !== this.user()?.id)
      .sort((a, b) => this.service.displayName(a).localeCompare(this.service.displayName(b), 'fr')),
  );

  parentCandidates = computed(() => {
    const alreadyLinked = new Set(this.parents().map((item) => item.parent.id));
    return this.service
      .users()
      .filter((user) => user.id !== this.user()?.id && !alreadyLinked.has(user.id))
      .sort((a, b) => this.service.displayName(a).localeCompare(this.service.displayName(b), 'fr'));
  });

  openParentForm() {
    this.parentMode.set('existing');
    this.parentId.set(this.parentCandidates()[0]?.id ?? 0);
    this.parentType.set('Tuteur');
    this.parentError.set('');
    this.newParentNom.set('');
    this.newParentPrenom.set('');
    this.newParentEmail.set('');
    this.newParentTelephone.set('');
    this.parentFormOpen.set(true);
  }

  addParentLink() {
    const user = this.user();
    if (!user) return;

    const etudiantId = user.id;
    const type = this.parentType();

    if (this.service.parentTypeTaken(etudiantId, type, this.parentId() || undefined)) {
      this.parentError.set(`Cet étudiant a déjà un ${type.toLowerCase()}.`);
      return;
    }

    if (this.parentMode() === 'existing') {
      if (!this.parentId()) {
        this.parentError.set('Choisis un compte existant.');
        return;
      }
      this.service.addParentLink(this.parentId(), { etudiantId, typeParent: type });
    } else {
      if (!this.newParentNom().trim() || !this.newParentPrenom().trim()) {
        this.parentError.set('Nom et prénom sont obligatoires.');
        return;
      }
      this.service.addParentAccountAndLink(
        {
          nom: this.newParentNom(),
          prenom: this.newParentPrenom(),
          email: this.newParentEmail(),
          telephone1: this.newParentTelephone(),
          status: true,
        },
        { etudiantId, typeParent: type },
      );
    }

    this.parentFormOpen.set(false);
  }

  addChildLink() {
    const user = this.user();
    if (!user) return;

    const studentId = this.childStudentId();
    const type = this.childType();

    if (!studentId) {
      this.childError.set('Choisis un étudiant.');
      return;
    }
    if (studentId === user.id) {
      this.childError.set('Un compte ne peut pas être parent de lui-même.');
      return;
    }
    if (user.parentLiens.some((link) => link.etudiantId === studentId)) {
      this.childError.set('Cet enfant est déjà lié à ce compte.');
      return;
    }
    if (this.service.parentTypeTaken(studentId, type, user.id)) {
      this.childError.set(`Cet étudiant a déjà un ${type.toLowerCase()}.`);
      return;
    }

    this.service.addParentLink(user.id, { etudiantId: studentId, typeParent: type });
    this.childError.set('');
    this.childType.set('Tuteur');
  }

  // ---- Création : lignes parents ----

  openCreateParentForm() {
    this.cpMode.set('existing');
    this.cpParentId.set(this.parentCandidates()[0]?.id ?? 0);
    this.cpType.set('Tuteur');
    this.cpNom.set('');
    this.cpPrenom.set('');
    this.cpEmail.set('');
    this.cpTelephone.set('');
    this.cpError.set('');
    this.createParentFormOpen.set(true);
  }

  parentRowLabel(row: ParentRow): string {
    if (row.mode === 'existing') {
      const user = this.service.users().find((item) => item.id === row.parentId);
      return user ? this.service.displayName(user) : `Compte #${row.parentId}`;
    }
    return `${row.prenom} ${row.nom}`.trim();
  }

  addParentRow() {
    const type = this.cpType();
    const rows = this.parentRows();

    if (type !== 'Tuteur' && rows.some((row) => row.typeParent === type)) {
      this.cpError.set(`Un seul ${type.toLowerCase()} par étudiant.`);
      return;
    }

    if (this.cpMode() === 'existing') {
      const parentId = this.cpParentId();
      if (!parentId) {
        this.cpError.set('Choisis un compte existant.');
        return;
      }
      if (rows.some((row) => row.mode === 'existing' && row.parentId === parentId)) {
        this.cpError.set('Ce compte est déjà ajouté.');
        return;
      }
      this.parentRows.update((items) => [
        ...items,
        {
          mode: 'existing',
          parentId,
          nom: '',
          prenom: '',
          email: '',
          telephone: '',
          typeParent: type,
        },
      ]);
    } else {
      if (!this.cpNom().trim() || !this.cpPrenom().trim()) {
        this.cpError.set('Nom et prénom sont obligatoires.');
        return;
      }
      this.parentRows.update((items) => [
        ...items,
        {
          mode: 'new',
          parentId: 0,
          nom: this.cpNom().trim(),
          prenom: this.cpPrenom().trim(),
          email: this.cpEmail().trim(),
          telephone: this.cpTelephone().trim(),
          typeParent: type,
        },
      ]);
    }

    this.createParentFormOpen.set(false);
  }

  removeParentRow(index: number) {
    this.parentRows.update((rows) => rows.filter((_, i) => i !== index));
  }

  // ---- Validation ----

  errors = computed(() => {
    const errors: string[] = [];
    const create = this.mode() === 'create';

    if (!this.nom().trim()) errors.push('Le nom est obligatoire.');
    if (!this.email().trim()) errors.push('L’email principal est obligatoire.');
    if (!this.telephone1().trim()) errors.push('Le téléphone 1 est obligatoire.');

    if (create && !this.profileChoice()) {
      errors.push('Choisis un profil à créer.');
    }

    if (this.showEtudiant()) {
      if (!this.dateNaissance()) errors.push('La date de naissance est obligatoire.');
      if (!this.lieuNaissance().trim()) errors.push('Le lieu de naissance est obligatoire.');
      if (!this.nationalite()) errors.push('La nationalité est obligatoire.');
      if (!this.site()) errors.push('Le site est obligatoire.');
      if (!this.matricule().trim()) errors.push('Le matricule est obligatoire.');
      if (create) {
        if (!this.progAnnee()) errors.push('L’année de la première progression est obligatoire.');
        if (!this.progAnneePromoId()) {
          errors.push('La promotion/classe de la première progression est obligatoire.');
        }
      }
    }

    if (this.showPermanent()) {
      if (!this.dateEmbauche()) errors.push("La date d'embauche est obligatoire.");
      if (this.responsableDepartements().length && !this.responsableDateDebut()) {
        errors.push('La date de début de responsabilité est obligatoire.');
      }
    }

    if (this.showVacataire()) {
      if (!this.qualification().trim()) errors.push('La qualification est obligatoire.');
      if (!this.premiereIntervention()) {
        errors.push('La première intervention est obligatoire.');
      }
    }

    return [...new Set(errors)];
  });

  isValid = computed(() => this.errors().length === 0);

  toggleDepartement(departement: string) {
    this.responsableDepartements.update((items) =>
      items.includes(departement)
        ? items.filter((item) => item !== departement)
        : [...items, departement],
    );
  }

  save() {
    if (!this.isValid()) return;

    const user = this.user();
    const create = this.mode() === 'create';
    const result: UserFormResult = {
      account: {
        nom: this.nom(),
        prenom: this.prenom(),
        email: this.email(),
        email2: this.email2() || undefined,
        telephone1: this.telephone1(),
        telephone2: this.telephone2() || undefined,
        status: this.actif(),
      },
    };

    if (this.showEtudiant()) {
      result.etudiant = {
        sexe: this.sexe(),
        dateNaissance: this.dateNaissance(),
        lieuNaissance: this.lieuNaissance().trim(),
        nationalite: this.nationalite(),
        site: this.site(),
        matricule: this.matricule().trim(),
        progressions: create
          ? [
              {
                annee: this.progAnnee(),
                anneePromoId: this.progAnneePromoId(),
                statut: 'En cours' as StatutProgression,
              },
            ]
          : (user?.etudiant?.progressions ?? []),
      };
    }

    if (this.showPermanent()) {
      result.permanent = {
        dateEmbauche: this.dateEmbauche(),
        tuteur: this.isTuteur()
          ? this.tuteurDateFin()
            ? { dateFin: this.tuteurDateFin() }
            : {}
          : undefined,
        responsableDepartements: this.responsableDepartements().map((departement) => ({
          departement,
          dateDebut: this.responsableDateDebut(),
        })),
      };
    }

    if (this.showVacataire()) {
      result.vacataire = {
        qualification: this.qualification().trim(),
        fonctionActuelle: this.fonctionActuelle().trim() || undefined,
        premiereIntervention: this.premiereIntervention(),
        grade: this.grade().trim() || undefined,
      };
    }

    if (create && this.profileChoice() === 'etudiant' && this.parentRows().length) {
      result.parents = this.parentRows().map((row) =>
        row.mode === 'existing'
          ? { parentId: row.parentId, typeParent: row.typeParent }
          : {
              account: {
                nom: row.nom,
                prenom: row.prenom,
                email: row.email,
                telephone1: row.telephone,
                status: true,
              },
              typeParent: row.typeParent,
            },
      );
    }

    this.saved.emit(result);
  }

  close() {
    this.closed.emit();
  }
}
