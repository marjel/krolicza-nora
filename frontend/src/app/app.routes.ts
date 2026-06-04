import { Routes } from '@angular/router';
import { adminGuard } from './core/admin.guard';

export const routes: Routes = [
  { path: '', title: 'Królicza Nora', loadComponent: () => import('./features/home/home/home.page').then((m) => m.HomePage) },
  { path: 'misja', title: 'Misja', data: { cmsSlug: 'misja' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'zwierzaki-na-tymczasie', title: 'Zwierzaki na tymczasie', data: { cmsSlug: 'zwierzaki-na-tymczasie' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'media-spolecznosciowe', title: 'Media społecznościowe', data: { cmsSlug: 'media-spolecznosciowe' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'wideo', title: 'Wideo', data: { cmsSlug: 'wideo' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'sklep', title: 'W Króliczej Norze - sklep', loadComponent: () => import('./features/shop/shop/shop.page').then((m) => m.ShopPage) },
  { path: 'sklep/kategoria/:slug', title: 'Kategoria sklepu', loadComponent: () => import('./features/shop/category/category.page').then((m) => m.CategoryPage) },
  { path: 'sklep/produkt/:id', title: 'Produkt', loadComponent: () => import('./features/shop/product-detail/product-detail.page').then((m) => m.ProductDetailPage) },
  { path: 'koszyk', title: 'Koszyk', loadComponent: () => import('./features/cart/cart/cart.page').then((m) => m.CartPage) },
  { path: 'zamowienie', title: 'Kreator zamówienia', loadComponent: () => import('./features/checkout/checkout/checkout.page').then((m) => m.CheckoutPage) },
  { path: 'blog', title: 'Blog', loadComponent: () => import('./features/blog/blog/blog.page').then((m) => m.BlogPage) },
  { path: 'blog/:slug', title: 'Artykuł', loadComponent: () => import('./features/blog/article/article.page').then((m) => m.ArticlePage) },
  { path: 'fundacja', title: 'Fundacja', data: { cmsSlug: 'fundacja' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'fundacja/o-fundacji', title: 'Fundacja Króliczej Nory', data: { cmsSlug: 'o-fundacji' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'fundacja/statut', title: 'Statut', data: { cmsSlug: 'statut' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'fundacja/adopcje', title: 'Króliczki do adopcji', data: { cmsSlug: 'adopcje' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'kontakt', title: 'Kontakt', data: { cmsSlug: 'kontakt' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'konto', title: 'Konto', loadComponent: () => import('./features/account/account/account.page').then((m) => m.AccountPage) },
  { path: 'dostepnosc', title: 'Dostępność', loadComponent: () => import('./features/accessibility/accessibility/accessibility.page').then((m) => m.AccessibilityPage) },
  { path: 'admin', title: 'Panel CMS', canActivate: [adminGuard], loadComponent: () => import('./features/admin/admin/admin.page').then((m) => m.AdminPageComponent) },
  { path: '**', redirectTo: '' },
];
