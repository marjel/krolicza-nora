# Moduł petycji — specyfikacja funkcjonalna i techniczna

Fundacja Królicza Nora · krolicza-nora.com.pl · 1 grudnia 2026 · wersja 1.3

Przepisane z dokumentu przekazanego zespołowi. Decyzje podjęte po lekturze i rozstrzygnięcia luk
są w [decyzje.md](decyzje.md). Klauzule i procedury RODO są w [ochrona-danych.md](ochrona-danych.md).

## 1. Cel i zakres MVP

Moduł serwisu Fundacji obejmuje publikowanie petycji, pobieranie plików PDF, deklarowanie poparcia
bez zakładania konta, potwierdzanie adresów e-mail, licznik poparcia, panel administracyjny i raporty.
Fundacja jest formalnym podmiotem wnoszącym petycję, a użytkownicy deklarują jej poparcie. Nie jest to
obywatelska inicjatywa ustawodawcza, a potwierdzenie adresu e-mail nie stanowi weryfikacji tożsamości.
Formalna petycja musi spełniać wymogi art. 4 ustawy o petycjach; raport poparcia nie zastępuje jej wniesienia.

Moduł należy do content-api oraz kn-frontend. Angular 21, Tailwind, CKEditor 5, NestJS, Prisma/MySQL
i Caddy; wykorzystać istniejące mechanizmy CMS, poczty i sesji. Szczegóły integracji z monorepo
określa rozdział 7.

### Widoki publiczne

| Ścieżka routingu | Funkcja |
|---|---|
| `/petycje` | Wprowadzenie i lista petycji; szczegóły w rozdziale 8. |
| `/petycje/:slug` | Tytuł, opis, treść, adresaci, data, status, licznik aktualnej wersji, PDF, przycisk „Podpisz petycję”. |
| `/petycje/:slug/podpisz` | Formularz, klauzula informacyjna RODO i komunikat po wysłaniu. |
| `/petycje/:slug/potwierdz` | Ekran potwierdzenia po otwarciu linku z wiadomości; świadome wywołanie POST. |
| `/petycje/:slug/pdf` | Pobranie PDF aktualnej wersji; archiwalne wersje dostępne z historii. |

Bez kategorii, komentarzy, publicznych list podpisujących i kont użytkowników w MVP. Kategoryzacja
i dodatkowe dokumenty jako późniejsze rozszerzenia. Interfejs responsywny, dostępny z klawiatury,
z czytelnymi komunikatami błędów, etykietami pól, odpowiednim kontrastem i obsługą i18n.

## 2. Formularz oraz przebieg podpisania

| Pole | Walidacja i wymagania |
|---|---|
| `firstName`, `lastName` | Wymagane; 1–100 znaków każde; Unicode, trim, bez ograniczania do ASCII. |
| `email` | Wymagane; poprawny format, maks. 254 znaki; normalizacja i potwierdzenie. |
| `city`, `countryCode` | Opcjonalne w MVP; miejscowość do 120 znaków, kraj ISO 3166-1 alpha-2, bez zapisu PL, jeśli użytkownik nie wybierze kraju. |
| `supportDeclared` | Wymagana wartość true; deklaracja poparcia określonej wersji. |
| `processingConsent` | Wymagana wartość true; odrębna wyraźna zgoda na przetwarzanie poparcia. |
| `updatesConsent` | Opcjonalne; domyślna wartość false; tylko aktualności tej petycji. |
| `petitionVersionId`, `privacyNoticeVersion` | Wymagane; zgodność z bieżącą opublikowaną wersją i klauzulą. |
| `adultDeclared` | Wymagana wartość true w MVP (decyzja organizacyjna: osoby 18+). |

Nie zbierać numeru PESEL, telefonu, adresu ulicy ani daty urodzenia. Miejscowość i kraj są opcjonalne;
nie są niezbędne do złożenia deklaracji. Nie publikować danych osób podpisujących. Zgoda na
przetwarzanie danych nie jest zgodą na publikację ani przekazanie danych imiennych organom.

### Sekwencja

