# School Management App: Project Specification

Institut Ucac-Icam · Version 1.3 · 22 December 2026

## 1. About this document

This document says what the school management app must do. It does not say how to build it: a separate `Plan.md` will be written for each module with the technical choices.

It is the reference for developing the backend, the frontend and the reworked database, module by module. The project is agile, so requirements can be added or changed, but any change is made here first.

### 1.1 How to read it

- Each requirement has a fixed identifier, such as `PRS-04`. Plans, code, tests and commits refer to it. An identifier is never reused. A dropped requirement stays in the list, marked as removed, and a settled assumption or open point is marked as closed.
- A tag such as [A3] means the requirement rests on a working assumption that the school has not confirmed yet. All assumptions are listed in section 10.
- Questions without an answer are in section 11, with what to do in the meantime.
- "Authorised person" always means a user whose role has the right permission, with a scope that covers the item concerned.
- "Done when" lists the situations that must work before a module is considered finished.

### 1.2 Version history

| Version | Date | Changes |
|---|---|---|
| 1.0 | 17 December 2026 | First version |
| 1.1 | 20 December 2026 | App limited to department X in Douala; initial roles; permanent contracts have no end date until departure; contracts are ended only after reassignment; no code for teacher-run presence; evaluations are no longer planned |
| 1.2 | 20 December 2026 | An activity takes place in one or more sessions; sessions carry the date, time, staff and presence |
| 1.3 | 22 December 2026 | The next year is prepared while planned: closing a year prepares the next one (placements and enrolments), programme, activities and sessions are planned before opening, and opening makes the prepared year visible |

## 2. The project

### 2.1 Context

The school already has a PostgreSQL database, recently redesigned, but no backend and no frontend. The database is a good base. It also has gaps and differs from what the school wants in several places, listed in section 9. It is being reworked module by module, and each module is completed with its backend, its screens and its tests before it is considered finished.

### 2.2 Goals

1. Run an academic year from opening to closing: programme, activities, presence, evaluations, yearly results.
2. Know at any time what was planned and what really happened.
3. Know what each department spends, and what the school owes each vacataire.
4. Give students, parents and staff direct access to the information that concerns them, and nothing more.
5. Never lose information, and always know who changed what.

### 2.3 Scope

| In scope | Out of scope for now |
|---|---|
| School structure, people, contracts, accounts, roles | Course reviews by students (appréciations) |
| Academic years and student progression | Class briefings |
| Course programmes, activities, groups | Internship and company management |
| Presence of students and staff | Room booking |
| Evaluations, notes, results | Disputing a note inside the app |
| Report cards, letters, certificates | Planning of tutor–company visits (only their cost is tracked) |
| Budgets, expenses, amounts owed to vacataires | Students' contributions to promotion outings |
| Equipment: stock, loans, purchases | Recording payments made to vacataires (see O1) |
| Notifications and audit log | Analysis of comments by chatbot |
| Data of department X in Douala | Other departments and sites (see 2.4) |

### 2.4 Who it is for

The app is made for department X of the Douala campus only. Its users are the students, staff and parents of that department.

- The existing database also holds data from other departments and sites. The parts the app uses are being cleaned so that they contain only department X in Douala, and a new seed is being prepared with that data alone.
- The structure stays general. Sites, departments, classes and promotions remain lists, and no site or department name is written in the code. Another department or site can be added later by inserting its data, without changing the structure.
- The features only need to work for department X in Douala. Rules that would differ elsewhere, such as note calculations and yearly results, are written for X only.

### 2.5 Fixed constraints

| Subject | Constraint |
|---|---|
| Backend | Java, Spring Boot |
| Database | PostgreSQL, starting from the existing redesigned database |
| Login | Keycloak, used only for authentication |
| Frontend | Angular web app that can be installed on a phone (PWA) |
| Hosting | The school's own server |
| Users | Department X, Douala campus |
| Languages | App in French and English |
| Deadline | Full project finished before 15 January 2027 |

## 3. Who uses the app

Roles are data: the administrator creates and adjusts them in the app. The app starts with the roles below. Others, such as tutor or assistante, can be added later without any change to the app.

| Role | Main use of the app |
|---|---|
| Administrator | Accounts, roles, school structure, academic years |
| Student | Own timetable, presence, notes, documents, equipment requests |
| Staff | Any staff member, permanent or vacataire: hosts sessions and runs their presence |
| Parent | Follows their own child, read-only |
| Responsable de formation | Programme, yearly results, budget and approvals of the department |
| Responsable des notes | Imports and publishes notes |
| Responsable du matériel | Catalogue, stock, loans, purchase proposals |
| Pilote | Follow-up of one promotion |
| Co-pilote | Assists the Pilote of the same promotion |
| Delegate | A student who represents the promotion and organises its outing |
| Former student | A student who graduated or left: own history, read-only, and document requests |

A person can hold several roles: a delegate is also a student, and a Pilote is also staff.

A user's rights come from three sources, which add up:

1. **Their roles**, each made of permissions with a scope (`ACC-06` to `ACC-09`).
2. **Their assignment to a session**, for the staff member who hosts it (`ACC-10`).
3. **Who they are**: a student sees their own data, a parent sees their child's.

## 4. Rules that apply everywhere

