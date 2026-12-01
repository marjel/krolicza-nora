import { Routes } from '@angular/router';
import { adminGuard } from './core/admin.guard';

export const routes: Routes = [
  { path: '', title: 'Królicza Nora', loadComponent: () => import('./features/home/home/home.page').then((m) => m.HomePage) },
  { path: 'misja', title: 'Misja', data: { cmsSlug: 'misja' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'zwierzaki-na-tymczasie', title: 'Zwierzaki na tymczasie', data: { cmsSlug: 'zwierzaki-na-tymczasie' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'media-spolecznosciowe', title: 'Media społecznościowe', data: { cmsSlug: 'media-spolecznosciowe' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'wideo', title: 'Wideo', data: { cmsSlug: 'wideo' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'blog', title: 'Blog', loadComponent: () => import('./features/blog/blog/blog.page').then((m) => m.BlogPage) },
  { path: 'blog/:slug', title: 'Artykuł', loadComponent: () => import('./features/blog/article/article.page').then((m) => m.ArticlePage) },
  { path: 'adopcje', title: 'Adopcje', loadComponent: () => import('./features/adoptions/adoptions-home/adoptions-home.page').then((m) => m.AdoptionsHomePage) },
  { path: 'adopcje/kroliczki', title: 'Króliczki do adopcji', loadComponent: () => import('./features/adoptions/adoption-list/adoption-list.page').then((m) => m.AdoptionListPage) },
  { path: 'adopcje/kroliczki/:slug', title: 'Ogłoszenie adopcyjne', loadComponent: () => import('./features/adoptions/adoption-detail/adoption-detail.page').then((m) => m.AdoptionDetailPage) },
  // Mapa adopcji tymczasowo wyłączona (prośba organizacji o usunięcie z mapy). Stare linki przekierowują do listy ogłoszeń.
  { path: 'adopcje/mapa', pathMatch: 'full', redirectTo: 'adopcje/kroliczki' },
  { path: 'adopcje/kreator-opiekuna', title: 'Kreator opiekuna', loadComponent: () => import('./features/adoptions/guardian-creator/guardian-creator.page').then((m) => m.GuardianCreatorPage) },
  { path: 'fundacja', title: 'Fundacja', data: { cmsSlug: 'fundacja' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'fundacja/cel', title: 'Cel fundacji', data: { cmsSlug: 'cel' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'fundacja/o-fundacji', title: 'Fundacja Króliczej Nory', data: { cmsSlug: 'o-fundacji' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'fundacja/statut', title: 'Statut', data: { cmsSlug: 'statut' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'fundacja/dane', title: 'Dane fundacji', data: { cmsSlug: 'dane' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'fundacja/adopcje', title: 'Króliczki do adopcji', data: { cmsSlug: 'adopcje' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'kontakt', title: 'Kontakt', data: { cmsSlug: 'kontakt' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'konto', title: 'Konto', loadComponent: () => import('./features/account/account/account.page').then((m) => m.AccountPage) },
  { path: 'admin/search-console', title: 'Google Search Console', canActivate: [adminGuard], loadComponent: () => import('./features/admin/search-console/search-console.page').then((m) => m.SearchConsolePage) },
  { path: 'potwierdzenie-rejestracji', title: 'Potwierdzenie rejestracji', loadComponent: () => import('./features/registration-confirmation/registration-confirmation.page').then((m) => m.RegistrationConfirmationPage) },
  { path: 'reset-hasla', title: 'Ustaw nowe hasło', loadComponent: () => import('./features/password-reset/password-reset.page').then((m) => m.PasswordResetPage) },
  { path: 'dostepnosc', title: 'Dostępność', loadComponent: () => import('./features/accessibility/accessibility/accessibility.page').then((m) => m.AccessibilityPage) },
  { path: '**', title: 'Królicza Nora', loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
];
