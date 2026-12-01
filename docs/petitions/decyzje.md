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
| Walidacja wejścia | Projekt nie używa `class-validator`; walidujemy ręcznie z twardą białą listą pól (nieznane pole → 400), co odpowiada `whitelist + forbidNonWhitelisted`. |

## Wdrożenie

1. Praca w gałęziach od `develop`, PR-y do `develop`.
2. Staging (dostęp tylko przez tunel SSH, `noindex`) — tam moduł jest włączony i weryfikuje go admin.
   Staging nie ma SMTP, więc maile z linkami są w logach `content-api`.
3. Moduł jest za flagą `PETITIONS_ENABLED` (domyślnie wyłączona). Dzięki temu kod może trafić do `main`
   razem z innymi zmianami, zanim zarząd zatwierdzi listę kontrolną RODO.
4. Po wyraźnej zgodzie flaga jest włączana na produkcji.

## Zadania

- [x] Specyfikacje w repo (`docs/petitions/`).
- [x] Fundament: modele Prisma i migracja, `PetitionModule` za flagą, kryptografia (tokeny, HMAC, szyfrowanie), kontrakty.
- [ ] Panel: szkice, wersje, adresaci, upload PDF, publikacja, zamknięcie, archiwizacja, data końca postępowania.
- [ ] Skan PDF (ClamAV) i osobny, niepubliczny katalog dokumentów.
- [ ] Publiczna lista i szczegóły, strona `/petycje` z wprowadzeniem z CMS, pozycja menu.
- [ ] Formularz, klauzula, tokeny, outbox, potwierdzenie, ponowna wysyłka, limity, licznik.
- [ ] Wycofanie i wypisanie z aktualności.
- [ ] Joby retencji, dziennik usunięć (do powtórzenia po odtworzeniu kopii).
- [ ] Raporty i eksport (próg 5 dla grup geograficznych, ochrona CSV przed formułami).
- [ ] Wysyłka aktualności o petycji: w panelu administrator pisze treść, wysyłka przez outbox do osób CONFIRMED ze zgodą na aktualności, w każdym mailu link do wypisania.
- [ ] Caddy: operacje petycji tylko na domenie Fundacji, nagłówki (CSP, Referrer-Policy), retencja logów 30 dni.
- [ ] Testy E2E i kryteria odbioru.
