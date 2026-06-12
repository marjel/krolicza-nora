# Królicza Nora

Monorepo dwóch niezależnych serwisów internetowych korzystających ze wspólnego
systemu wizualnego i jednej bazy użytkowników.

## Aplikacje i domeny

- `apps/kn-frontend` - serwis Królicza Nora, docelowo `krolicza-nora.com.pl`.
- `apps/wkn-frontend` - sklep W Króliczej Norze, docelowo `wkroliczejnorze.pl`.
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

## Pierwsze uruchomienie lokalne

### 1. Instalacja zależności

```powershell
cd C:\ws\krolicza-nora
npm.cmd ci
```

### 2. Uruchomienie trzech baz

```powershell
docker compose -f infra/docker-compose.yml up -d
docker compose -f infra/docker-compose.yml ps
```

Lokalne bazy i Adminery:

| Domena | MySQL | Adminer | Użytkownik | Hasło |
|---|---:|---:|---|---|
| content | `3306` | `http://localhost:8080` | `appuser` | `apppassword` |
| commerce | `3307` | `http://localhost:8081` | `commerce` | `commerce_dev` |
| identity | `3308` | `http://localhost:8082` | `identity` | `identity_dev` |

W Adminerze jako serwer podaj odpowiednio `content-db`, `commerce-db` albo
`identity-db`.

### 3. Przygotowanie content-api

```powershell
cd C:\ws\krolicza-nora\apps\content-api
$env:DATABASE_URL="mysql://appuser:apppassword@localhost:3306/krolicza_nora"
npx.cmd prisma generate
npx.cmd prisma migrate deploy
npm.cmd run db:seed
```

### 4. Przygotowanie commerce-api

```powershell
cd C:\ws\krolicza-nora\apps\commerce-api
$env:COMMERCE_DATABASE_URL="mysql://commerce:commerce_dev@localhost:3307/krolicza_nora_commerce"
npx.cmd prisma generate
npx.cmd prisma migrate deploy
npm.cmd run db:seed
```

### 5. Przygotowanie identity-api

```powershell
cd C:\ws\krolicza-nora\apps\identity-api
$env:IDENTITY_DATABASE_URL="mysql://identity:identity_dev@localhost:3308/krolicza_nora_identity"
npx.cmd prisma generate
npx.cmd prisma migrate deploy
npm.cmd run db:seed
```

Seed identity tworzy konta testowe:

- administrator: `admin` / `admin`
- użytkownik: `user` / `user`

## Codzienna praca

Uruchom bazy:

```powershell
docker compose -f C:\ws\krolicza-nora\infra\docker-compose.yml up -d
```

Następnie uruchom usługi w osobnych terminalach z katalogu głównego:

```powershell
npm.cmd run start:content
npm.cmd run start:commerce
npm.cmd run start:identity
npm.cmd run start:kn
npm.cmd run start:wkn
```

Adresy lokalne:

- Królicza Nora: `http://localhost:4300`
- Sklep W Króliczej Norze: `http://localhost:4400`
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
- `/api/auth` do wspólnego identity-api.

## Uwagi

Seed może nadpisywać dane startowe. Nie uruchamiaj go automatycznie na bazie,
na której administrator wprowadził już właściwą treść.
