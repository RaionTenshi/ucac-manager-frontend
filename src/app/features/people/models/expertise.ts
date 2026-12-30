/** Un domaine d'expertise d'une personne, avec une précision libre. */
export interface Expertise {
  readonly id: number;
  readonly label: string;
  readonly detail: string | null;
}
export type ExpertiseValues = Pick<Expertise, 'id' | 'detail'>;
