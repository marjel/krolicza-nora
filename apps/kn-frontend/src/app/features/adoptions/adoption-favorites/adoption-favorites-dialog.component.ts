import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { AdoptionFavoritesStore } from '../../../core/adoption-favorites.store';
import { AdoptionListing, AdoptionRabbit, CmsImage, imageFocus } from '../../../core/cms-content';
import { ContentApiService } from '../../../core/content-api.service';

@Component({
  selector: 'app-adoption-favorites-dialog',
  imports: [MatButtonModule, MatDialogModule, MatIconModule, RouterLink],
  templateUrl: './adoption-favorites-dialog.component.html',
  styleUrl: './adoption-favorites-dialog.component.css',
})
export class AdoptionFavoritesDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<AdoptionFavoritesDialogComponent>);
  protected readonly favorites = inject(AdoptionFavoritesStore);
  private readonly contentApi = inject(ContentApiService);
  private readonly adoptions = toSignal(this.contentApi.getAdoptions(), {
    initialValue: { eyebrow: 'Adopcje', title: 'Adopcje', body: '', listings: [] },
  });

  protected readonly listings = computed(() => {
    const selected = new Set(this.favorites.slugs());
    return this.adoptions().listings.filter((listing) => selected.has(listing.slug));
  });

  protected readonly imageFocus = imageFocus;

  protected firstImage(slug: string): CmsImage | null {
    const listing = this.listings().find((entry) => entry.slug === slug);
    return listing?.rabbits.flatMap((rabbit) => rabbit.images)[0] ?? null;
  }

  protected names(listing: { names: string[]; title: string }): string {
    return listing.names.length ? listing.names.join(', ') : listing.title;
  }

  protected primaryRabbit(listing: AdoptionListing): AdoptionRabbit | null {
    return listing.rabbits[0] ?? null;
  }

  protected ageLabel(listing: AdoptionListing): string {
    const rabbit = this.primaryRabbit(listing);
    if (!rabbit?.birthDate) return 'wiek do ustalenia';
    const birth = new Date(rabbit.birthDate);
    if (Number.isNaN(birth.getTime())) return 'wiek do ustalenia';
    const now = new Date();
    let years = now.getFullYear() - birth.getFullYear();
    const monthDelta = now.getMonth() - birth.getMonth();
    if (monthDelta < 0 || (monthDelta === 0 && now.getDate() < birth.getDate())) years -= 1;
    if (years <= 0) return 'poniżej roku';
    if (years === 1) return 'około 1 roku';
    if (years < 5) return `około ${years} lata`;
    return `około ${years} lat`;
  }

  protected homeLabel(listing: AdoptionListing): string {
    const homeTypes = listing.rabbits.flatMap((rabbit) => rabbit.homeTypes?.length ? rabbit.homeTypes : ['permanent']);
    const unique = new Set(homeTypes);
    if (unique.has('temporary') && unique.has('permanent')) return 'DT lub DS';
    if (unique.has('temporary')) return 'DT';
    return 'DS';
  }

  protected remove(slug: string): void {
    this.favorites.toggle(slug);
  }

  protected close(): void {
    this.dialogRef.close();
  }
}
