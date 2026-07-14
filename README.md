# Królicza Nora

Monorepo dwóch niezależnych serwisów internetowych korzystających ze wspólnego
systemu wizualnego i jednej bazy użytkowników.

## Aplikacje i domeny

- `apps/kn-frontend` - serwis KrĂłlicza Nora, docelowo `krolicza-nora.com.pl`.
- `apps/wkn-frontend` - sklep W KrĂłliczej Norze, docelowo `wkroliczejnorze.pl`.
- `apps/content-api` - CMS, strony, blog, fundacja, adopcje, menu, tłumaczenia i media.
- `apps/commerce-api` - produkty, koszyk, zamówienia i płatności.
- `apps/identity-api` - wspólni użytkownicy, role i uprawnienia.

Wspólne elementy znajdują się w `packages`:

- `ui` - komponenty Angular używane przez oba frontendy,
- `theme` - kolory, typografia i globalne style,
- `auth` - frontendowa obsługa sesji i uprawnień,
- `contracts` - stabilne kontrakty transportowe.
- `utilities` - bezstanowe funkcje pomocnicze.

Więcej informacji: [docs/architecture.md](docs/architecture.md).

## Wymagania

- Docker Desktop
- Node.js 22 i npm
- Git

W PowerShell używaj `npm.cmd` oraz `npx.cmd`, aby uniknąć błędów polityki
uruchamiania skryptów `npm.ps1`.

W VS Code otwieraj katalog główny `C:\ws\krolicza-nora`. Zadania dostępne przez
`Terminal > Run Task...` korzystają bezpośrednio z `npm.cmd`, więc nie wymagają
zmiany PowerShell Execution Policy.

## Pierwsze uruchomienie lokalne

### 1. Instalacja zależności

```powershell
cd C:\ws\krolicza-nora
npm.cmd ci
```

### 2. Uruchomienie trzech baz

```powershell
npm.cmd run infra:up
npm.cmd run infra:status
```

Lokalne bazy i Adminery:

| Domena | MySQL | Adminer | Użytkownik | Hasło |
|---|---:|---:|---|---|
| content | `3306` | `http://localhost:8080` | `appuser` | `apppassword` |
| commerce | `3307` | `http://localhost:8081` | `commerce` | `commerce_dev` |
| identity | `3308` | `http://localhost:8082` | `identity` | `identity_dev` |

W Adminerze jako serwer podaj odpowiednio `content-db`, `commerce-db` albo
`identity-db`.

### 3. Utworzenie lokalnych plikĂłw konfiguracyjnych

Pliki `.env` są lokalne i nie trafiają do repozytorium. Utwórz je jednorazowo:

```powershell
Copy-Item apps/content-api/.env.example apps/content-api/.env
Copy-Item apps/commerce-api/.env.example apps/commerce-api/.env
Copy-Item apps/identity-api/.env.example apps/identity-api/.env
```

Każde API podczas uruchamiania automatycznie wczytuje własny plik `.env`.

### 4. Wygenerowanie klientĂłw Prisma

Po pierwszym pobraniu repozytorium oraz po zmianach schematów Prisma uruchom:

```powershell
cd C:\ws\krolicza-nora
npm.cmd run db:prepare
```

Komenda generuje osobnego klienta Prisma dla każdego API.
Brak wygenerowanego klienta powoduje serię pozornie niezwiązanych błędów TypeScript,
na przykład brak właściwości `cmsPage`, `product` albo `user` w `PrismaService`.

### 5. Inicjalizacja całkiem pustych baz

Dla nowych, pustych baz uruchom migracje:

```powershell
npm.cmd run db:setup
```

Jeżeli lokalna baza ma już tabele, ale nie ma kompletnej historii migracji, Prisma
może zwrócić `P3005`. Nie uruchamiaj wtedy `db:setup` ani `db:migrate` podczas
codziennego startu. Do uruchomienia API wystarczy `db:prepare`.

Dane treści, ogłoszeń, organizacji i kont są zarządzane przez bazy oraz CMS. Pustą
lokalną bazę deweloperską można uzupełnić powtarzalnym seedem:

```powershell
npm.cmd run db:seed
```

Seed nie czyści tabel. Dodaje lub aktualizuje przykładowe strony, menu, artykuły,
regiony, organizacje i ogłoszenia adopcyjne oraz lokalne konto administratora
`admin` / `admin`. Ze względów bezpieczeństwa skrypty odmawiają działania, jeśli
adres bazy nie wskazuje na `localhost`, `127.0.0.1` albo `::1`.

## Codzienna praca

Uruchom bazy:

```powershell
npm.cmd run local:prepare
```

`local:prepare` uruchamia trzy bazy, czeka na ich healthcheck, generuje klientów
Prisma i wykonuje oczekujące migracje. Nie usuwa danych.

Następnie uruchom usługi w osobnych terminalach z katalogu głównego:

```powershell
npm.cmd run start:content
npm.cmd run start:commerce
npm.cmd run start:identity
npm.cmd run start:kn
npm.cmd run start:wkn
```

Adresy lokalne:

- KrĂłlicza Nora: `http://localhost:4300`
- Sklep W KrĂłliczej Norze: `http://localhost:4400`
- content-api: `http://localhost:3000`
- commerce-api: `http://localhost:3001`
- identity-api: `http://localhost:3002`

Frontendy używają względnych ścieżek `/api/...`. Lokalnie ruch przekazują pliki
proxy Angulara, a na produkcji Caddy kieruje go do właściwego API.

## Build i testy

```powershell
cd C:\ws\krolicza-nora
npm.cmd run build
npm.cmd run test
docker compose -f infra/docker-compose.yml config --quiet
```

## Produkcja

Skopiuj `infra/.env.prod.example` do `infra/.env.prod`, ustaw bezpieczne hasła,
a następnie:

```powershell
docker compose -f infra/docker-compose.prod.yml --env-file infra/.env.prod up -d --build
```

Caddy publikuje osobne buildy frontendów i kieruje:

- `/api/cms` do content-api,
- `/api/commerce` do commerce-api,
- `/api/auth` do wspĂłlnego identity-api.

## Uwagi

Seed może nadpisywać dane startowe. Nie uruchamiaj go automatycznie na bazie,
na której administrator wprowadził już właściwą treść.
