import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { combineLatest, switchMap } from 'rxjs';

import { AuthStore } from '../../../core/auth.store';
import { CartStore } from '../../../core/cart.store';
import { CartDialogService } from '../../../core/cart-dialog.service';
import { CommerceApiService } from '../../../core/commerce-api.service';
import { fallbackProductDetail } from '../../../core/cms-fallback.data';
import { NotificationService } from '../../../core/notification.service';
import { PricePipe } from '../../../core/price.pipe';
import { ProductFavoritesStore } from '../../../core/product-favorites.store';
import { ProductMediaSlideshowComponent } from '../../../shared/product-media-slideshow/product-media-slideshow.component';
import { ProductCommentTreeComponent } from './product-comment-tree.component';

@Component({
  selector: 'app-product-detail-page',
  imports: [FormsModule, MatButtonModule, MatIconModule, PricePipe, ProductCommentTreeComponent, ProductMediaSlideshowComponent, RouterLink],
  templateUrl: './product-detail.page.html',
  styleUrl: './product-detail.page.css',
})
export class ProductDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly commerce = inject(CommerceApiService);
  private readonly auth = inject(AuthStore);
  private readonly notifications = inject(NotificationService);
  private readonly refreshRevision = signal(0);
  protected readonly cart = inject(CartStore);
  protected readonly cartDialog = inject(CartDialogService);
  protected readonly favorites = inject(ProductFavoritesStore);
  protected readonly user = this.auth.user;
  protected readonly isAdmin = this.auth.isAdmin;
  protected readonly commentBody = signal('');
  protected readonly replyBodies = signal<Record<number, string>>({});
  protected readonly product = toSignal(
    combineLatest([this.route.paramMap, toObservable(this.refreshRevision)]).pipe(
      switchMap(([params]) => this.commerce.getProduct(params.get('id') ?? 'hay-1')),
    ),
    { initialValue: fallbackProductDetail(this.route.snapshot.paramMap.get('id') ?? 'hay-1') },
  );
  protected readonly quantity = computed(() => {
    const productId = this.product().id;
    return this.cart.quantityFor(productId) || 1;
  });
  protected readonly totalPriceCents = computed(() => this.product().priceCents * this.quantity());

  protected categoryPath(): string {
    return `/kategoria/${this.product().categorySlug}`;
  }

  protected toggleFavorite(): void {
    this.favorites.toggle(this.product().id);
  }

  protected isAvailable(): boolean {
    return this.product().availability === 'AVAILABLE';
  }

  protected changeQuantity(change: number): void {
    this.setSelectedQuantity(this.quantity() + change);
  }

  protected updateQuantity(value: number | string): void {
    const quantity = Math.round(Number(value));
    this.setSelectedQuantity(Number.isFinite(quantity) ? quantity : 1);
  }

  protected addSelectedQuantity(): void {
    const quantityInCart = this.cart.quantityFor(this.product().id);
    this.cart.addItem(this.product(), quantityInCart ? 1 : this.quantity());
  }

  protected rate(value: number): void {
    this.commerce.rateProduct(this.product().id, value).subscribe({
      next: () => {
        this.refresh();
        this.notifications.success('Ocena produktu została zapisana.');
      },
      error: () => this.notifications.error('Nie udało się zapisać oceny produktu.'),
    });
  }

  protected submitComment(parentId: number | null = null): void {
    const body = parentId ? (this.replyBodies()[parentId] ?? '').trim() : this.commentBody().trim();
    if (!body) return;

    this.commerce.addProductComment(this.product().id, body, parentId).subscribe({
      next: () => {
        if (parentId) {
          this.replyBodies.update((bodies) => ({ ...bodies, [parentId]: '' }));
        } else {
          this.commentBody.set('');
        }
        this.refresh();
        this.notifications.success('Komentarz został dodany.');
      },
      error: () => this.notifications.error('Nie udało się dodać komentarza.'),
    });
  }

  protected updateReplyBody(commentId: number, body: string): void {
    this.replyBodies.update((bodies) => ({ ...bodies, [commentId]: body }));
  }

  protected voteComment(event: { commentId: number; value: 1 | -1 }): void {
    this.commerce.voteProductComment(event.commentId, event.value).subscribe({
      next: () => this.refresh(),
      error: () => this.notifications.error('Nie udało się zapisać oceny komentarza.'),
    });
  }

  protected deleteComment(commentId: number): void {
    this.commerce.deleteProductComment(commentId).subscribe({
      next: () => {
        this.refresh();
        this.notifications.success('Komentarz został usunięty.');
      },
      error: () => this.notifications.error('Nie udało się usunąć komentarza.'),
    });
  }

  private refresh(): void {
    this.refreshRevision.update((revision) => revision + 1);
  }

  private setSelectedQuantity(quantity: number): void {
    const productId = this.product().id;
    const normalizedQuantity = Math.max(1, Math.min(999, quantity));

    if (this.cart.quantityFor(productId)) {
      this.cart.setQuantity(productId, normalizedQuantity);
      return;
    }

    this.cart.addItem(this.product(), normalizedQuantity);
  }
}