- **GEN-01** Nothing is ever deleted. An item that is no longer used is archived, with the date and the author. It leaves the normal lists and the choices offered, but stays visible in the history.
- **GEN-02** A fact that has been recorded (a decision, a stock movement, a generated document, an audit entry) is never modified. A mistake is corrected by adding a new entry that cancels or replaces it.
- **GEN-03** An item planned for a date can be changed or cancelled only before it starts. Once it has started or is past, it is locked.
- **GEN-04** A person with a special permission can correct a locked item while the academic year is open. They must give a reason, and the previous value is kept.
- **GEN-05** Locking does not block the normal follow-up of a session: signing, the teacher's final check, marking it "not held", importing its notes, recording its cost.
- **GEN-06** Academic data is written in two phases. While a year is **planned** (after the previous year is closed, before it is opened), authorised people prepare it: placements of promotions, enrolment of students, programme, activities and sessions. While it is **open**, they run it: presence, notes, results, departures and the corrections allowed by `GEN-04`. Nothing academic can be written in a **closed** year. Accounts, contracts, budgets and equipment do not depend on the state of the year. [A1]
- **GEN-07** Hours, stock, balances and calculated notes are always worked out from the recorded facts. Nobody can type them in.
- **GEN-08** When the app refuses an action, it says which rule prevents it, in the user's language.
- **GEN-09** Two people acting at the same moment can never break a limit together, for example by lending the last item twice or spending the same remaining budget.

## 5. Modules

Modules are presented in the order in which they will be built (section 9.1), except notifications and the audit log, which serve all the others.

### 5.1 School structure (STR)

The frame that every other module relies on.

- **STR-01** Manage sites. At launch there is one: Douala.
- **STR-02** Manage departments. At launch there is one: X.
- **STR-03** Manage classes (X1 to X5, for example). A class belongs to a department and has a level and a cycle.
- **STR-04** Manage promotions (X2028, for example). A promotion belongs to a department.
- **STR-05** For each academic year, a promotion is in one class and a class has one promotion. A promotion moves up one level each year: X2028 is in X3, then X4, then X5.
- **STR-06** Manage specialties (GL, Cybersecurity, Data/AI, Infra, IoT/Robotics) and say which classes have them (X4 and X5 today).
- **STR-07** Manage the buildings of each site, with their position and the radius in which students can sign their presence.

**Done when**

- A department, its classes and its promotions can be created and then archived without breaking past years.
- The app refuses to put a promotion in a class of another department, or to make it skip a level.

### 5.2 People and contracts (USR)

- **USR-01** A person is recorded once, whatever their situation. A graduate who becomes a vacataire keeps the same record.
- **USR-02** A record holds identity, birth date, sex, nationalities, phone numbers and email addresses.
- **USR-03** There are two main types of user: students and staff. Parents are a third, linked to students.
- **USR-04** Creating a student also creates their first progression line, in a promotion of the planned or open year. One cannot exist without the other.
- **USR-05** A student has a unique registration number (matricule).
- **USR-06** A staff member has at least one contract. A contract states its type (permanent or vacataire) and its start date. A vacataire contract always has an end date. A permanent contract has none: its end date stays empty until the person leaves, and is then filled in as described in `USR-09`.
- **USR-07** A vacataire contract also states the category (Professional, Academic, Alumni), the position held outside the school, and the hourly rate.
- **USR-08** The hourly rate can no longer change once hours have been counted under the contract. A new rate means a new contract.
- **USR-09** A vacataire contract can be terminated before its end date, and a permanent contract is ended when the person leaves, in the same way: with a date and a reason, and only once the staff member is no longer assigned to any session after that date. The app lists those sessions so that someone else can be assigned to them first. Until then, an administrator can deactivate the person's account so they can no longer use the app (`ACC-17`).
- **USR-10** A contract is renewed by creating a new one that starts after the previous one. The old contract is unchanged. Two contracts of the same type cannot overlap.
- **USR-11** Qualifications and areas of expertise can be recorded for staff.
- **USR-12** A parent is linked to one or more students as father, mother or guardian. One parent per student is the main contact.
- **USR-13** People can be created one by one in a form, or in bulk from an Excel file. If the file has any error, nothing is saved and every error is listed with its line.

**Done when**

- A file of 100 students with 2 errors creates nobody and shows both errors. The corrected file creates all 100, each with a progression line.
- A vacataire whose contract ended in June gets a new contract in September, and both are visible.
- A permanent contract is saved without an end date. When the person leaves, the end date is filled in and their staff access stops on that date.
- Terminating the contract of a teacher still assigned to next week's sessions is refused and lists them. Once they are reassigned, it works.

### 5.3 Accounts, roles and permissions (ACC)

**Accounts**

- **ACC-01** Keycloak handles login, logout, forgotten passwords and choosing a password. The app never sees or stores a password.
- **ACC-02** Accounts are created in the app, which passes them to Keycloak. The administrator never has to open Keycloak.
- **ACC-03** The administrator chooses which people to invite, one by one or a whole selection, such as a promotion. Each receives an email to choose their password. An invitation can be sent again.
- **ACC-04** The state of each account is visible: not invited, invited, active, deactivated.
- **ACC-05** An account needs a unique email address. People who cannot be invited because theirs is missing or shared are listed.

**Roles and permissions**

- **ACC-06** Permissions are a fixed list. They cannot be created, changed or removed from the app, only grouped into roles.
- **ACC-07** Roles are created, changed and archived in the app. They are managed entirely by the app and are not copied to Keycloak.
- **ACC-08** When a permission is added to a role, its scope must be chosen. If the scope needs a target, the target is mandatory.

