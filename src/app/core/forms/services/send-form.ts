import { FieldTree, submit } from '@angular/forms/signals';

/** Appelle `send` si tout est valable. Sinon, montre les erreurs et va au premier champ en faute. */
export async function sendForm<T>(form: FieldTree<T>, send: () => void): Promise<void> {
  const valid = await submit(form, () => {
    send();
    return Promise.resolve(undefined);
  });
  if (!valid) {
    form().errorSummary()[0]?.fieldTree().focusBoundControl();
  }
}
