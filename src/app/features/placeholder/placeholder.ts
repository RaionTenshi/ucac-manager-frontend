import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  imports: [],
  selector: 'app-placeholder',
  styleUrl: './placeholder.scss',
  templateUrl: './placeholder.html',
})
export class Placeholder {
  private route = inject(ActivatedRoute);

  title = computed(() => this.route.snapshot.data['title'] ?? 'Module');
}
