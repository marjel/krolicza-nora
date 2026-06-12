# Architektura

## Aplikacje klienckie

### kn-frontend

Serwis Królicza Nora publikowany pod `krolicza-nora.com.pl`.

Zawiera strony CMS, blog, adopcje, fundację, kontakt i konto użytkownika.
Nie zawiera katalogu produktów, koszyka, checkoutu ani danych dostawy.

### wkn-frontend

Sklep W Króliczej Norze publikowany pod `wkroliczejnorze.pl`.

Zawiera katalog produktów, koszyk, checkout i zakupową część konta.
Nie zawiera stron informacyjnych serwisu, bloga ani adopcji.

Oba frontendy korzystają ze wspólnych, bezstanowych bibliotek w `packages`.

## Granice domen

### content-api

Właściciel stron i sekcji CMS, bloga, komentarzy, ocen, menu, tłumaczeń oraz
biblioteki mediów. Nie podejmuje decyzji dotyczących cen, stanów magazynowych,
zamówień, płatności ani danych dostawy.

### commerce-api

Właściciel drzewa kategorii produktów, produktów, wariantów, cen, stanów,
koszyka, zamówień, płatności i danych dostawy. Użytkownik jest identyfikowany
przez identyfikator otrzymany z identity-api.

### identity-api

Właściciel jednej, współdzielonej bazy użytkowników, logowania, ról i scope'ów.
Zakres danych dostępny w danej aplikacji wynika ze scope'u oraz API domenowego.
Przykładowo `commerce:addresses` jest wykorzystywany wyłącznie przez sklep.

## Reguły komunikacji

- Każda usługa jest właścicielem swojej bazy i migracji.
- Nie tworzymy relacji bazodanowych pomiędzy usługami.
- Frontendy korzystają z API przez względne ścieżki `/api/...`.
- Caddy kieruje ruch do właściwego API i frontendu na podstawie domeny.
- Współdzielimy stabilne kontrakty, komponenty UI, tokeny motywu i klienta auth.
- Integracje między usługami realizujemy przez jawne API lub zdarzenia.

## Układ repozytorium

- `apps/kn-frontend` - frontend serwisu.
- `apps/wkn-frontend` - frontend sklepu.
- `apps/content-api` - content-api.
- `apps/commerce-api` - commerce-api.
- `apps/identity-api` - identity-api.
- `packages/ui` - współdzielone komponenty Angular.
- `packages/theme` - współdzielone kolory, typografia i globalne style.
- `packages/auth` - frontendowa obsługa sesji i scope'ów.
- `packages/contracts` - kontrakty transportowe.
- `packages/utilities` - bezstanowe funkcje pomocnicze.
- `infra` - bazy, routing i konfiguracja wdrożeniowa.

## Kolejne etapy refaktoryzacji

1. Przenieść pozostałą administrację kategorii i produktów z content-api do commerce-api.
2. Rozdzielić obecny `CmsService` na przypadki użycia stron, bloga, mediów i menu.
3. Usunąć modele commerce i użytkownika ze schematu Prisma content-api.
4. Rozszerzać biblioteki wspólne tylko o elementy rzeczywiście używane przez oba frontendy.
5. Dodać podpisane tokeny sesji oraz autoryzację scope'ów po stronie API.
6. Dodać outbox i zdarzenia integracyjne przed wdrożeniem płatności.
