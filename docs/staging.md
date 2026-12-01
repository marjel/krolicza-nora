# Staging

Staging to druga, całkowicie osobna kopia całego systemu na tym samym VPS co produkcja.
Służy do sprawdzania zmian z gałęzi `develop`, zanim trafią na produkcję.

| | Produkcja | Staging |
|---|---|---|
| Gałąź | `main` | `develop` |
| Katalog na serwerze | `/opt/krolicza-nora` | `/opt/krolicza-nora-staging` |
| Plik Compose | `infra/docker-compose.prod.yml` | `infra/docker-compose.staging.yml` |
| Sekrety | `infra/.env.prod` | `infra/.env.staging` (własne hasła) |
| Kontenery | `krolicza_nora_*_prod` | `krolicza_nora_*_staging` |
| Bazy | 3 bazy z prawdziwymi danymi | 3 osobne bazy z danymi testowymi |
| Adres | `krolicza-nora.com.pl`, `wkroliczejnorze.pl` | `localhost:8180` (serwis), `localhost:8181` (sklep) przez tunel SSH |
| Deploy | automatycznie po merge do `main` | na razie ręcznie (patrz niżej) |

## Dlaczego staging nie dotyka produkcji

- Plik Compose stagingu ma jawną nazwę projektu `krolicza-nora-staging`. Polecenia na produkcji
  (w tym `down --remove-orphans` w deployu) nie widzą jego kontenerów, i odwrotnie.
- Kontenery, wolumeny i sieć mają własne nazwy.
- Staging nie zajmuje portów 80/443 i nie zmienia Caddy produkcji. Ma własnego, małego Caddy
  na `127.0.0.1:8180` i `127.0.0.1:8181`.
- Bazy stagingu są dostępne tylko na `127.0.0.1:3316–3318` (produkcja: 3306–3308).
- Każdy kontener ma limit pamięci.

**Zasada:** polecenia stagingu uruchamiamy zawsze z `/opt/krolicza-nora-staging` i zawsze
z `-f infra/docker-compose.staging.yml`. Nigdy nie uruchamiamy `docker compose down` bez `-f`.

## Pierwsze uruchomienie (jednorazowo)

Przed startem uzgodnij z adminem, że stawiasz staging. Pierwszy build zrób w spokojnej porze:
budowanie obrazów mocno obciąża procesor serwera.

1. Sprawdź wolną pamięć i dysk:

   ```bash
   free -h
   df -h /
   ```

   Staging potrzebuje ok. 2,5 GB RAM i kilku GB dysku.

2. Utwórz kopię repozytorium na gałęzi `develop`. Repozytorium jest prywatne, a serwer ma już
   dostęp do niego (tak pobiera kod deploy produkcji), więc kopię robimy z lokalnego katalogu
   produkcji i ustawiamy jej ten sam adres zdalny. Dzięki temu nie trzeba żadnego tokenu:

   ```bash
   sudo git clone /opt/krolicza-nora /opt/krolicza-nora-staging
   sudo git -C /opt/krolicza-nora-staging remote set-url origin "$(sudo git -C /opt/krolicza-nora remote get-url origin)"
   sudo git -C /opt/krolicza-nora-staging fetch origin
   sudo git -C /opt/krolicza-nora-staging checkout -B develop origin/develop
   ```

   `git clone` z lokalnego katalogu tylko czyta repozytorium produkcji, niczego w nim nie zmienia.
   Jeśli `fetch` poprosi o login, serwer nie ma zapisanego dostępu do GitHuba. Zatrzymaj się wtedy
   i poproś admina o klucz wdrożeniowy (deploy key) tylko do odczytu.

3. Utwórz plik z sekretami stagingu:

   ```bash
   cd /opt/krolicza-nora-staging
   sudo cp infra/.env.staging.example infra/.env.staging
   sudo chmod 600 infra/.env.staging
   ```

   Wygeneruj osobne hasło dla każdej zmiennej `change-me` poleceniem `openssl rand -hex 24`
   i wpisz je w pliku (`sudo nano infra/.env.staging`). Nie używaj haseł z produkcji.

4. Zbuduj i uruchom:

   ```bash
   cd /opt/krolicza-nora-staging
   sudo docker compose -f infra/docker-compose.staging.yml --env-file infra/.env.staging up -d --build
   ```

5. Sprawdź, czy wszystko działa:

   ```bash
   docker ps --filter name=_staging --format 'table {{.Names}}\t{{.Status}}'
   ```

   Wszystkie kontenery powinny mieć status `Up` (bazy: `healthy`).

## Podgląd stagingu przez tunel SSH

Na swoim komputerze uruchom (z własnym loginem):

```bash
ssh -N -L 8180:127.0.0.1:8180 -L 8181:127.0.0.1:8181 <login>@31.70.94.25
```

Terminal „zawiśnie”: tak ma być. Dopóki jest otwarty, w przeglądarce działają:

- `http://localhost:8180` – Królicza Nora,
- `http://localhost:8181` – sklep.

## Dane testowe (seed)

Bazy stagingu startują puste. Wypełnisz je przykładowymi danymi z własnego komputera, przez tunel
do baz stagingu:

```bash
ssh -N -L 3316:127.0.0.1:3316 -L 3318:127.0.0.1:3318 <login>@31.70.94.25
```

W drugim terminalu, w lokalnym repozytorium (hasła z `infra/.env.staging` na serwerze):

```bash
DATABASE_URL="mysql://appuser:<CONTENT_MYSQL_PASSWORD>@localhost:3316/krolicza_nora" npm run db:seed --workspace @krolicza-nora/content-api
IDENTITY_DATABASE_URL="mysql://identity:<IDENTITY_MYSQL_PASSWORD>@localhost:3318/krolicza_nora_identity" npm run db:seed --workspace @krolicza-nora/identity-api
```

Seed tworzy konto administratora `admin` / `admin`. Zmień jego hasło, zanim staging
dostanie publiczny adres.

Nie kopiujemy na staging danych osobowych z produkcji (użytkownicy, zamówienia, adresy).

## Deploy na staging (po merge do `develop`)

```bash
cd /opt/krolicza-nora-staging
sudo git pull --ff-only
sudo docker compose -f infra/docker-compose.staging.yml --env-file infra/.env.staging up -d --build
```

Docker przebuduje i podmieni tylko te kontenery, których kod się zmienił. Produkcja działa
w tym czasie bez zmian. Migracje baz uruchamiają się same przy starcie kontenerów API.

## Przydatne polecenia

```bash
# logi (np. linki z maili rejestracyjnych – staging nie wysyła maili)
docker logs --tail 50 krolicza_nora_identity_api_staging

# zatrzymanie stagingu (dane w bazach zostają)
cd /opt/krolicza-nora-staging && sudo docker compose -f infra/docker-compose.staging.yml --env-file infra/.env.staging stop

# usunięcie stagingu RAZEM Z DANYMI (tylko świadomie)
cd /opt/krolicza-nora-staging && sudo docker compose -f infra/docker-compose.staging.yml --env-file infra/.env.staging down -v
```

## Co dalej

- Publiczne adresy `test.krolicza-nora.com.pl` i `test.wkroliczejnorze.pl`: wymagają rekordów DNS
  i zmiany w Caddy produkcji (uzgodnionej z adminem).
- Automatyczny deploy po merge do `develop`: workflow GitHub Actions z osobnymi sekretami stagingu.