1. GET szczegółów i wersji
2. POST deklaracji
3. walidacja, kontrola limitów i zapis PENDING wraz z dowodem zgody
4. wysłanie wiadomości przez kolejkę (outbox)
5. link prowadzi do widoku potwierdzenia
6. użytkownik wybiera „Potwierdzam” → POST z tokenem
7. atomowa zmiana na CONFIRMED
8. licznik odświeżony

Sam GET nie potwierdza podpisu (skanery pocztowe).

Token losowy o entropii co najmniej 256 bitów; w bazie wyłącznie skrót SHA-256; ważność 24 godziny.
Ponowienie unieważnia stary token. Potwierdzenie tylko dla aktywnej i aktualnej wersji; zmiana wersji
wymaga ponownego złożenia deklaracji. Link wycofania oddzielny, jednorazowy, również POST. Wycofanie
musi być możliwe także po zamknięciu lub zmianie wersji petycji. Nie umieszczać adresu e-mail ani
nazwiska w adresie URL.

## 3. Model danych — Prisma / MySQL

Identyfikatory encji: `Int @id @default(autoincrement())`, daty UTC, relacje wewnątrz bazy content.
Migracje i indeksy w `apps/content-api/prisma`.

| Encja | Pola i ograniczenia |
|---|---|
| Petition | id, slug (unique), status, currentVersionId (nullable FK), coverImageUrl?, createdAt, updatedAt, publishedAt?, closedAt?. |
| PetitionVersion | id, petitionId FK, version Int, title String, summary Text, content LongText, contentHash Char(64), pdfPath?, pdfHash?, createdAt, publishedAt?. Unique(petitionId, version). |
| PetitionRecipient | id, petitionVersionId FK, name, description?, address?, websiteUrl?. Adresaci należą do wersji. |
| PetitionSignature | id, petitionVersionId FK, firstName, lastName, email, emailKey, city?, countryCode?, status, createdAt, confirmedAt?, withdrawnAt?, privacyNoticeVersion, supportDeclaredAt, adultDeclaredAt. Unique(petitionVersionId, emailKey). |
| PetitionConsent | id, signatureId FK, type (PROCESSING / UPDATES), noticeVersion, textHash, grantedAt, revokedAt?. Zachować dokładny tekst w wersjonowanym rejestrze klauzul. |
| PetitionToken | id, signatureId FK, purpose (CONFIRM / WITHDRAW / UNSUBSCRIBE), tokenHash unique, expiresAt, usedAt?, revokedAt?. Jedno źródło danych o tokenach; unieważnienie przez revokedAt?. |
| PetitionAudit / MailOutbox | Audit: actorId, action, entityId, timestamp, minimalne metadane. Outbox: signatureId, template, status, attempts, nextAttemptAt, createdAt; bez jawnego tokenu poza szyfrowaną kolejką. |

`emailKey`: HMAC-SHA256 ze znormalizowanego adresu e-mail; sekret poza bazą. Nie usuwać znaczników po
znaku `+` ani kropek w części lokalnej adresu. Deduplikacja w obrębie wersji, nie w obrębie osób.
Normalizacja: usuwać skrajne białe znaki i normalizować domenę; nie utożsamiać różnych skrzynek.
Nie nadpisywać potwierdzonej deklaracji ponownym zgłoszeniem. Ograniczyć dostęp do jawnego adresu
e-mail; szyfrowanie danych i kopii. Indeksy: (petitionVersionId, status, confirmedAt), tokenHash,
expiresAt, (status, createdAt).

```
PetitionStatus  = DRAFT | ACTIVE | CLOSED | ARCHIVED
SignatureStatus = PENDING | CONFIRMED | WITHDRAWN | EXPIRED
```

## 4. Publiczne REST API