| Scope | Target to choose |
|---|---|
| Own data | None |
| Own children | None |
| Own promotion | None |
| A given promotion | The promotion |
| A given department | The department |
| A given site | The site |
| The whole school | None |

- **ACC-09** A role is given to a user with a start date and, if known, an end date. Taking it away sets the end date. The app can always tell who held a role at a given time, for example who was delegate of X2028 in 2025-2026. A user can hold several roles.
- **ACC-10** Being assigned to a session is enough for a staff member to see the list of students of its activity, run the presence of that session and set each student's final status. No role or scope has to be changed when they teach another class. These rights start at the assignment and end one day after the session ends. The session then becomes read-only for them.
- **ACC-11** Being assigned to a session does not give the right to import notes. That needs a permission.
- **ACC-12** A role can be reserved for staff.
- **ACC-13** Nobody can change their own roles, and the app always keeps at least one active administrator. [A4]

**Access that changes with the person's situation**

- **ACC-14** When a staff member has no current contract, their staff access is blocked automatically. It returns when a new contract starts. If they are also a parent or a former student, they keep that access. [A5]
- **ACC-15** A parent with an account sees, for their own children only: published notes, presence, and progression with yearly results. They cannot change anything.
- **ACC-16** A student who graduated or left keeps read-only access to their own history and can still request documents.
- **ACC-17** An administrator can deactivate an account at any time. Its open sessions stop working immediately.

**Done when**

- A teacher assigned to X2028 on Monday and X2029 on Tuesday can run both sessions without any change to their role, and cannot see the students of X2027.
- Two days after the session, the same teacher can no longer change a status.
- A parent who tries to open another student's data is refused.
- A role ended in June still appears in the history of that year.

### 5.4 Academic year and student progression (YEA)

**The year**

- **YEA-01** An academic year has a start date and an end date, and two years cannot overlap. Its state is planned, open or closed.
- **YEA-02** Only one year can be open at a time. A closed year can never be reopened.
- **YEA-03** Closing a year and opening the next are two separate actions, usually separated by the holiday. Once a year is closed it is read-only. During the holiday the next year is planned and prepared. What was prepared becomes visible to students, parents and staff only when the year is opened.
- **YEA-04** Closing is refused while the result of any student is undecided. The app lists those students. It also warns about evaluations whose notes are not published. [A6]
- **YEA-05** After closing, the notes and results of the year are final. Corrections must be made before.

**Progression**

- **YEA-06** For each year, a student has at most one progression line. It states the promotion, the class, the site, the specialty if the class has specialties, and the result.
- **YEA-07** The possible results are:

| Result | Meaning | Next year |
|---|---|---|
| Enrolled | The year is in progress, nothing decided yet | Not applicable |
| Promoted | Moves up | Next class, same promotion |
| Repeating | Does the year again | Same class, with the following promotion |
| Graduated | Obtained the diploma, last class only | No new line |
| Left (démissionnaire) | Quit or was excluded | No new line |

- **YEA-08** At the end of the year, the app proposes a result for each student from their notes. An authorised person confirms or changes each proposal, one by one or for a group. Until the rules for the proposal are known, staff decide without one (see O7).
- **YEA-09** If notes are imported again after a result was confirmed, the results of the students affected go back to "to confirm". [A7]
- **YEA-10** Closing a year automatically prepares the next planned year: each promotion is placed in its next class, and the promoted and repeating students of the closed year are enrolled in it. For example, a student of X2028 who repeats X2 is enrolled in X2 again, with X2029. If the next year does not exist yet, closing still succeeds, and a separate "prepare next year" action does the same once the year is created. Opening the year does not change these enrolments: it makes the prepared year live and visible.
- **YEA-11** During the open year, an authorised person can mark a student as having left, with a date and a reason. The student is no longer expected at later sessions. Everything before that date is kept.
- **YEA-12** A student who left can be enrolled again during an open year. They keep the same record and history, and an authorised person chooses the promotion they join.
- **YEA-13** In a class with specialties, each student follows an individual training path (PFI), which gives their specialty. The path exists in version 1.0 for a student who does not yet have the required skills, and 2.0 for one who does. An authorised person can change it during the open year, and the previous one is kept. [A8]
- **YEA-14** The full path of a student, year by year, can be consulted.

**Done when**

- A year with one undecided student cannot be closed, and the app names the student.
- After closing 2026-2027, promoted and repeating students are already enrolled in the right class and promotion of the planned year 2027-2028. Students who graduated or left have no new line. Once 2027-2028 is opened, those enrolments are visible to students and staff.
- A student who left in 2025 returns in 2027 with the same record.

### 5.5 Programme, activities and groups (PRG)

**The programme**

- **PRG-01** The catalogue holds the teaching units (UE) and the modules that make them up. Credits belong to modules, and the credit of a UE is the sum of its modules.
- **PRG-02** If the modules of a UE change, a new version is created. Past programmes keep the old one.
- **PRG-03** The programme of a class states which modules are followed, in which UE, in which semester and, where it applies, for which specialties. It can be defined only for a planned or open year.
- **PRG-04** During the year, a module can be added, replaced or removed as long as it has no past session and no notes.

**Activities**

