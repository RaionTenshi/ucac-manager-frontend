export type ButtonVariant = 'primary' | 'outline' | 'danger';

export const BUTTON_VARIANT_CLASSES: Readonly<Record<ButtonVariant, string>> = {
  primary: 'bg-primary text-on-primary',
  outline: 'border border-primary bg-surface text-primary',
  danger: 'bg-danger text-on-danger',
};

/** L'aspect commun d'un bouton et d'un lien qui ressemble à un bouton. */
export const BUTTON_CLASSES =
  'inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-control px-4 font-regular font-semibold transition-shadow hover:shadow-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none motion-reduce:transition-none';
