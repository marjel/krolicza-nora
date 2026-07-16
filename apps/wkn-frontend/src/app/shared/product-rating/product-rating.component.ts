import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { ProductRating } from '../../core/cms-content';

@Component({
  selector: 'app-product-rating',
  imports: [MatIconModule],
  templateUrl: './product-rating.component.html',
  styleUrl: './product-rating.component.css',
})
export class ProductRatingComponent {
  readonly rating = input.required<ProductRating>();
  readonly label = computed(() => `Ocena ${this.rating().average.toFixed(1)} na 5, liczba ocen: ${this.rating().count}`);

  protected icon(star: number): string {
    const value = this.rating().average;
    if (value >= star) return 'star';
    if (value >= star - 0.5) return 'star_half';
    return 'star_border';
  }
}
