# Moduł petycji — decyzje i plan prac

Uzupełnia [specyfikację modułu](specyfikacja-modulu.md) i [dokument RODO](ochrona-danych.md).
Tu zapisujemy rozstrzygnięcia luk w specyfikacji. Stan na 1 grudnia 2026.

## Decyzje

| Temat | Decyzja |
|---|---|
| Rejestr klauzul | Tabela `PetitionConsentNotice`: rodzaj, wersja, pełny tekst, SHA-256 tekstu. Zgoda (`PetitionConsent`) wskazuje wersję i skrót tekstu, który osoba zobaczyła. Opublikowanej wersji klauzuli nie edytujemy — zmiana to nowa wersja. |
| Adres e-mail w bazie | Szyfrowany w aplikacji (AES-256-GCM), klucz w zmiennej środowiskowej `PETITIONS_DATA_KEY`. Deduplikacja przez `emailKey` (HMAC-SHA256, sekret `PETITIONS_EMAIL_HMAC_KEY`). |
| Skan PDF | Kontener ClamAV obok content-api (osobny PR). |
| Ponowne podpisanie | Wiersz EXPIRED lub WITHDRAWN, którego jeszcze nie usunął job retencji, wraca do PENDING jako nowa deklaracja: nowe dane, nowe zgody, `createdAt` i 7 dni retencji liczone od nowa. Wiersza CONFIRMED nie nadpisujemy. |
| Teksty maili | Forma neutralna płciowo, np. „Jeśli ta deklaracja nie pochodzi od Ciebie, zignoruj tę wiadomość.” |
| Aktualności (MVP) | Zbieramy wyłącznie zgodę i obsługujemy wypisanie. Wysyłka aktualności jest osobnym zadaniem (niżej). |
| Koniec postępowania | Administrator wpisuje ręcznie w panelu datę zakończenia postępowania przez organ (`Petition.proceedingsEndedAt`). Dane CONFIRMED usuwamy 12 miesięcy po późniejszej z dat `closedAt` i `proceedingsEndedAt`. Bez tej daty dane nie są usuwane automatycznie, a panel przypomina o rocznym przeglądzie. |
| Małe grupy geograficzne | Próg 5: w każdym zestawieniu według miejscowości lub kraju pozycje z mniej niż 5 deklaracjami łączymy w „Pozostałe”. |
| Miejsce w menu | „Fundacja” jest osobną pozycją menu głównego, między „Królicza Nora” a „Blog” (wcześniej podpozycja „Królicza Nora”); pod nią Cel, Statut, Dane i Petycje. Etykieta zawsze „Fundacja” / „Foundation”, niezależnie od etykiety w CMS. |
| Dokumenty petycji | Projekt ustawy, uzasadnienie i inne dokumenty to zakładki na stronie petycji (`/petycje/:slug/:dokument`), z treścią w nurcie strony i PDF-em. Mają własne wersje (`PetitionDocument`, `PetitionDocumentVersion`): publikacja nowej wersji dokumentu nie zmienia wersji petycji i nie zeruje licznika, bo poparcie dotyczy postulatu, a nie brzmienia projektu. Przy projekcie ustawy (rodzaj `LEGISLATIVE_DRAFT`) strona i formularz pokazują notkę, że projekt jest wersją roboczą. Nazwy `podpisz`, `potwierdz`, `wycofaj`, `pdf` są zarezerwowane. |
| Wysyłka maili | Od 3 grudnia 2026 r. petycje i formularz kontaktowy wysyłają przez Brevo (300 maili dziennie w darmowym planie), a rejestracja przez Resend (100 dziennie). Gdy dostawca odmawia wszystkiego (limit, płatność, klucz), cała kolejka czeka i próbuje co 15 minut, bez zużywania prób. Wiadomość przepada dopiero po 5 dniach albo po 6 odrzuceniach tej konkretnej wiadomości. Przyczyna jest w logu (`PetitionMail`), bez adresów. |
| Ponowny podpis tym samym adresem | Strona odpowiada wszystkim tak samo, żeby nikt nie mógł sprawdzić, czy dany adres podpisał petycję. Właściciel skrzynki dostaje mail „Twój podpis jest już policzony” (szablon `ALREADY_CONFIRMED`), najwyżej raz na dobę. |
| Ważność linku i licznik | 24 godziny liczą się od wysłania maila, a nie od podpisania. Podpis nie wygasa, dopóki osoba ma ważny link albo link czeka w kolejce. Ważny link zawsze zwiększa licznik. Usunięcie po 7 dniach od zgłoszenia bez zmian. |
| Walidacja wejścia | Projekt nie używa `class-validator`; walidujemy ręcznie z twardą białą listą pól (nieznane pole → 400), co odpowiada `whitelist + forbidNonWhitelisted`. |

## Wdrożenie

1. Praca w gałęziach od `develop`, PR-y do `develop`.
2. Staging (dostęp tylko przez tunel SSH, `noindex`) — tam moduł jest włączony i weryfikuje go admin.
   Staging nie ma SMTP, więc maile z linkami są w logach `content-api`.
3. Moduł nie ma flagi włączającej. Pierwotnie był za `PETITIONS_ENABLED`, żeby kod mógł trafić do `main`
   przed akceptacją listy kontrolnej RODO. 1 grudnia 2026 r. zgoda na publikację została przekazana przez
   admina, więc flaga została usunięta: po wdrożeniu moduł działa od razu, a „Petycje” są zawsze w menu.
   Zmiany modułu idą na produkcję razem z najbliższym wydaniem `develop` → `main`.

