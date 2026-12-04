import { Component, inject } from '@angular/core';
import { Auth } from '../../core/auth/auth';

@Component({
  imports: [],
  selector: 'app-parametres',
  styleUrl: './parametres.scss',
  templateUrl: './parametres.html',
})
export class Parametres {
  private auth = inject(Auth);

  user = this.auth.user;
}