- **PRG-05** Activity types are a list that authorised people can extend: lecture, TD, TP, Prosit, workshop, conference, project defence, PDD meeting, company outing, promotion outing, tutor–company visit, and so on. A type states whether it belongs to a module, whether it can have a cost, whether it is done in groups, and how presence is taken.
- **PRG-06** An activity is planned for the year with a type, a name, a site and the promotions concerned. A teaching activity also states its module. An activity can state the total hours planned for it, for example 40 hours of English.
- **PRG-19** An activity takes place in one or more sessions. A session is one sitting on one day: a date, a start time, an end time, and the staff members who host it. Workshop BDD has a single 4-hour session; English has a session every week; a three-day outing has three sessions.
- **PRG-07** Activities that are not teaching, such as a promotion outing, have no module.
- **PRG-08** An activity can concern several promotions of the same department, and a session can be hosted by several staff members.
- **PRG-09** The participants are worked out from the promotions, the site and the specialty. They are not listed one by one. [A9]
- **PRG-10** The app refuses to plan two sessions at the same time for the same staff member, or for the same students.
- **PRG-11** A staff member can host a session only if one of their contracts covers its date.
- **PRG-12** Before it starts, a session can be changed, or cancelled with a reason. A cancelled session remains visible.
- **PRG-13** A session that was planned but did not take place is marked "not held". It stays in the history, nobody is counted absent and no pay is due. Its replacement is planned as a new session.
- **PRG-14** For each activity, the app compares the hours planned, the hours of the sessions planned and the hours really done, for staff and for students.
- **PRG-15** Each student and staff member sees their own timetable of sessions. Authorised people see the timetable of a class, a department or a site.

**Groups**

- **PRG-16** Authorised staff create groups within a promotion: Prosit groups, valid for the whole year or for some UEs, and project groups. Students cannot create groups themselves.
- **PRG-17** A student belongs to only one group for the same purpose.
- **PRG-18** When an activity is done in groups, the app records which groups take part. For an individual activity, nothing more than the promotion is recorded.

**Done when**

- A conference for X1 and X2 with two speakers from the staff is planned once and appears in both timetables.
- English is planned once for the year with 40 hours. Its weekly sessions appear in the timetables, and the hours done are compared with the 40 planned.
- Planning a session for a teacher who already hosts another session at the same time is refused, with the name of the first.
- Changing the time of a session that started ten minutes ago is refused, except with the special permission and a reason.

### 5.6 Sessions and presence (PRS)

**How presence works**

- **PRS-01** An activity takes place in one or more sessions (`PRG-19`), and each session has one or more signatures. The number of signatures and the hours each one is worth are set when the session is planned. Together they equal the session's duration. [A10]
- **PRS-02** There are two kinds of session. In both, the student signs by pressing "I am present"; no code is used.

| | Teacher-run | Self-signed |
|---|---|---|
| Opening a signature | A staff member hosting the session opens it | Opens and closes by itself at the planned times |
| What the student does | Presses "I am present" while the signature is open | Presses "I am present" while the signature is open |
| Check | The teacher's final check, which is enough | The student must be within the radius of the registered building |
| Final status | Set by the teacher | Worked out by the app |

- **PRS-03** In a self-signed session, the planned times are usually shortly after the start and shortly before the end, so that students are present throughout.
- **PRS-04** If the student is outside the radius, or their position is not available, the signature is refused and the app says why.

**Two levels of status**

- **PRS-05** Each signature of each student is Present or Absent. It is Absent until the student signs. During the session, the teacher can change it.
- **PRS-06** At the end of a teacher-run session, the teacher sets a final status for each student: Present, Absent or Late. The app fills it in from the signatures, and the teacher corrects it if needed. One day after the session, it becomes final as it stands. [A11]
- **PRS-07** In a self-signed session, the final status is automatic: all signatures made means Present, some means Late, none means Absent. An authorised person can correct it.
- **PRS-08** The status Justified can be set only by a person with a specific permission, with a reason. It can be set after the one-day limit, while the year is open. [A11]
- **PRS-09** The final status decides the hours counted for the student:

| Final status | Hours counted |
|---|---|
| Present | The hours of the signatures that were opened: the full duration when all of them were |
| Late | Only the hours of the signatures made |
| Absent | None |
| Justified | None, but not held against the student |

**Staff hours**

- **PRS-10** In a teacher-run session, opening a signature credits the teacher with the hours that signature is worth. Nobody types in hours.
- **PRS-11** When several staff members host a session, each is credited. In a self-signed session, its staff members are credited with the planned duration, unless the session is marked "not held". [A12]
- **PRS-12** A teacher-run session in which no signature was opened is marked "not held" automatically once the one-day limit has passed. [A13]

**Consulting**

- **PRS-13** Students see their own presence. Authorised people see presence rates and hours by student, class, module and period, and planned hours against real hours for staff.
- **PRS-14** For each signature, the app keeps the time and the result of the location check, but not the student's position. [A14]

**Done when**

- In a 4-hour session with two signatures worth 3 h and 1 h, a student who makes only the first and is left as Late gets 3 hours.
- A student who could not sign because their phone was off is set to Present by the teacher and gets 4 hours.
- In a teacher-run session, a student signs with one press, with no code to type.
- A student at home cannot sign a self-signed session.
- A teacher who opened only the first signature is credited with 3 hours.

### 5.7 Evaluations and notes (EVA)

**Creating evaluations**