## Zadania

Zrobione w PR wprowadzającym moduł:

- [x] Specyfikacje w repo (`docs/petitions/`).
- [x] Model danych i migracja, `PetitionModule` za flagą, kryptografia (tokeny, HMAC, szyfrowanie), kontrakty.
- [x] Panel `/admin/petycje`: szkice, wersje, adresaci, upload PDF (sygnatura `%PDF-`, 20 MB, losowa nazwa, katalog poza `/api/uploads`), publikacja w transakcji ze skrótami treści i PDF, zamknięcie, archiwizacja, data końca postępowania, statystyki.
- [x] Strona `/petycje` (wprowadzenie z CMS, strona `petycje`, z tekstem ze specyfikacji jako zapasowym), `/petycje/:slug`, `/petycje/:slug/pdf`.
- [x] Formularz z klauzulą i odrębnymi zgodami, rejestr klauzul, tokeny w fragmencie URL, outbox z ponowieniami, potwierdzenie przez POST, ponowna wysyłka, limity (IP i HMAC adresu), licznik.
- [x] Wycofanie poparcia (także po zamknięciu i zmianie wersji) i endpoint wypisania z aktualności.
- [x] Job retencji (EXPIRED po 24 h, usuwanie niepotwierdzonych po 7 dniach, wycofanych przy najbliższym przebiegu, potwierdzonych 12 miesięcy po końcu postępowania) z dziennikiem usunięć.
- [x] Raport zbiorczy CSV (próg 5 dla grup geograficznych, ochrona przed formułami), lista podpisów tylko dla ID z `PETITIONS_PERSONAL_DATA_ADMIN_IDS`, audyt operacji.
- [x] Dokumenty petycji (projekt ustawy, uzasadnienie) jako zakładki z treścią i PDF-em, wersjonowane osobno od petycji; zarządzanie w panelu.
- [x] Caddy: endpointy petycji zwracają 404 na domenie sklepu, `Referrer-Policy: no-referrer` na `/petycje/*`; wolumen na pliki petycji.

Do zrobienia później:

- [ ] Wysyłka aktualności o petycji: w panelu administrator pisze treść, wysyłka przez outbox do osób CONFIRMED ze zgodą na aktualności, w każdym mailu link do wypisania (token UNSUBSCRIBE).
- [ ] Skan PDF (ClamAV) przed zapisem pliku.
- [ ] Ponowne wykonanie usunięć po odtworzeniu kopii: dziennik `PetitionErasure` trzeba eksportować poza bazę, bo kopia sprzed usunięcia go nie zawiera.
- [ ] Raport zbiorczy w PDF (jest CSV).
- [ ] Retencja logów Caddy 30 dni, CSP i HSTS dla domeny Fundacji.
- [ ] Testy E2E przepływu podpisu i pozostałe testy integracyjne na bazie (maile i licznik są w `test/petition-mail.int-spec.ts`).
- [ ] Dokumentacja OpenAPI (Swagger) — w projekcie nie ma jej dla żadnego API; odłożona do wspólnego wdrożenia dla wszystkich API.

## Uruchomienie na stagingu i produkcji

1. W `infra/.env.staging` / `infra/.env.prod` ustaw `PETITIONS_DATA_KEY` i `PETITIONS_EMAIL_HMAC_KEY`
   (każdy osobno: `openssl rand -hex 32`). Bez nich podpisywanie zwraca 503, a w logu `content-api`
   jest komunikat o brakujących kluczach. Utrata `PETITIONS_DATA_KEY`
   oznacza utratę dostępu do zapisanych adresów — zachowaj go w menedżerze haseł.
2. W CMS utwórz stronę `petycje` z tekstem wprowadzenia (bez niej strona pokazuje tekst ze specyfikacji).
   Pozycji menu nie dodaje się w CMS: menu główne jest składane w kodzie (`normalizeContentNavigation`
   w `kn-frontend`). „Petycje” są w menu pod „Fundacja” (obok Cel, Statut, Dane).
3. W panelu `/admin/petycje` utwórz petycję (slug `zakaz-sprzedazy-krolikow`), wpisz treść i adresatów,
   prześlij PDF i opublikuj dopiero po zatwierdzeniu treści.
4. Kafelek „Petycje” na stronie Fundacji dodaje się w CMS (przycisk bloku głównego → `/petycje`).

## Maile, które nie doszły

Skrypt `petition-links` wystawia nowe linki i przywraca potwierdzenia, które nie weszły do licznika.
Na wejściu dostaje numery podpisów, po jednym w wierszu. Bez `--apply` tylko pokazuje, co by zrobił,
i wypisuje same liczby. Nowe linki rozsyła działający `content-api`, zwykle w ciągu minuty.

```bash
# numery podpisów z porzuconymi mailami
echo "SELECT DISTINCT signatureId FROM PetitionMailOutbox WHERE status='FAILED';" | sudo docker exec -i krolicza_nora_content_db_prod sh -c 'mysql -N -uroot -p"$MYSQL_ROOT_PASSWORD" krolicza_nora' > ~/podpisy.txt

# podgląd, a potem to samo z --apply
sudo docker exec -i krolicza_nora_content_api_prod node dist/src/scripts/petition-links.js < ~/podpisy.txt
sudo docker exec -i krolicza_nora_content_api_prod node dist/src/scripts/petition-links.js --apply < ~/podpisy.txt
```
