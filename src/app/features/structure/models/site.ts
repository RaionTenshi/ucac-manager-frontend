export interface Site {
  readonly id: number;
  readonly name: string;
  /** Par exemple « Africa/Douala ». */
  readonly timeZone: string;
  readonly deleted: boolean;
}

export type SiteValues = Pick<Site, 'name' | 'timeZone'>;
