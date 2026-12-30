import { Coordinates } from '@shared/models/coordinates';

export interface Building extends Coordinates {
  readonly id: number;
  readonly name: string;
  /** Un étudiant peut signer s'il est à cette distance, ou plus près. */
  readonly signingRadiusMeters: number;
  readonly deleted: boolean;
}

export type BuildingValues = Omit<Building, 'id' | 'deleted'>;
