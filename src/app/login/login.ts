import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  imports: [],
  selector: 'app-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login {
  private router = inject(Router);

  submit(event: SubmitEvent) {
    event.preventDefault();
    this.router.navigateByUrl('/');
  }
}