- **EVA-01** Removed in version 1.1. Evaluations are not planned as activities.
- **EVA-02** Each year, evaluations are created for the modules of the open year's programme. An evaluation has a type, a coefficient, and a mark saying whether it must be passed to validate the UE. It has no date, duration or presence: students' notes are attached to it.
- **EVA-03** The first version handles these types:

| Type | What is recorded |
|---|---|
| CCTL | Marks per question from Moodle, grouped by competence |
| Project | Defence and deliverables, with group notes and notes between teammates |
| Magistral | Marks for exam questions and practical work (TP), grouped by competence |
| Direct letter | One letter entered as is: TOEIC, ILW, behaviour (Cpt) |

**Calculating**

- **EVA-04** The backend calculates each level from the one below: question or component, competence, evaluation, then module and UE. Results are letters from A to E, and E (fail) exists only for the final result.
- **EVA-05** The calculation rules are fixed in the app. They reproduce the algorithm (Python) and the Excel formulas the school already uses. They are the rules of department X.
- **EVA-06** On real past data supplied by the school, the app must give the same results as the current algorithm. Any difference is explained and accepted by the school before going live.
- **EVA-07** After a resit (rattrapage), the better of the two results counts, and both stay visible. Behaviour (Cpt) has no resit. [A15]

**Importing**

- **EVA-08** The Responsable des notes imports the notes of an evaluation from an Excel file. The expected layout depends on the type, and the app provides an empty model of each. The calculations run straight after.
- **EVA-09** If the file has any error (unknown student, mark above the maximum, missing column), nothing is saved. The app lists every error with its line and its cause.
- **EVA-10** Notes between teammates are the exception: the students of the group enter them in the app. [A16]
- **EVA-11** A single note cannot be edited. To correct a mistake, the whole file is imported again, while the year is open. The new import replaces the previous one, which is kept, and everything that depends on it is recalculated.
- **EVA-12** Before a second import is confirmed, the app shows which students' results will change. [A17]

**Publishing and consulting**

- **EVA-13** Imported notes stay hidden from students and parents until an authorised person publishes them. If a published evaluation is imported again, it is hidden until it is published again. [A17]
- **EVA-14** A student sees their own published notes, down to the detail of each evaluation.
- **EVA-15** Authorised people see the notes of all students for one evaluation or a set of evaluations (module, UE, semester, class), and can export them to Excel.

**Done when**

- The algorithm comparison (`EVA-06`) is signed off by the school.
- A file with one mark above the maximum changes nothing and points to the right line.
- Importing a corrected CCTL file updates competences, the CCTL, the UE and, if already confirmed, sends the yearly result back "to confirm".
- A student sees nothing until publication.

### 5.8 Official documents (DOC)

- **DOC-01** The app produces these documents from templates stored in the backend:

| Document | Available when | Covers |
|---|---|---|
| Report card | All notes of the semester are published | One semester |
| Recommendation letter, one student | On request | One student, addressed to a company |
| Recommendation letter, whole class | On request | The class, addressed to a company |
| Certificate of enrolment | The student is enrolled in the open year | The current year |

- **DOC-02** Documents are provided on request only. The steps are: request, approval or refusal with a reason, generation by the requester, download.
- **DOC-03** A request is approved by a person with the permission for that document and that department.
- **DOC-04** An approved request gives one generation and one download. To get the document again, a new request is needed. A technical failure does not use up the download.
- **DOC-05** For a recommendation letter, the requester gives the name of the company. The wording comes from the template and cannot be changed. The whole-class letter is requested by the delegate or by staff. [A18]
- **DOC-06** A student cannot have two pending requests for the same document.
- **DOC-07** The school can see every document issued: to whom, when, and approved by whom. It keeps a copy. [A19]
- **DOC-08** Former students can request report cards and letters.

**Done when**

- A report card for semester 1 is refused while one evaluation is unpublished, and available afterwards, before the end of the year.
- After one download, the same request gives nothing more.

### 5.9 Budget and expenses (FIN)

**Budgets**

- **FIN-01** Each department has a budget for a period, divided into voted amounts by category (vacataires, equipment, integration seminar, and so on). Two budgets of the same department cannot overlap. A budget period does not have to match the academic year.
- **FIN-02** The balance of a category is the voted amount, plus what was carried over into it, minus what was carried over out of it, its expenses and, for the vacataire category, the hours due.
- **FIN-03** An expense greater than the balance is refused. Only vacataire hours already worked can exceed it, and the app then alerts the Responsable de formation.
- **FIN-04** What is left in a category at the end of a budget can be carried over to the same category of the department's next budget.

**Expenses**

- **FIN-05** Every expense is linked either to an activity or to an equipment purchase.
- **FIN-06** An expense has an amount, a date, a category, a description and an author. A wrong expense is cancelled with a reason, never deleted, and the amount returns to the balance.
- **FIN-07** Expenses can be totalled by activity, activity type, department, category and period, and exported to Excel.

**Vacataires**

- **FIN-08** The ledger shows, for each vacataire and each month, the hours done by module and activity type, and the amount the school owes: hours multiplied by the rate of the contract covering that date.
- **FIN-09** If the contract has no rate yet, the hours are shown as "rate missing", never as zero.
- **FIN-10** The ledger shows amounts due. It does not record payments (see O1). Vacataires do not see it. [A20]

**Outings and visits**

| Activity | Who organises | What the app tracks |
|---|---|---|
| Company outing | A staff member acting as tutor, for a promotion | The budget granted first, the company visited, then the real expenses |
| Promotion outing | The delegate | Destination, dates, and the school's share |
| Tutor–company visit | A staff member acting as tutor | The transport cost only |

