# KrĂłlicza Nora

Monorepo dwĂłch niezaleĹĽnych serwisĂłw internetowych korzystajÄ…cych ze wspĂłlnego
systemu wizualnego i jednej bazy uĹĽytkownikĂłw.

## Aplikacje i domeny

- `apps/kn-frontend` - serwis KrĂłlicza Nora, docelowo `krolicza-nora.com.pl`.
- `apps/wkn-frontend` - sklep W KrĂłliczej Norze, docelowo `wkroliczejnorze.pl`.
- `apps/content-api` - CMS, strony, blog, fundacja, adopcje, menu, tĹ‚umaczenia i media.
- `apps/commerce-api` - produkty, koszyk, zamĂłwienia i pĹ‚atnoĹ›ci.
- `apps/identity-api` - wspĂłlni uĹĽytkownicy, role i uprawnienia.

WspĂłlne elementy znajdujÄ… siÄ™ w `packages`:

- `ui` - komponenty Angular uĹĽywane przez oba frontendy,
- `theme` - kolory, typografia i globalne style,
- `auth` - frontendowa obsĹ‚uga sesji i uprawnieĹ„,
- `contracts` - stabilne kontrakty transportowe.
- `utilities` - bezstanowe funkcje pomocnicze.

WiÄ™cej informacji: [docs/architecture.md](docs/architecture.md).

## Wymagania

- Docker Desktop
- Node.js 22 i npm
- Git

W PowerShell uĹĽywaj `npm.cmd` oraz `npx.cmd`, aby uniknÄ…Ä‡ bĹ‚Ä™dĂłw polityki
uruchamiania skryptĂłw `npm.ps1`.

W VS Code otwieraj katalog gĹ‚Ăłwny `C:\ws\krolicza-nora`. Zadania dostÄ™pne przez
`Terminal > Run Task...` korzystajÄ… bezpoĹ›rednio z `npm.cmd`, wiÄ™c nie wymagajÄ…
zmiany PowerShell Execution Policy.

## Pierwsze uruchomienie lokalne

### 1. Instalacja zaleĹĽnoĹ›ci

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

| Domena | MySQL | Adminer | UĹĽytkownik | HasĹ‚o |
|---|---:|---:|---|---|
| content | `3306` | `http://localhost:8080` | `appuser` | `apppassword` |
| commerce | `3307` | `http://localhost:8081` | `commerce` | `commerce_dev` |
| identity | `3308` | `http://localhost:8082` | `identity` | `identity_dev` |

W Adminerze jako serwer podaj odpowiednio `content-db`, `commerce-db` albo
`identity-db`.

### 3. Utworzenie lokalnych plikĂłw konfiguracyjnych

Pliki `.env` sÄ… lokalne i nie trafiajÄ… do repozytorium. UtwĂłrz je jednorazowo:

```powershell
Copy-Item apps/content-api/.env.example apps/content-api/.env
Copy-Item apps/commerce-api/.env.example apps/commerce-api/.env
Copy-Item apps/identity-api/.env.example apps/identity-api/.env
```

KaĹĽde API podczas uruchamiania automatycznie wczytuje wĹ‚asny plik `.env`.

### 4. Wygenerowanie klientĂłw Prisma

Po pierwszym pobraniu repozytorium oraz po zmianach schematĂłw Prisma uruchom:

```powershell
cd C:\ws\krolicza-nora
npm.cmd run db:prepare
```

Komenda generuje osobnego klienta Prisma dla kaĹĽdego API.
Brak wygenerowanego klienta powoduje seriÄ™ pozornie niezwiÄ…zanych bĹ‚Ä™dĂłw TypeScript,
na przykĹ‚ad brak wĹ‚aĹ›ciwoĹ›ci `cmsPage`, `product` albo `user` w `PrismaService`.

### 5. Inicjalizacja caĹ‚kiem pustych baz

Dla nowych, pustych baz uruchom migracje:

```powershell
npm.cmd run db:setup
```

JeĹĽeli lokalna baza ma juĹĽ tabele, ale nie ma kompletnej historii migracji, Prisma
moĹĽe zwrĂłciÄ‡ `P3005`. Nie uruchamiaj wtedy `db:setup` ani `db:migrate` podczas
codziennego startu. Do uruchomienia API wystarczy `db:prepare`.

Dane treści, ogłoszeń, organizacji, kont i sklepowe są zarządzane przez bazy oraz CMS.
Projekt nie ma już seeda odtwarzającego dane startowe.

## Codzienna praca

Uruchom bazy:

```powershell
npm.cmd run local:prepare
```

`local:prepare` uruchamia trzy bazy, czeka na ich healthcheck, generuje klientĂłw
Prisma i wykonuje oczekujące migracje. Nie usuwa danych.

NastÄ™pnie uruchom usĹ‚ugi w osobnych terminalach z katalogu gĹ‚Ăłwnego:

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

Frontendy uĹĽywajÄ… wzglÄ™dnych Ĺ›cieĹĽek `/api/...`. Lokalnie ruch przekazujÄ… pliki
proxy Angulara, a na produkcji Caddy kieruje go do wĹ‚aĹ›ciwego API.

## Build i testy

```powershell
cd C:\ws\krolicza-nora
npm.cmd run build
npm.cmd run test
docker compose -f infra/docker-compose.yml config --quiet
```

## Produkcja

Skopiuj `infra/.env.prod.example` do `infra/.env.prod`, ustaw bezpieczne hasĹ‚a,
a nastÄ™pnie:

```powershell
docker compose -f infra/docker-compose.prod.yml --env-file infra/.env.prod up -d --build
```

Caddy publikuje osobne buildy frontendĂłw i kieruje:

- `/api/cms` do content-api,
- `/api/commerce` do commerce-api,
- `/api/auth` do wspĂłlnego identity-api.

## Uwagi

Seed moĹĽe nadpisywaÄ‡ dane startowe. Nie uruchamiaj go automatycznie na bazie,
na ktĂłrej administrator wprowadziĹ‚ juĹĽ wĹ‚aĹ›ciwÄ… treĹ›Ä‡.
