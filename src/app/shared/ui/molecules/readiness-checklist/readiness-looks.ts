import { IconName } from '../../atoms/icon/icon-names';

export type ReadinessLevel = 'ready' | 'warning' | 'blocking';

export const READINESS_LOOKS: Readonly<
  Record<ReadinessLevel, { readonly icon: IconName; readonly color: string }>
> = {
  ready: { icon: 'check-circle', color: 'text-success' },
  warning: { icon: 'warning-circle', color: 'text-warning' },
  blocking: { icon: 'x', color: 'text-danger' },
};