- **FIN-11** For a company outing, a person with the budget permission (today Mme Brigitte) first grants an amount. [A24] The tutor then organises the outing within it, and the real expenses cannot exceed it.
- **FIN-12** For a promotion outing, the delegate gives the destination, the dates and the amount asked of the school. A person with the budget permission (today Father Max) grants all or part of it, or refuses with a reason. What the students contribute is handled outside the app.
- **FIN-13** Students' availabilities and the transport plan of tutor–company visits stay outside the app.

**Done when**

- An expense of 60,000 on a balance of 50,000 is refused, and cancelling a previous expense of 20,000 makes it possible.
- The amount due to a vacataire matches the signatures they opened, with no figure typed in by hand.
- The total cost of an outing is the sum of its expenses.

### 5.10 Equipment (EQP)

**Catalogue and stock**

- **EQP-01** Authorised people create equipment (a screwdriver, for example) and describe it with the specifications they choose: handle material, number of heads, voltage. A specification is a text, a whole number or a decimal number. A number can have an SI unit.
- **EQP-02** Equipment is tracked by quantity, not item by item. It is either consumable or to be returned, and has a storage place.
- **EQP-03** Everyone can see, for each equipment: its specifications, the quantity in stock, reserved, available and on loan, and the number of pending requests.
- **EQP-04** Stock changes only through recorded movements: entry, hand-over, confirmed return, loss, removal.

**Requests and loans**

- **EQP-05** Any enrolled student or staff member can request equipment. They give the quantity and the purpose: an activity, a project or an out-of-class event.
- **EQP-06** The Responsable du matériel accepts all or part of the request, or refuses with a reason. They cannot accept more than what is available. The accepted quantity is reserved.
- **EQP-07** The Responsable du matériel records the hand-over, in one or several times, and the return date for equipment that must come back. The date can be extended.
- **EQP-08** The borrower declares a return, and the Responsable du matériel counts and confirms it. Stock goes up only at confirmation.
- **EQP-09** The borrower is reminded before the return date and after it has passed. Being late does not block new requests.
- **EQP-10** Loss or damage is recorded with the person responsible. The app does not charge them.
- **EQP-11** A request can be cancelled by its author or the Responsable du matériel for whatever has not been handed over.

**Purchases**

- **EQP-12** When the available stock is not enough, a student or staff member can ask for a purchase.
- **EQP-13** The Responsable du matériel turns it into a purchase proposal, with a quantity and an estimated price, or refuses with a reason. The Responsable du matériel can also propose a purchase to restock.
- **EQP-14** The Responsable de formation of the department approves or refuses the proposal, with a reason for a refusal.
- **EQP-15** The real cost of an approved purchase is recorded as one or more expenses (`FIN-05`). Received items enter the stock, in one or several deliveries, never above the quantity bought.
- **EQP-16** For each equipment, the app shows what was bought, when, and for how much.

**Done when**

- With 12 multimeters of which 3 are on loan and 2 reserved, a request for 8 can be accepted only for 7.
- A purchase can be followed from the student's request to the stock entry and the expense.
- At any time, each request shows its state: requested, refused, cancelled, accepted, handed over, partly returned, closed.

### 5.11 Notifications (NOT)

- **NOT-01** Users are notified inside the app and, if they allow it, by a push notification on their phone. The message in the app always stays available, even if the push was not received.
- **NOT-02** Email is used only for accounts: invitation and password.
- **NOT-03** The app notifies at least these events:

| Event | Who is notified |
|---|---|
| Session planned, moved or cancelled | Students and staff concerned |
| Self-signed signature about to open | Students concerned |
| Notes published | Students concerned and their parents |
| Document request to handle, then its decision | Approver, then requester |
| Equipment request to handle, then its decision | Responsable du matériel, then requester |
| Equipment to return, or overdue | Borrower |
| Purchase or outing budget to approve, then its decision | Approver, then requester |
| Category over budget | Responsable de formation |
| Contract ending soon | Administrator and Responsable de formation |

### 5.12 Audit log (AUD)

- **AUD-01** The app records who did what, on which item and when, with the old and new values and the reason when one was required.
- **AUD-02** At least these actions are recorded: changes to accounts, roles and permissions; contracts; opening and closing a year; corrections of locked items; final presence statuses set or changed by hand; note imports and publications; yearly results; approvals and refusals; expenses and budgets; stock movements.
- **AUD-03** Nobody can change or erase the log, not even an administrator.
- **AUD-04** The log is read by administrators and anyone given the permission. It can be searched by person, item, action and date.

## 6. Security and privacy

Security is a priority of the project. The backend must leave as few openings as possible.

- **SEC-01** The server checks every action: who is asking, whether they have the permission, and whether its scope covers the item. Hiding a button is never a protection.
- **SEC-02** Everything that is not explicitly allowed is refused.
- **SEC-03** Changing an address or an identifier never gives access to another person's data.
- **SEC-04** All exchanges are encrypted (HTTPS).
- **SEC-05** Keycloak enforces strong passwords and locks an account for a time after repeated failures. Sessions expire after a period of inactivity.
- **SEC-06** Everything received is checked before use, including imported Excel files: type, size and content. A file can never run anything on the server.
- **SEC-07** Repeated attempts are limited, especially for login and presence signatures.
- **SEC-08** Error messages never reveal technical details.
- **SEC-09** Passwords, keys and other secrets are never written in the code.
- **SEC-10** Before each release, the app is tested against the OWASP Top 10, and known vulnerabilities in the libraries used are fixed.
- **SEC-11** The database and the documents are backed up every day, encrypted, with a copy outside the server. Restoring a backup is tested before going live.
- **SEC-12** The app collects only the personal data it needs. Cameroon's [Law No. 2024/017 of 23 December 2024](https://lexafrica.com/2025/10/cameroon-data-protection-law-compliance/) on personal data protection has applied since 23 June 2026 (see O11).

