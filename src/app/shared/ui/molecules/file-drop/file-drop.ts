import { booleanAttribute, Component, input, output, signal } from '@angular/core';
import { Icon } from '../../atoms/icon/icon';

/** Une zone où déposer un fichier, ou sur laquelle appuyer pour en choisir un. */
@Component({
  selector: 'app-file-drop',
  imports: [Icon],
  templateUrl: './file-drop.html',
  host: { class: 'block' },
})
export class FileDrop {
  readonly label = input.required<string>();
  readonly hint = input.required<string>();
  /** Les fichiers proposés, par exemple « .xlsx ». Celui qui reçoit le fichier vérifie encore. */
  readonly accept = input.required<string>();
  /** Le fichier déjà choisi. */
  readonly fileName = input<string | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });

  readonly pick = output<File>();

  protected readonly over = signal(false);

  protected chooseFile(control: HTMLInputElement): void {
    const file = control.files?.[0];
    // Vidé tout de suite : choisir encore le même fichier, une fois corrigé, doit marcher.
    control.value = '';
    this.send(file);
  }

  protected hover(event: DragEvent): void {
    // Sans cela, le navigateur ouvrirait le fichier à la place de l'app.
    event.preventDefault();
    this.over.set(!this.disabled());
  }

  protected dropFile(event: DragEvent): void {
    event.preventDefault();
    this.over.set(false);
    this.send(event.dataTransfer?.files[0]);
  }

  private send(file: File | undefined): void {
    if (file && !this.disabled()) {
      this.pick.emit(file);
    }
  }
}
