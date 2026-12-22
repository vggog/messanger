# Мессенджер

Мессенджер с личными чатами, группами, каналами и голосовыми сообщениями.

| Папка      | Что это                                   | Стек                                   | Порт по умолчанию |
|------------|-------------------------------------------|----------------------------------------|-------------------|
| `auth/`    | Сервис авторизации (регистрация, JWT)     | Java 21, Spring Boot 4, PostgreSQL     | `8081`            |
| `api/`     | Чаты, сообщения, голосовые, WebSocket     | Java 21, Spring Boot 4, PostgreSQL     | `8080`            |
| `web/`     | Веб-клиент (nginx проксирует API)         | React 19, Vite 6                       | `3000` (dev)      |
| `desktop/` | Десктоп-клиент                            | Electron 35, React 19, Vite 6          | `5173` (dev)      |
| `mobile/`  | Мобильный клиент (Android / iOS)          | Expo SDK 53, React Native 0.79         | Metro `8081`*     |

\* Metro (Expo) тоже по умолчанию хочет порт `8081`, который занят сервисом `auth`. Expo сам предложит другой порт — соглашайтесь (см. шаг 6).

---

## Этап 0. Что нужно установить

| Инструмент | Версия | Зачем |
|---|---|---|
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | 24+ | Поднимает базы и бэкенд одной командой |
| [Node.js](https://nodejs.org/) | **20 или 22 LTS** | Web, desktop, mobile. Node 16 **не подойдёт** — Vite 6 и Expo 53 на нём не запускаются |
| JDK + Maven | JDK 21, Maven 3.9+ | Только если запускаете бэкенд без Docker (этап 3Б) |
| Приложение **Expo Go** на телефоне | под SDK 53 | Только для мобильного клиента |

Проверить версии:

```bash
docker --version
node -v      # должно быть v20.x или v22.x
npm -v
```

> Если стоит несколько версий Node через `nvm-windows`: `nvm use 22.12.0` (или любая 20+/22+).

---

## Этап 1. Клонировать проект и создать `.env`

```bash
git clone <url-репозитория> messenger
cd messenger
cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
```

Откройте `.env` и поменяйте минимум:

- `JWT_SECRET` — длинная случайная строка (**не меньше 32 символов**), общая для `auth` и `api`;
- `AUTH_DB_PASSWORD`, `API_DB_PASSWORD` — любые пароли для локальных баз.

SMTP-настройки для локального запуска трогать не нужно: регистрация сейчас выдаёт токены сразу, без кода из письма, а dev-конфиг всё равно направляет почту в Mailhog.

---

## Этап 2. Запустить Docker Desktop

Запустите Docker Desktop и дождитесь статуса **Engine running**. Проверка:

```bash
docker ps
```

Если команда ругается на `dockerDesktopLinuxEngine` — Docker Desktop ещё не запущен.

---

## Этап 3А. Бэкенд целиком в Docker (рекомендуется)

Из корня проекта:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

Первая сборка Java-образов займёт несколько минут. Поднимутся:

| Сервис      | Адрес на вашей машине                    |
|-------------|------------------------------------------|
| `web`       | http://localhost:3000 — готовый веб-клиент |
| `api`       | http://localhost:8080                    |
| `auth`      | http://localhost:8081                    |
| `mailhog`   | http://localhost:8025 — просмотр писем   |
| `api-db`    | `localhost:5432` (PostgreSQL)            |
| `auth-db`   | `localhost:5433` (PostgreSQL)            |

Проверить, что всё живо:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml ps
docker compose -f docker-compose.yml -f docker-compose.dev.yml logs -f auth api   # Ctrl+C — выйти
```

Быстрая проверка: откройте http://localhost:8081/api/auth/users — должен прийти JSON-массив пользователей (сразу после запуска `[]`), а не «connection refused».

Таблицы в базах создаются автоматически при старте (`ddl-auto: update`).

---

## Этап 3Б. Бэкенд без Docker (для разработки Java-кода)

1. Поднимите в Docker только базы (и Mailhog):

   ```bash
   docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d auth-db api-db mailhog
   ```

2. Запустите `auth` (нужен установленный Maven). Пароль базы — тот, что в `.env` (`AUTH_DB_PASSWORD`):

   ```bash
   cd auth
   # bash
   SPRING_DATASOURCE_PASSWORD=<AUTH_DB_PASSWORD> JWT_SECRET=<JWT_SECRET> \
   SPRING_MAIL_HOST=localhost SPRING_MAIL_PORT=1025 SPRING_MAIL_SMTP_AUTH=false SPRING_MAIL_SMTP_STARTTLS=false \
   mvn spring-boot:run
   ```

   ```powershell
   # PowerShell
   $env:SPRING_DATASOURCE_PASSWORD="<AUTH_DB_PASSWORD>"; $env:JWT_SECRET="<JWT_SECRET>"
   $env:SPRING_MAIL_HOST="localhost"; $env:SPRING_MAIL_PORT="1025"
   $env:SPRING_MAIL_SMTP_AUTH="false"; $env:SPRING_MAIL_SMTP_STARTTLS="false"
   mvn spring-boot:run
   ```

3. В новом терминале запустите `api` (у него есть Maven Wrapper):

   ```bash
   cd api
   SPRING_DATASOURCE_PASSWORD=<API_DB_PASSWORD> JWT_SECRET=<JWT_SECRET> ./mvnw spring-boot:run
   # Windows: mvnw.cmd spring-boot:run (переменные задайте как выше через $env:)
   ```

`JWT_SECRET` в обоих сервисах должен совпадать, иначе `api` не примет токены от `auth`.

---

## Этап 4. Веб-клиент

**Вариант 1 — уже работает.** После этапа 3А откройте http://localhost:3000.

**Вариант 2 — dev-режим с hot reload:**

```bash
cd web
npm install
npm run dev
```

Vite проксирует `/api/auth` → `:8081`, `/api` и `/ws` → `:8080`. Если порт 3000 занят контейнером `web`, Vite возьмёт следующий свободный (смотрите адрес в консоли) — или остановите контейнер: `docker compose stop web`.

---

## Этап 5. Десктоп-клиент (Electron)

```bash
cd desktop
cp .env.example .env     # необязательно: значения по умолчанию уже смотрят на localhost
npm install
npm run dev
```

`npm run dev` запускает Vite на `http://127.0.0.1:5173` и, как только он готов, открывает окно Electron. В `.env` можно поменять адреса бэкенда:

```env
VITE_AUTH_BASE_URL=http://localhost:8081
VITE_API_BASE_URL=http://localhost:8080
VITE_WS_BASE_URL=ws://localhost:8080
```

Другие команды:

| Команда         | Что делает |
|-----------------|------------|
| `npm run build` | Проверка типов + сборка фронтенда в `desktop/dist` |
| `npm start`     | Только окно Electron. В текущей конфигурации непакованный Electron грузит dev-сервер `127.0.0.1:5173`, поэтому `npm run dev` (или запущенный отдельно `npx vite`) должен работать параллельно |

Первый запуск: нажмите «Зарегистрироваться», создайте аккаунт — вход произойдёт сразу. Чтобы было с кем переписываться, зарегистрируйте второго пользователя (например, через веб-клиент в соседнем окне).

---

## Этап 6. Мобильный клиент (Expo)

1. Узнайте IP компьютера в локальной сети:
   - Windows: `ipconfig` → «IPv4-адрес» активного адаптера (например, `192.168.1.42`);
   - macOS / Linux: `ipconfig getifaddr en0` или `ip addr`.

2. Пропишите его в `mobile/app.json` → `expo.extra`:

   ```json
   "extra": {
     "authBaseUrl": "http://192.168.1.42:8081",
     "apiBaseUrl":  "http://192.168.1.42:8080",
     "wsBaseUrl":   "ws://192.168.1.42:8080"
   }
   ```

   | Где запускаете           | Какой адрес указать           |
   |--------------------------|-------------------------------|
   | Телефон с Expo Go (Wi-Fi) | IP компьютера (`192.168.x.x`) |
   | Android-эмулятор          | `10.0.2.2`                    |
   | iOS-симулятор             | `localhost`                   |

3. Установите зависимости и запустите Metro:

   ```bash
   cd mobile
   npm ci          # или npm install
   npx expo start
   ```

   Если Expo спросит «Port 8081 is being used… Use port 8082 instead?» — ответьте **Y** (порт 8081 занят сервисом `auth`). Или сразу: `npx expo start --port 8082`.

4. Откройте приложение:
   - телефон: отсканируйте QR-код из терминала камерой (iOS) или из Expo Go (Android). Телефон и компьютер должны быть в **одной Wi-Fi сети**;
   - Android-эмулятор: нажмите `a` в терминале Metro;
   - iOS-симулятор (только macOS): нажмите `i`.

5. Если телефон не достучался до бэкенда:
   - откройте в браузере телефона `http://<IP-компьютера>:8081/api/auth/users` — должен прийти JSON (например, `[]`), а не таймаут;
   - разрешите входящие подключения на порты `8080` и `8081` в брандмауэре Windows (или временно выберите для сети профиль «Частная»).

---

## Этап 6.1. Собрать APK и установить на телефон (Android)

APK — это готовое приложение, Expo Go для него не нужен. Адрес бэкенда **вшивается при сборке**, поэтому сначала пропишите правильный IP в `mobile/app.json` (см. этап 6, шаг 2). Если IP компьютера поменяется, APK придётся пересобрать.

### Вариант А — локально (нужен Android SDK)

Что должно быть установлено:
- Android Studio или command-line tools с SDK (переменная `ANDROID_HOME`, обычно `%LOCALAPPDATA%\Android\Sdk`);
- JDK 17 или 21 (`java -version`);
- Node 20+.

```bash
cd mobile
npm ci
npx expo prebuild -p android --clean     # создаст папку mobile/android (она в .gitignore)
cd android
./gradlew assembleRelease                # Windows PowerShell: .\gradlew assembleRelease
```

Первая сборка идёт 10–20 минут: Gradle скачивает зависимости. Готовый файл:

```
mobile/android/app/build/outputs/apk/release/app-release.apk
```

> **Windows и длинные пути.** Если сборка падает с `Filename longer than 260 characters` (ninja / CMake), проект лежит слишком глубоко. Соберите через короткий путь — временный диск:
>
> ```powershell
> subst X: "<полный путь>\mobile"
> cd X:\android
> Remove-Item -Recurse -Force app\.cxx, app\build -ErrorAction SilentlyContinue
> .\gradlew.bat assembleRelease "-PreactNativeArchitectures=arm64-v8a"
> subst X: /D        # отключить диск после сборки
> ```
>
> `-PreactNativeArchitectures=arm64-v8a` собирает только под 64-битный ARM (все современные телефоны) — примерно вчетверо быстрее. Без флага APK соберётся под все 4 архитектуры.

APK подписан отладочным ключом. Для установки «себе» этого достаточно, для Google Play нужен свой ключ.

### Вариант Б — в облаке Expo (EAS), без Android SDK

```bash
npm install -g eas-cli
eas login                      # нужен бесплатный аккаунт expo.dev
cd mobile
eas build:configure            # создаст eas.json
```

В `eas.json` добавьте профиль, который собирает именно APK (по умолчанию собирается AAB для Google Play):

```json
{
  "build": {
    "preview": { "android": { "buildType": "apk" } }
  }
}
```

```bash
eas build -p android --profile preview
```

Когда сборка закончится, в терминале и на expo.dev появится ссылка на APK.

### Установка на телефон

1. Скопируйте `app-release.apk` на телефон любым способом: USB-кабель, Telegram «Избранное», Google Drive. Или по кабелю с включённой отладкой по USB: `adb install -r app-release.apk`.
2. Откройте файл на телефоне. Android попросит разрешить установку из этого источника: разрешите.
3. Телефон должен быть в **той же Wi-Fi сети**, что и компьютер с бэкендом. На компьютере должны работать контейнеры (этап 3А), а брандмауэр Windows — пропускать порты `8080` и `8081`.

> HTTP без TLS в APK разрешён настройкой `expo-build-properties` → `usesCleartextTraffic` в `app.json`. Без неё Android 9+ молча блокирует запросы к `http://192.168.x.x`.

---

## Этап 7. Остановка

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml down        # остановить, данные сохранятся
docker compose -f docker-compose.yml -f docker-compose.dev.yml down -v     # остановить и удалить базы и голосовые
```

Dev-серверы (`npm run dev`, `npx expo start`) останавливаются `Ctrl+C`.

---

## Продакшен (кратко)

`docker-compose.yml` без dev-файла — это продакшен-раскладка (например, для Coolify): наружу публикуется только `web` на `WEB_PORT` (по умолчанию 80), а nginx внутри проксирует `/api/auth`, `/api` и `/ws` на сервисы. Переменные — из `.env.production.example`, SMTP нужен настоящий.

```bash
docker compose up -d --build
```

---

## Дизайн клиентов (web, desktop, mobile)

Все три клиента оформлены в одной системе — **«Ember»**: тёплый оранжево-коралловый акцент на графитовом (тёмная тема) или «бумажном» (светлая тема) фоне. Совпадают цвета, логотип, аватары, пузыри сообщений, поля ввода, кнопки и тексты.

**Общее для всех клиентов**
- **Светлая и тёмная темы.** По умолчанию берётся системная, переключатель — солнце/луна, выбор запоминается.
- Логотип — градиентная плитка с «пузырём»; аватары — градиент, цвет зависит от имени.
- Сообщения группируются по автору, есть разделители «Сегодня / Вчера / дата», время внутри пузыря, цветные имена авторов в группах, исходящие — с градиентом.
- Голосовые — плеер с «волной» прямо в пузыре.
- Одна круглая кнопка «микрофон ↔ отправить»: пока текста нет, записывает голосовое, когда текст есть — отправляет.
- В каналах, где пользователь не админ, вместо поля ввода — плашка «Только админы канала могут писать».

**Web и desktop** — один и тот же код интерфейса.
- Широкий экран: навигационная «рейка» (чаты, люди, новый чат, тема, выход, аватар) → список с поиском → чат.
- Узкий экран (web в браузере телефона, до 860 px) выглядит как мобильное приложение: приветствие, крупный заголовок, поиск, вкладки «Чаты / Люди», чат открывается на весь экран с кнопкой «назад».

**Mobile** — те же экраны на React Native: цвета в `mobile/src/theme.ts`, градиенты через `expo-linear-gradient`, иконки — Ionicons.

### Как держать клиенты одинаковыми

| Что | Где |
|---|---|
| Цвета, отступы, компоненты web/desktop | `desktop/src/index.css` и `web/src/index.css` |
| Палитра mobile (те же значения) | `mobile/src/theme.ts` |
| Код интерфейса web/desktop | `src/components`, `src/pages`, `src/lib`, `src/hooks/useTheme.ts` — файлы в `desktop/` и `web/` одинаковые |

Отличаются только слой API (`src/api`, `useChatSocket`: web ходит через прокси nginx, desktop — по адресам из `.env`) и путь к словарю (`desktop/src/i18n-ru.ts` ↔ `web/src/i18n/ru.ts`). Меняя интерфейс в одном клиенте, перенесите изменение в другой.

---

## Частые проблемы

| Симптом | Причина и решение |
|---|---|
| `npm install` / `npm run dev` падает с непонятными ошибками | Старая Node. Нужна 20+ (`node -v`) |
| Desktop: `Electron failed to install correctly` | Бинарник Electron не скачался (прервалась загрузка или стоял `ELECTRON_SKIP_BINARY_DOWNLOAD`). В папке `desktop`: `node node_modules/electron/install.js` (или удалите `node_modules/electron` и снова `npm install`) |
| Desktop: `ExperimentalWarning: CommonJS module ... vite.config.ts` | Безвредное предупреждение Node 22, на работу не влияет |
| `docker compose` не может подключиться к движку | Не запущен Docker Desktop |
| `Bind for 0.0.0.0:5432 failed: port is already allocated` | На машине уже работает PostgreSQL. Поменяйте `API_DB_PORT` / `AUTH_DB_PORT` в `.env` |
| Вход проходит, но чаты не грузятся (401 от `api`) | Разный `JWT_SECRET` у `auth` и `api` |
| APK устанавливается, но «Ошибка сети» / ничего не грузится | В APK вшит старый IP (пересоберите после правки `app.json`), телефон в другой сети или брандмауэр закрыл 8080/8081 |
| Мобилка: `Network request failed` | Неверный IP в `app.json`, телефон в другой сети или брандмауэр режет порты 8080/8081 |
| Голосовое не записывается на desktop | Разрешите доступ к микрофону для приложения в настройках Windows/macOS |