**Decision recorded:** login uses a password only, with no second step, for all users including administrators. This is the weakest point of the current choices: one stolen password would be enough to change notes or budgets. The recommendation is to revisit it for sensitive roles (see O12).

## 7. Quality

- **QLT-01** The whole app is available in French and English, and each user chooses.
- **QLT-02** It works on computers and phones, and can be installed on a phone from the browser. Signing presence, reading the timetable and reading notes are designed for a phone first.
- **QLT-03** A whole class can sign within the same minute without errors. Ordinary pages open in under 2 seconds on the school network, with 300 users connected. [A21]
- **QLT-04** Dates and times are shown in the local time of the site.
- **QLT-05** Every requirement is covered by at least one automated test that mentions its identifier. Refusals are tested as well as successes.
- **QLT-06** The backend's interface is documented, so that the frontend can be developed against it.

## 8. Existing data

- **MIG-01** The full history of department X in Douala is brought into the new app, from the new seed prepared from the existing database.
- **MIG-02** Nothing is invented. A missing value is left empty, listed, and completed by staff in the app. In the old database, values are missing for vacataire rates, account email addresses, contract start dates, module credits and some students' progression; the figures for department X will come with the seed.
- **MIG-03** What cannot be brought over is kept apart, with the reason.
- **MIG-04** The app goes live in the middle of 2026-2027, which is already open. Sessions held before that date are loaded once by the migration, because the app itself refuses to create sessions in the past. [A22]
- **MIG-05** Before going live, the totals before and after are compared, and any difference is explained.

## 9. Delivery

### 9.1 Order of work

| Step | Module | Needs |
|---|---|---|
| 1 | School structure; people and contracts | Nothing |
| 2 | Accounts, roles, permissions; audit log | 1 |
| 3 | Academic year and progression | 1, 2 |
| 4 | Programme, activities, groups | 3 |
| 5 | Sessions and presence | 4 |
| 6 | Evaluations and notes | 4, 5 |
| 7 | Official documents | 3, 6 |
| 8 | Budget and expenses | 4, 5 |
| 9 | Equipment | 4, 8 |

Notifications grow with each module. The audit log is in place from step 2 and used by every later module.

### 9.2 When a module is finished

1. Its database tables have been reviewed and corrected.
2. Every requirement is implemented and tested, and its "Done when" situations pass.
3. Permissions are tested with a user who has them and a user who does not.
4. Its screens work in French and English, on a computer and on a phone.
5. Its existing data is loaded and checked.
6. The person in charge at the school has tried it and accepted it.

### 9.3 Deadline

The full project is due before 15 January 2027, four weeks after this version, with the end-of-year holidays in between. That is very short for twelve modules.

If time runs out, the proposal is to protect steps 1 to 6, which form a usable app for teaching, and to deliver steps 7 to 9 afterwards in that order. [A23]

### 9.4 What must change in the existing database

| Subject | Today | What this specification requires |
|---|---|---|
| Data | Several departments and sites | Department X in Douala only (section 2.4) |
| Role assignments | Removing a role deletes the line | Start and end dates (`ACC-09`) |
| Teacher's rights | Opening a session needs a permission, and Pilotes can open one | Hosting the session is enough; only its staff open signatures (`ACC-10`, `PRS-02`) |
| End of contract | Accounts are deactivated by hand | Automatic (`ACC-14`) |
| Changing year | Closing and opening are one operation | Two separate actions (`YEA-03`) |
| Student who left | No line can follow a departure | Return is possible (`YEA-12`) |
| Activity | Only single sittings: one day without a time or a site, one staff member, one module | An activity for the year, such as 40 hours of English, made of dated sessions; several promotions and staff; module optional (`PRG-06` to `PRG-08`, `PRG-19`) |
| Duration | 7.5 hours at most per sitting | A session can last a whole day, and an activity can have many sessions (`PRG-19`) |
| Presence | One Present/Absent line per student | Signatures, plus a final status with Late and Justified (`PRS-05` to `PRS-08`) |
| Staff hours | Typed in and correctable | Worked out from signatures (`PRS-10`) |
| Notes | No publication step, no history of imports | Both are needed (`EVA-11`, `EVA-13`) |
| Expenses | Can be deleted; link to an event only for some | Cancelled, never deleted; always linked (`FIN-05`, `FIN-06`) |
| Outings | No amount granted beforehand | Amount granted and tracked (`FIN-11`, `FIN-12`) |
| Equipment requests | Limited to Pilotes, project groups and members of an event | Any student or staff member (`EQP-05`) |
| Purchase request | Only the Responsable du matériel can start one | Students and staff can ask (`EQP-12`) |
| Locked items | No correction with a reason | Special permission, reason, old value kept (`GEN-04`) |
| Companies | Stored in the course-review module, which is out of scope | Letters and outings still need a company name |

