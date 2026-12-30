import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { MessagePage } from '@shared/ui/templates/message-page/message-page';

@Component({
  selector: 'app-forbidden',
  imports: [MessagePage, RouterLink, TextLink, TranslocoPipe],
  templateUrl: './forbidden.html',
})
export class Forbidden {}
