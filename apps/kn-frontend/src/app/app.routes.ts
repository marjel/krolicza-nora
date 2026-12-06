import { inject } from '@angular/core';
import { RedirectFunction, Router, Routes } from '@angular/router';
import { adminGuard, scopeGuard } from './core/admin.guard';

/**
 * Petitions moved under "Działania fundacji". Links already shared on social media and
 * in e-mails still point to /petycje/..., so they keep working, including the
 * #token=... fragment of confirm/withdraw links and any query string.
 */
const toActivitiesPetitions: RedirectFunction = ({ url, queryParams, fragment }) =>
  inject(Router).createUrlTree(['/dzialania/petycje', ...url.map((segment) => segment.path)], {
    queryParams,
    fragment: fragment ?? undefined,
  });

export const routes: Routes = [
  { path: '', title: 'Królicza Nora', loadComponent: () => import('./features/home/home/home.page').then((m) => m.HomePage) },
  { path: 'misja', title: 'Misja', data: { cmsSlug: 'misja' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'zwierzaki-na-tymczasie', title: 'Zwierzaki na tymczasie', data: { cmsSlug: 'zwierzaki-na-tymczasie' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'media-spolecznosciowe', title: 'Media społecznościowe', data: { cmsSlug: 'media-spolecznosciowe', template: 'social' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'wideo', title: 'Wideo', data: { cmsSlug: 'wideo' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'blog', title: 'Blog', loadComponent: () => import('./features/blog/blog/blog.page').then((m) => m.BlogPage) },
  { path: 'blog/:slug', title: 'Artykuł', data: { ownBackLink: true }, loadComponent: () => import('./features/blog/article/article.page').then((m) => m.ArticlePage) },
  { path: 'adopcje', title: 'Adopcje', loadComponent: () => import('./features/adoptions/adoptions-home/adoptions-home.page').then((m) => m.AdoptionsHomePage) },
  { path: 'adopcje/kroliczki', title: 'Króliczki do adopcji', loadComponent: () => import('./features/adoptions/adoption-list/adoption-list.page').then((m) => m.AdoptionListPage) },
  { path: 'adopcje/kroliczki/:slug', title: 'Ogłoszenie adopcyjne', data: { ownBackLink: true }, loadComponent: () => import('./features/adoptions/adoption-detail/adoption-detail.page').then((m) => m.AdoptionDetailPage) },
  // Mapa adopcji tymczasowo wyłączona (prośba organizacji o usunięcie z mapy). Stare linki przekierowują do listy ogłoszeń.
  { path: 'adopcje/mapa', pathMatch: 'full', redirectTo: 'adopcje/kroliczki' },
  { path: 'adopcje/kreator-opiekuna', title: 'Kreator opiekuna', loadComponent: () => import('./features/adoptions/guardian-creator/guardian-creator.page').then((m) => m.GuardianCreatorPage) },
  { path: 'fundacja', title: 'Fundacja', data: { cmsSlug: 'fundacja' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'fundacja/cel', title: 'Cel fundacji', data: { cmsSlug: 'cel' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'fundacja/o-fundacji', title: 'Fundacja Króliczej Nory', data: { cmsSlug: 'o-fundacji' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'fundacja/statut', title: 'Statut', data: { cmsSlug: 'statut' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  // Registry data and contact are one page ("Dane i kontakt" in the menu); old links still work.
  { path: 'fundacja/dane', pathMatch: 'full', redirectTo: 'kontakt' },
  { path: 'fundacja/historia', title: 'Historia Króliczej Nory', data: { cmsSlug: 'historia' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'dzialania', title: 'Działania fundacji', data: { cmsSlug: 'dzialania' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'dzialania/interwencje', title: 'Interwencje', data: { cmsSlug: 'interwencje' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'wolontariat', title: 'Wolontariat', data: { cmsSlug: 'wolontariat' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'wolontariat/jak-zostac-wolontariuszem', title: 'Jak zostać wolontariuszem', data: { cmsSlug: 'jak-zostac-wolontariuszem' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'jak-pomoc', title: 'Jak pomóc', data: { cmsSlug: 'jak-pomoc' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'jak-pomoc/bazarek', title: 'Bazarek na Facebooku', data: { cmsSlug: 'bazarek' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'jak-pomoc/zbiorki', title: 'Zbiórki', data: { cmsSlug: 'zbiorki' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  // The CMS editor finds a page by the last segment of its address, so the slug is "konto".
  { path: 'jak-pomoc/konto', title: 'Konto fundacji', data: { cmsSlug: 'konto', template: 'transfer' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'pilna-pomoc', title: 'Pilna pomoc', data: { cmsSlug: 'pilna-pomoc' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'fundacja/adopcje', title: 'Króliczki do adopcji', data: { cmsSlug: 'adopcje' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'kontakt', title: 'Dane i kontakt', data: { cmsSlug: 'kontakt' }, loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
  { path: 'konto', title: 'Konto', loadComponent: () => import('./features/account/account/account.page').then((m) => m.AccountPage) },
  { path: 'admin', title: 'Panel administratora', canActivate: [adminGuard], loadComponent: () => import('./features/admin/panel/admin-panel.page').then((m) => m.AdminPanelPage) },
  { path: 'admin/search-console', title: 'Google Search Console', canActivate: [scopeGuard(['analytics:read', 'cms:admin'])], loadComponent: () => import('./features/admin/search-console/search-console.page').then((m) => m.SearchConsolePage) },
  { path: 'potwierdzenie-rejestracji', title: 'Potwierdzenie rejestracji', loadComponent: () => import('./features/registration-confirmation/registration-confirmation.page').then((m) => m.RegistrationConfirmationPage) },
  { path: 'reset-hasla', title: 'Ustaw nowe hasło', loadComponent: () => import('./features/password-reset/password-reset.page').then((m) => m.PasswordResetPage) },
  { path: 'dostepnosc', title: 'Dostępność', loadComponent: () => import('./features/accessibility/accessibility/accessibility.page').then((m) => m.AccessibilityPage) },
  { path: 'dzialania/petycje', title: 'Petycje', loadComponent: () => import('./features/petitions/petitions-list.page').then((m) => m.PetitionsListPage) },
  { path: 'dzialania/petycje/:slug', title: 'Petycja', loadComponent: () => import('./features/petitions/petition-detail.page').then((m) => m.PetitionDetailPage) },
  { path: 'dzialania/petycje/:slug/podpisz', title: 'Podpisz petycję', loadComponent: () => import('./features/petitions/petition-sign.page').then((m) => m.PetitionSignPage) },
  { path: 'dzialania/petycje/:slug/potwierdz', title: 'Potwierdź poparcie', data: { mode: 'confirm' }, loadComponent: () => import('./features/petitions/petition-token-action.page').then((m) => m.PetitionTokenActionPage) },
  { path: 'dzialania/petycje/:slug/wycofaj', title: 'Wycofaj poparcie', data: { mode: 'withdraw' }, loadComponent: () => import('./features/petitions/petition-token-action.page').then((m) => m.PetitionTokenActionPage) },
  { path: 'dzialania/petycje/:slug/pdf', title: 'Petycja (PDF)', loadComponent: () => import('./features/petitions/petition-pdf-redirect.page').then((m) => m.PetitionPdfRedirectPage) },
  { path: 'dzialania/petycje/:slug/:document', title: 'Petycja', loadComponent: () => import('./features/petitions/petition-detail.page').then((m) => m.PetitionDetailPage) },
  { path: 'petycje', children: [{ path: '**', redirectTo: toActivitiesPetitions }] },
  { path: 'admin/petycje', title: 'Petycje — panel', canActivate: [adminGuard], loadComponent: () => import('./features/petitions/admin/admin-petitions.page').then((m) => m.AdminPetitionsPage) },
  { path: 'admin/petycje/:id', title: 'Petycja — panel', canActivate: [adminGuard], loadComponent: () => import('./features/petitions/admin/admin-petition-edit.page').then((m) => m.AdminPetitionEditPage) },
  { path: '**', title: 'Królicza Nora', loadComponent: () => import('./features/content-page/content-page.component').then((m) => m.ContentPageComponent) },
];
