export type ButtonVariant = 'primary' | 'outline' | 'danger';

export const BUTTON_VARIANT_CLASSES: Readonly<Record<ButtonVariant, string>> = {
  primary: 'bg-primary text-on-primary',
  outline: 'border border-primary bg-surface text-primary',
  danger: 'bg-danger text-on-danger',
};
