# Krolicza Nora

Monorepo dla sklepu internetowego Krolicza Nora.

## Struktura

- `frontend` - aplikacja Angular z globalnymi tokenami kolorow, motywami i strona startowa.
- `backend` - API NestJS z Prisma.
- `infra` - lokalna infrastruktura Docker Compose.
- `sources` - notatki i materialy zrodlowe.

## Domeny

- `kroliczanora.shop`
- `wkroliczejnorze.com`
- `wkroliczejnorze.com.pl`
- `wkroliczejnorze.pl`

## Brand assets

Logotypy sa w `frontend/public/assets/brand`:

- `krolicza-nora-white.svg`
- `w-kroliczej-norze-white.svg`

Pierwszy ekran uzywa na razie wariantu `krolicza-nora-white.svg`. Drugi zostaje w assets pod przyszly wybor po domenie.

## Start lokalny

### Wymagania

Przed uruchomieniem aplikacji zainstaluj:

- Docker Desktop
- Node.js oraz npm
- Git

Poniższe polecenia zakładają, że repozytorium znajduje się w `C:\ws\krolicza-nora`.

> [!IMPORTANT]
> W PowerShell używamy poleceń `npm.cmd` oraz `npx.cmd`. Pozwala to uniknąć błędu `PSSecurityException`, gdy system blokuje uruchamianie skryptu `npm.ps1`.

### 1. Pobranie zmian

```powershell
cd C:\ws\krolicza-nora
git checkout main
git pull origin main
```

### 2. Uruchomienie Dockera i MySQL

Uruchom Docker Desktop, a następnie:

```powershell
cd C:\ws\krolicza-nora
docker compose -f infra/docker-compose.yml up -d
```

Sprawdź stan kontenerów:

```powershell
docker compose -f infra/docker-compose.yml ps
```

Lokalne usługi:

- MySQL: `localhost:3306`
- Adminer: `http://localhost:8080`

Dane logowania do Adminera:

- System: `MySQL`
- Serwer: `mysql`
- Użytkownik: `appuser`
- Hasło: `apppassword`
- Baza: `krolicza_nora`

### 3. Konfiguracja backendu

```powershell
cd C:\ws\krolicza-nora\backend
npm.cmd ci
```

Utwórz plik `backend\.env` z zawartością:

```env
DATABASE_URL="mysql://appuser:apppassword@localhost:3306/krolicza_nora"
```

Wygeneruj klienta Prisma i uruchom migracje:

```powershell
npx.cmd prisma generate
npx.cmd prisma migrate deploy
```

### 4. Pierwsze uzupełnienie bazy

Przy pierwszym uruchomieniu uzupełnij bazę danymi startowymi:

```powershell
npm.cmd run db:seed
```

> [!WARNING]
> Seed usuwa i ponownie tworzy część danych CMS, produktów oraz menu. Nie uruchamiaj go po każdej zmianie treści w CMS.

Seed tworzy konta testowe:

- administrator: `admin` / `admin`
- użytkownik: `user` / `user`

### 5. Uruchomienie backendu

W osobnym terminalu:

```powershell
cd C:\ws\krolicza-nora\backend
npm.cmd run start:dev
```

Backend będzie dostępny pod adresem `http://localhost:3000`.

### 6. Uruchomienie frontendu

W kolejnym terminalu:

```powershell
cd C:\ws\krolicza-nora\frontend
npm.cmd ci
npm.cmd start -- --port 4300
```

Frontend będzie dostępny pod adresami:

- aplikacja: `http://localhost:4300`
- panel CMS: `http://localhost:4300/admin`

Frontend używa względnych adresów API, np. `/api/cms` oraz `/api/auth/login`.
Lokalnie `npm.cmd start` uruchamia Angular proxy z pliku `frontend\proxy.conf.json`, które przekazuje `/api` do backendu `http://localhost:3000`.
Na VPS tę samą rolę musi pełnić Caddy/Nginx, przekazując `/api/...` do kontenera backendu.

### Kolejne uruchomienia

Po wykonaniu pierwszej konfiguracji zwykle wystarczą trzy terminale.

Docker i baza:

```powershell
docker compose -f C:\ws\krolicza-nora\infra\docker-compose.yml up -d
```

Backend:

```powershell
cd C:\ws\krolicza-nora\backend
npm.cmd run start:dev
```

Frontend:

```powershell
cd C:\ws\krolicza-nora\frontend
npm.cmd start -- --port 4300
```

Zatrzymanie lokalnej infrastruktury:

```powershell
docker compose -f C:\ws\krolicza-nora\infra\docker-compose.yml down
```

### Rozwiązywanie problemów

Jeśli PowerShell wyświetla błąd podobny do:

```text
npm.ps1 cannot be loaded because running scripts is disabled on this system
```

użyj `npm.cmd` zamiast `npm`:

```powershell
npm.cmd run start:dev
```

Pamiętaj również o uruchamianiu poleceń w odpowiednich katalogach:

- backend: `C:\ws\krolicza-nora\backend`
- frontend: `C:\ws\krolicza-nora\frontend`

Backend uruchamiamy poleceniem:

```powershell
npm.cmd run start:dev
```

Frontend uruchamiamy poleceniem:

```powershell
npm.cmd start -- --port 4300
```