| Metoda / ścieżka (prefiks `/api/cms/petitions`) | Kontrakt |
|---|---|
| `GET /` | 200: lista stronicowana, status, slug, tytuł, summary, count. |
| `GET /:slug` | 200: aktualna wersja, adresaci, skrót treści, PDF, status, licznik; 404 dla szkiców. |
| `GET /:slug/stats` | 200: versionId, confirmedCount, asOf (UTC). |
| `GET /:slug/pdf` | 200 application/pdf; Content-Disposition; 404 gdy brak. |
| `GET /:slug/versions/:version/pdf` | 200 PDF historycznej wersji; tylko opublikowane. |
| `POST /:slug/signatures` | 202 jednolita odpowiedź; 400 walidacja, 409 nieaktualna wersja / zamknięta, 429 limit. |
| `POST /signatures/confirm` | 200 potwierdzenie; 400: nieważny token; 409 wersja nieaktywna. Idempotencja bez ponownego naliczania. |
| `POST /signatures/resend` | 202 dla każdego poprawnego żądania; slug, email; limit. |
| `POST /signatures/withdraw/request` | 202; slug, email; link do wycofania bez ujawniania istnienia podpisu. |
| `POST /signatures/withdraw` | 200 po weryfikacji tokenu; wycofanie i aktualizacja licznika. |
| `POST /signatures/unsubscribe` | 200 po weryfikacji tokenu; wycofanie zgody na aktualności. |

### Przykład `POST /:slug/signatures`

```json
{
  "petitionVersionId": 123, "firstName": "Jan",
  "lastName": "Kowalski", "email": "jan@example.com",
  "city": "Poznań", "countryCode": "PL",
  "supportDeclared": true, "processingConsent": true,
  "adultDeclared": true, "privacyNoticeVersion": "1.0",
  "updatesConsent": false
}
```

```
202 {"status":"ACCEPTED","message":"Sprawdź pocztę."}
POST confirm / withdraw / unsubscribe: {"token":"..."}
```

DTO: ValidationPipe whitelist + forbidNonWhitelisted; limity rozmiaru; błędy z kodem i tłumaczeniem
frontendowym. Bez danych osobowych w odpowiedziach publicznych. Dokumentacja OpenAPI (Swagger)
i testy kontraktów.

## 5. Administracja i publikacja

| Metoda / ścieżka (prefiks `/api/cms/admin/petitions`) | Funkcja |
|---|---|
| `GET /`; `POST /` | Lista i utworzenie szkicu. |
| `PATCH /:id` | Edycja metadanych technicznych; nie treści opublikowanej. |
| `POST /:id/versions` | Utworzenie szkicu wersji. |
| `PATCH /:id/versions/:versionId` | Edycja szkicu, adresaci i treść. |
| `POST /:id/versions/:versionId/pdf` | Przesłanie PDF, walidacja i zapis skrótu pliku. |
| `POST /:id/publish` | Publikacja wskazanej wersji (versionId) w transakcji. |
| `POST /:id/close`; `POST /:id/archive` | Zakończenie zbierania poparcia; archiwizacja. |
| `GET /:id/signatures` | Lista stronicowana, filtrowanie; dostęp ograniczony. |
| `GET /:id/stats` | Statystyki według wersji, statusu i dnia. |
| `GET /:id/export` | Raport zbiorczy w formacie PDF lub CSV; eksport imienny wyłącznie w wyjątkowym trybie z uzasadnieniem i audytem. |

Autoryzacja: AdminAuthService i sesje identity-api. Rozdzielić uprawnienia do edycji, publikacji,
danych osobowych i raportów; domyślnie odmowa dostępu. Szczegóły integracji w rozdziale 7.

Publikacja zamraża tytuł, treść, adresatów i PDF. Skrót obejmuje deterministycznie serializowany zapis
treści i adresatów; skrót PDF jest odrębny. Korekta merytoryczna tworzy nową wersję; stare deklaracje
pozostają przypisane do starej wersji i nie są automatycznie sumowane. Raport zawiera wersję, skrót
treści, okres, liczbę potwierdzonych i wycofanych, metodę weryfikacji i ograniczenia.

W MVP plik PDF jest przesyłany ręcznie; administrator potwierdza zgodność z treścią. Weryfikacja typu
MIME i sygnatury pliku, limit np. 20 MB, skan bezpieczeństwa, losowa nazwa pliku, brak wykonywania
treści. Dokumenty publiczne i raporty prywatne w oddzielnych zasobach.

## 6. Bezpieczeństwo i eksploatacja

