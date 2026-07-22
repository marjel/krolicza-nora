import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', title: 'W Króliczej Norze', loadComponent: () => import('./features/shop/shop/shop.page').then((m) => m.ShopPage) },
  { path: 'kategoria/:slug', title: 'Kategoria sklepu', loadComponent: () => import('./features/shop/category/category.page').then((m) => m.CategoryPage) },
  { path: 'produkt/:id', title: 'Produkt', loadComponent: () => import('./features/shop/product-detail/product-detail.page').then((m) => m.ProductDetailPage) },
  { path: 'sklep', pathMatch: 'full', redirectTo: '' },
  { path: 'sklep/kategoria/:slug', redirectTo: 'kategoria/:slug' },
  { path: 'sklep/produkt/:id', redirectTo: 'produkt/:id' },
  { path: 'koszyk', redirectTo: '' },
  { path: 'zamowienie', title: 'Kreator zamówienia', loadComponent: () => import('./features/checkout/checkout/checkout.page').then((m) => m.CheckoutPage) },
  { path: 'konto', title: 'Konto zakupowe', loadComponent: () => import('./features/account/account/account.page').then((m) => m.AccountPage) },
  { path: 'kontakt', title: 'Kontakt', loadComponent: () => import('./features/contact/contact.page').then((m) => m.ContactPage) },
  { path: 'dostepnosc', title: 'Dostępność', loadComponent: () => import('./features/accessibility/accessibility/accessibility.page').then((m) => m.AccessibilityPage) },
  { path: 'potwierdzenie-rejestracji', title: 'Potwierdzenie rejestracji', loadComponent: () => import('./features/registration-confirmation/registration-confirmation.page').then((m) => m.RegistrationConfirmationPage) },
  { path: 'reset-hasla', title: 'Ustaw nowe hasło', loadComponent: () => import('./features/password-reset/password-reset.page').then((m) => m.PasswordResetPage) },
  { path: '**', redirectTo: '' },
];
