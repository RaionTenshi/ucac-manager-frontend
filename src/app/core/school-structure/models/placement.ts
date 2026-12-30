/** Une promotion dans une classe, pendant une année. */
export interface Placement {
  readonly id: number;
  readonly academicYearId: number;
  readonly classId: number;
  readonly promotionId: number;
}