TLS, HSTS, CSP, sanitizacja HTML CKEditor po stronie serwera, CORS ograniczony do dozwolonych źródeł,
ochrona CSRF przy sesjach opartych na plikach cookie, bezpieczne nagłówki i kontrola dostępu na każdym
endpoincie. Token przekazywać we fragmencie URL; wyłączyć analitykę, stosować Referrer-Policy:
no-referrer i usunąć token z adresu po odczycie.

Limity żądań według IP i HMAC adresu e-mail (np. 5 zgłoszeń na 15 minut na IP i 3 wysyłki na godzinę
na adres; dostosować po testach); CAPTCHA dopiero po analizie dostawcy i transferów danych w rozumieniu
RODO, preferować rozwiązanie minimalizujące dane. Nie zapisywać w logach treści żądań, tokenów ani
adresów e-mail. Limitowanie nie zastępuje unikalnego indeksu i transakcji.

MailService: SMTP lub API pocztowe; SPF, DKIM, DMARC, kolejka, ponowienia i alerty. Wyłączyć transport
log w produkcji. Sekrety poza repozytorium. Szyfrowane kopie zapasowe, test odtworzenia i ponowne
wykonanie usunięć po odtworzeniu. Eksport CSV zabezpieczyć przed interpretacją danych jako formuł arkusza.

### Kryteria odbioru

Testy: zgodność publikacji i PDF; duplikat i równoległe POST nie zwiększają licznika; żądanie GET nie
potwierdza poparcia; zużyty token nie zmienia stanu ponownie, a przeterminowany jest odrzucany; stara
wersja nie jest liczona do nowej; zamknięcie blokuje zgłoszenia; wycofanie zmniejsza licznik; brak
wycieku danych przez API, logi, eksport lub błędy; uprawnienia sprawdzone; poprawne działanie na
urządzeniach mobilnych i obsługa klawiatury; przetestowana retencja i odtwarzanie kopii.

### Kolejność realizacji

1. Moduł NestJS, migracje Prisma, konfiguracja SMTP i RBAC.
2. Panel szkiców i publikacja wersji oraz PDF.
3. Publiczna lista i szczegóły.
4. Formularz, tokeny, poczta i licznik.
5. Wycofanie, retencja i raporty.
6. Testy integracyjne/E2E, przegląd bezpieczeństwa i akceptacja RODO.
7. Wdrożenie i monitoring.

Warunek uruchomienia: zatwierdzenie klauzul, danych administratora, okresów retencji i dostawców;
patrz odrębny dokument RODO. Źródła: ustawa o petycjach, art. 2, 4, 8
(eli.gov.pl/eli/DU/2018/870/ogl); RODO, art. 5, 6, 9, 13, 25, 28, 32
(eur-lex.europa.eu/eli/reg/2016/679/oj?locale=PL).

## 7. Integracja z istniejącą architekturą

### Granice domenowe

Nowy PetitionModule w `apps/content-api/src/petitions`, importowany w AppModule. Modele i migracje
w `apps/content-api/prisma/schema.prisma`; klient Prisma pozostaje lokalny dla content-api. Nie tworzyć
relacji bazodanowych z identity-api ani commerce-api. Identyfikator administratora w audycie pochodzi
z sesji i jest referencją logiczną, nie kluczem obcym.

### Routing i kontrakty

Kontrolery: `@Controller('api/cms/petitions')` oraz `@Controller('api/cms/admin/petitions')`. Istniejące
`proxy.conf.json` i `infra/Caddyfile` przekazują `/api/cms` do content-api. Publiczne kontrakty DTO
i typy umieścić w `packages/contracts` zgodnie z konwencjami projektu. Nie udostępniać danych osobowych
w kontraktach publicznych.

### Frontend

W `apps/kn-frontend/src/app/features/petitions` utworzyć stronę główną z wprowadzeniem i listą oraz
widoki szczegółów, podpisania, potwierdzenia i wycofania. Dodać lazy-loaded routes w `app.routes.ts`
przed trasą `**`. Wykorzystać Angular Signals, Reactive Forms, `packages/ui` i `packages/theme`. Dodać
pozycję menu CMS. Panel `/admin/petycje` z adminGuard, CKEditor 5 i i18n. Sklep wkn-frontend pozostaje
bez zmian.

### Autoryzacja i izolacja

