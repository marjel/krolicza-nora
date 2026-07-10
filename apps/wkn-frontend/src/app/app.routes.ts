import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'sklep' },
  { path: 'sklep', title: 'Sklep w Króliczej Norze', loadComponent: () => import('./features/shop/shop/shop.page').then((m) => m.ShopPage) },
  { path: 'sklep/kategoria/:slug', title: 'Kategoria sklepu', loadComponent: () => import('./features/shop/category/category.page').then((m) => m.CategoryPage) },
  { path: 'sklep/produkt/:id', title: 'Produkt', loadComponent: () => import('./features/shop/product-detail/product-detail.page').then((m) => m.ProductDetailPage) },
  { path: 'koszyk', redirectTo: 'sklep' },
  { path: 'zamowienie', title: 'Kreator zamówienia', loadComponent: () => import('./features/checkout/checkout/checkout.page').then((m) => m.CheckoutPage) },
  { path: 'konto', title: 'Konto zakupowe', loadComponent: () => import('./features/account/account/account.page').then((m) => m.AccountPage) },
  { path: 'kontakt', title: 'Kontakt', loadComponent: () => import('./features/contact/contact.page').then((m) => m.ContactPage) },
  { path: 'dostepnosc', title: 'Dostępność', loadComponent: () => import('./features/accessibility/accessibility/accessibility.page').then((m) => m.AccessibilityPage) },
  { path: 'potwierdzenie-rejestracji', title: 'Potwierdzenie rejestracji', loadComponent: () => import('./features/registration-confirmation/registration-confirmation.page').then((m) => m.RegistrationConfirmationPage) },
  { path: '**', redirectTo: 'sklep' },
];