## 10. Assumptions to confirm

These choices were made to keep the specification complete. Each stands until the school says otherwise.

| No. | Assumption |
|---|---|
| A1 | Accounts, contracts, budgets and equipment can be managed while no academic year is open. |
| A2 | Closed in version 1.1: a permanent contract has no end date until the person leaves (`USR-06`). |
| A3 | Closed in version 1.1: a contract is terminated only once its sessions are reassigned (`USR-09`). |
| A4 | Nobody can change their own roles, and one administrator always remains active. |
| A5 | The end of a contract blocks staff access only, not access as a parent or former student. |
| A6 | Unpublished notes cause a warning at closing, not a refusal. |
| A7 | A new import after the yearly result was confirmed sends that result back for confirmation. |
| A8 | The PFI rules (1.0 and 2.0) are those described in the database document. |
| A9 | An activity takes place on one site and concerns the students of the promotion on that site. |
| A10 | The hours of the signatures of a session add up to the session's duration. |
| A11 | The final status is filled in from the signatures and becomes final one day after the session. Justified can be set later. |
| A12 | With several staff members hosting a session, each is credited. In a self-signed session, the assigned staff are credited with the planned duration. |
| A13 | A teacher-run session in which nothing was opened is automatically "not held". |
| A14 | Students' positions are checked, not stored. |
| A15 | Behaviour (Cpt) has no resit. |
| A16 | Teammates enter their notes about each other in the app. All other notes are imported. |
| A17 | A second import shows its effects before confirmation, and a published evaluation must be published again. |
| A18 | The whole-class recommendation letter is requested by the delegate or by staff. |
| A19 | The school keeps a copy of every document issued. |
| A20 | Vacataires do not see their ledger, as decided in the database document. |
| A21 | The performance targets suit department X in Douala. |
| A22 | Sessions held before going live are loaded by the migration. |
| A23 | If the deadline is at risk, teaching modules come before documents, budget and equipment. |
| A24 | Approving budgets (outings, purchases) is a permission that the Responsable de formation holds by default. The people who approve today, Mme Brigitte and Father Max, receive a role that holds it. |

## 11. Open points

| No. | Question | Needed for | Until then |
|---|---|---|---|
| O1 | Should payments made to vacataires be recorded, or only amounts due? (still being discussed) | Budget | Amounts due only |
| O2 | How exactly do several signatures work: how many, and how long does each stay open? (still being discussed) | Presence | Set for each activity; the teacher opens and closes each signature |
| O3 | Closed in version 1.1: the app covers department X only. | Evaluations | None |
| O4 | The structure of evaluations is still being discussed. Are the four types and their levels final? | Evaluations | Section 5.7 |
| O5 | What result does a student get when absent from an evaluation, with or without justification? | Evaluations | Follow the existing algorithm |
| O6 | The Python algorithm, the Excel formulas and a set of real past notes must be supplied. | Evaluations | Step 6 cannot be finished without them |
| O7 | From which results is a student proposed as promoted, repeating or graduated? | Progression | Staff decide without a proposal |
| O8 | Who holds which permission, with which scope? | Accounts | Roles of section 3, adjusted by the administrator |
| O9 | The old database contains no student notes. Should past notes be supplied so that report cards of earlier years can be issued? They would have to be loaded by the migration, since closed years cannot be changed. | Documents | Report cards from 2026-2027 onwards |
| O10 | Closed in version 1.1: the app covers Douala only, in CFA francs without decimals. | Budget | None |
| O11 | Who at the school handles the obligations of Law No. 2024/017, including a possible prior authorisation? | Going live | To be raised with management |
| O12 | Should administrators and people who handle notes or money have a second login step? | Security | Password only |
| O13 | Will the school's server be reachable from the internet, with a domain name and a valid certificate? Phones require a secure address for location, installation and push notifications, and parents connect from home. | Presence, notifications | Required before testing step 5 |
| O14 | The wording, signatories and language of each document template must be supplied. | Documents | Step 7 cannot be finished without them |
| O15 | Are outings paid from the department's budget, or from a budget held at school level? | Budget | The budget of the promotion's department |

## 12. Glossary

| Term | Meaning |
|---|---|
| Activity | Something planned for one or more promotions, such as English (40 hours over the year) or Workshop BDD. It takes place in one or more sessions |
| CCTL | Timed test taken on Moodle, with competences attached to its questions |
| Class | A level of a department, such as X3 |
| Cpt | Behaviour grade of a student during a UE |
| Démissionnaire | A student who left or was excluded |
| ILW, TOEIC | Evaluations whose result is entered directly as a letter |
| Magistral | Evaluation of a lecture-based module: exam, practical work |
| Module | A subject taught; it carries the credits |
| PDD | Meeting type used by the school ("Rencontre PDD") |
| PFI | Individual training path, which gives the student's specialty in X4 and X5 |
| Pilote, Co-pilote | Staff members who follow a given promotion |
| Progression line | What a student did in a given year: class, promotion, site, result |
| Promotion | A cohort of students, such as X2028 |
| Prosit | Problem-based group activity |
| PWA | Web app that can be installed on a phone |
| Scope | How far a permission reaches: own data, a promotion, a department, the whole school |
| Session | One sitting of an activity, on one day, with its own presence record |
| Signature | One moment in a session when students confirm they are present |
| UE | Teaching unit made of one or more modules |
| Vacataire | Staff member paid by the hour |
