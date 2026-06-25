import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, switchMap } from 'rxjs';

import { ContentApiService } from '../../../core/content-api.service';

@Component({
  selector: 'app-adoption-detail-page',
  imports: [MatButtonModule, MatIconModule, MatTabsModule, RouterLink],
  templateUrl: './adoption-detail.page.html',
  styleUrl: './adoption-detail.page.css',
})
export class AdoptionDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly contentApi = inject(ContentApiService);
  protected readonly activeImageIndexes = signal<Record<string, number>>({});
  protected readonly listing = toSignal(
    this.route.paramMap.pipe(
      map((params) => params.get('slug') ?? ''),
      switchMap((slug) => this.contentApi.getAdoption(slug)),
    ),
    { initialValue: { slug: '', title: '', names: [], organization: '', rabbits: [], updatedAt: null } },
  );
  protected readonly title = computed(() => this.listing().title || this.listing().names.join(', '));

  protected activeImage(name: string): number {
    return this.activeImageIndexes()[name] ?? 0;
  }

  protected moveImage(name: string, count: number, step: number): void {
    if (!count) return;
    const current = this.activeImage(name);
    this.activeImageIndexes.update((indexes) => ({
      ...indexes,
      [name]: (current + step + count) % count,
    }));
  }

  protected sexLabel(sex: string): string {
    return sex === 'female' ? 'samiczka' : sex === 'male' ? 'samiec' : 'płeć do ustalenia';
  }

  protected sexIcon(sex: string): string {
    return sex === 'female' ? 'female' : sex === 'male' ? 'male' : 'help';
  }
}
