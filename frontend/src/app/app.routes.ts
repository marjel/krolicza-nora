import { Routes } from '@angular/router';
import { adminGuard } from './core/admin.guard';

export const routes: Routes = [
  { path: '', title: 'Królicza Nora', loadComponent: () => import('./features/home/home/home.page').then((m) => m.HomePage) },
  { path: 'sklep', title: 'W Króliczej Norze - sklep', loadComponent: () => import('./features/shop/shop/shop.page').then((m) => m.ShopPage) },
  { path: 'sklep/kategoria/:slug', title: 'Kategoria sklepu', loadComponent: () => import('./features/shop/category/category.page').then((m) => m.CategoryPage) },
  { path: 'sklep/produkt/:id', title: 'Produkt', loadComponent: () => import('./features/shop/product-detail/product-detail.page').then((m) => m.ProductDetailPage) },
  { path: 'koszyk', title: 'Koszyk', loadComponent: () => import('./features/cart/cart/cart.page').then((m) => m.CartPage) },
  { path: 'zamowienie', title: 'Kreator zamówienia', loadComponent: () => import('./features/checkout/checkout/checkout.page').then((m) => m.CheckoutPage) },
  { path: 'blog', title: 'Blog', loadComponent: () => import('./features/blog/blog/blog.page').then((m) => m.BlogPage) },
  { path: 'fundacja', title: 'Fundacja', loadComponent: () => import('./features/foundation/foundation/foundation.page').then((m) => m.FoundationPage) },
  { path: 'kontakt', title: 'Kontakt', loadComponent: () => import('./features/contact/contact/contact.page').then((m) => m.ContactPage) },
  { path: 'konto', title: 'Konto', loadComponent: () => import('./features/account/account/account.page').then((m) => m.AccountPage) },
  { path: 'dostepnosc', title: 'Dostępność', loadComponent: () => import('./features/accessibility/accessibility/accessibility.page').then((m) => m.AccessibilityPage) },
  { path: 'admin', title: 'Panel CMS', canActivate: [adminGuard], loadComponent: () => import('./features/admin/admin/admin.page').then((m) => m.AdminPageComponent) },
  { path: '**', redirectTo: '' },
];
