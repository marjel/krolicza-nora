import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';

import { SurfaceCardComponent } from '@krolicza-nora/ui';
import { ContentApiService } from '../../../core/content-api.service';

@Component({
  selector: 'app-adoption-list-page',
  imports: [FormsModule, MatCheckboxModule, MatIconModule, MatSelectModule, RouterLink, SurfaceCardComponent],
  templateUrl: './adoption-list.page.html',
  styleUrl: './adoption-list.page.css',
})
export class AdoptionListPage {
  private readonly contentApi = inject(ContentApiService);
  protected readonly content = toSignal(this.contentApi.getAdoptions(), {
    initialValue: { eyebrow: 'Adopcje', title: 'Króliczki do adopcji', body: '', listings: [] },
  });
  protected readonly pageSizeOptions = [6, 12, 20];
  protected readonly pageSize = signal(6);
  protected readonly pageIndex = signal(0);
  protected readonly listings = computed(() => this.content().listings);
  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.listings().length / this.pageSize())));
  protected readonly pagedListings = computed(() => {
    const start = this.pageIndex() * this.pageSize();
    return this.listings().slice(start, start + this.pageSize());
  });

  protected setPageSize(size: number): void {
    this.pageSize.set(Number(size));
    this.pageIndex.set(0);
  }

  protected nextPage(): void {
    this.pageIndex.update((page) => Math.min(this.totalPages() - 1, page + 1));
  }

  protected previousPage(): void {
    this.pageIndex.update((page) => Math.max(0, page - 1));
  }

  protected sexIcon(sex: string): string {
    return sex === 'female' ? 'female' : sex === 'male' ? 'male' : 'help';
  }

  protected statusLine(listing: { rabbits: Array<{ isVaccinated: boolean; isCastrated: boolean; hasDiseases: boolean }> }): string {
    const count = listing.rabbits.length;
    const vaccinated = listing.rabbits.every((rabbit) => rabbit.isVaccinated) ? 'szczepione' : 'szczepienia do ustalenia';
    const castrated = listing.rabbits.every((rabbit) => rabbit.isCastrated) ? 'po kastracji' : 'kastracja do ustalenia';
    const health = listing.rabbits.some((rabbit) => rabbit.hasDiseases) ? 'specjalne potrzeby zdrowotne' : 'bez znanych chorób';
    return `${count > 1 ? `${count} króliki` : '1 królik'} · ${vaccinated} · ${castrated} · ${health}`;
  }
}