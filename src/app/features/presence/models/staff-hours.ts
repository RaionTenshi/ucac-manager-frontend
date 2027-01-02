export interface Hours {
  /** Les heures des séances qu'on anime, sans celles qui sont annulées. */
  readonly planned: number;
  /**
   * Les heures créditées. Elles viennent des signatures ouvertes, ou de la durée d'une
   * séance où les étudiants signent seuls : personne ne les tape (PRS-10).
   */
  readonly done: number;
  readonly sessions: number;
}

export interface ActivityHours extends Hours {
  readonly activityId: number;
  readonly activityName: string;
}

/** Une ligne du serveur : une personne dans une activité. */
export interface HoursLine extends ActivityHours {
  readonly personId: number;
  readonly firstName: string | null;
  readonly lastName: string | null;
}

export interface PersonHours extends Hours {
  readonly personId: number;
  readonly firstName: string | null;
  readonly lastName: string | null;
  readonly activities: readonly ActivityHours[];
}