`AdminAuthService.requireAdmin` weryfikuje token Bearer i rolę ADMIN. Każdy endpoint administracyjny
musi mieć kontrolę po stronie serwera; sam adminGuard nie wystarcza. Przed dostępem do danych osobowych
wdrożyć odrębne uprawnienia domenowe powiązane z identity-api albo zamkniętą listę upoważnionych
identyfikatorów. Ponieważ oba serwisy korzystają z content-api, ograniczyć operacje petycji do domeny
Fundacji na poziomie Caddy oraz kontrolować Origin dla operacji przeglądarkowych.

### Poczta i dokumenty

Udostępnić istniejący MailService z content-api przez wspólny moduł; obsługuje SMTP oraz API pocztowe.
Outbox petycji ma odrębne reguły retencji, ponowień i szyfrowania tokenów. Obecny upload CMS akceptuje
obrazy, dlatego wdrożyć odrębny upload PDF. Raportów prywatnych nie umieszczać w publicznym katalogu
`/api/uploads`.

### Wdrożenie i odbiór

Migracje tylko w bazie content. Uruchomić `db:prepare`, migracje zgodnie z procedurą projektu, build
i test z katalogu głównego. Dodać testy integracyjne autoryzacji, transakcji i poczty oraz testy E2E
publicznego przepływu. Sprawdzić routing produkcyjny i niedostępność danych petycji przez domenę
sklepu. Odniesienie: `docs/architecture.md` i `README.md`.

## 8. Struktura strony i teksty interfejsu

### Strona główna `/petycje`

Stała strona dostępna z menu głównego pod nazwą „Petycje”. Wprowadzenie edytowane w CMS, niezależnie
od treści poszczególnych petycji. Poniżej dynamiczna lista z API `GET /api/cms/petitions`. Na początku
jedna pozycja. Bez kategorii i bez dodatkowego podziału na podstrony listy.

### Tekst wprowadzenia

> **Petycje**
>
> Jednym z celów Fundacji Królicza Nora jest inicjowanie zmian w prawie dotyczących ochrony zwierząt.
> Petycja jest jednym z instrumentów umożliwiających wystąpienie do organów państwa z postulatem zmiany
> obowiązujących przepisów. Za pośrednictwem tej strony publikujemy petycje przygotowywane przez
> Fundację, ich uzasadnienia oraz informacje o przebiegu postępowań.
>
> Każdą petycję można przeczytać, pobrać w formacie PDF i poprzeć za pomocą formularza. Fundacja jest
> formalnym podmiotem wnoszącym petycje, a zebrane deklaracje dokumentują społeczne poparcie dla
> zawartych w nich postulatów.

### Lista i strona konkretnej petycji

Nagłówek listy: Petycje Fundacji. Każda pozycja zawiera tytuł, krótki opis, status, datę publikacji,
licznik potwierdzonych deklaracji oraz odnośnik „Przeczytaj petycję”. Pierwsza pozycja: „Petycja
w sprawie zakazu sprzedaży królików w sklepach zoologicznych w Polsce”. Slug: `zakaz-sprzedazy-krolikow`.

Widok `/petycje/:slug`: tytuł, adresaci, pełna treść i uzasadnienie, dokumenty PDF, licznik oraz
przyciski „Podpisz petycję” i „Pobierz PDF”. Tekst pierwszej petycji będzie publikowany po
zatwierdzeniu jej treści. Kolejne petycje dodaje się w panelu bez zmian routingu.

### Formularz i komunikaty

- Podpisz petycję. Aby poprzeć petycję, wypełnij formularz i potwierdź deklarację za pomocą linku
  przesłanego na podany adres e-mail. Nie musisz zakładać konta.
- Po wysłaniu: Sprawdź pocztę i potwierdź poparcie.
- Po potwierdzeniu: Twoje poparcie zostało zarejestrowane.
- Po zamknięciu: Zbieranie deklaracji poparcia zostało zakończone.
- Odnośnik: Wycofaj poparcie.

Stopka: Fundacja Królicza Nora, ul. Strzelecka 29A/39, 61-846 Poznań | KRS 0001279381,
NIP 7831967760, REGON 546191804, fundacja@krolicza-nora.com.pl
