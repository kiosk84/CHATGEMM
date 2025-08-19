# Telegram Bot Server + Frontend

## 1) Быстрый старт (Server, Python 3.13)

```bash
# В корне проекта
py -3.13 -m venv venv
venv\Scripts\activate
pip install -U pip
pip install -r requirements.server.txt

# Настрой .env (уже есть пример):
# SECRET_KEY=...
# DEBUG=True
# DATABASE_URI=sqlite:///bot.db
# HOST=0.0.0.0
# PORT=5000
# API_USERNAME=admin
# API_PASSWORD=change-this-password

# Запуск сервера
py server.py
```

Проверка: http://localhost:5000/health

## 2) Frontend

Открой файл `frontend/index.html` в браузере (двойной клик). 

- В `frontend/script.js` указаны:
  - `API_BASE_URL` (по умолчанию http://localhost:5000)
  - `API_USERNAME`/`API_PASSWORD` — должны совпадать с `.env`
- `userId` сохраняется в `localStorage` (ключ `tg_user_id`).

## 3) Telegram Bot (Python 3.11)

Из-за несовместимости `aiogram/pydantic-core` с Python 3.13, бот запускается в отдельном окружении Python 3.11.

```bash
# Установка Python 3.11 (Windows):
winget install -e --id Python.Python.3.11

# Создание окружения бота (в корне проекта):
py -3.11 -m venv venv-bot
venv-bot\Scripts\activate
pip install -U pip
pip install -r requirements.txt  # тут aiogram и пр.

# Запуск бота (пример):
# py bot.py
```

Добавь переменные окружения для бота (в `.env` или отдельном файле по желанию):
- TELEGRAM_BOT_TOKEN=...
- WEBHOOK_URL=... (если используешь webhook)

## 4) Полезные команды

```bash
# Обновление зависимостей сервера
pip install -r requirements.server.txt --upgrade

# Инициализация БД (создаётся автоматически при первом старте)
# файл: instance/bot.db
```

## 5) Prod чек-лист

- DEBUG=False в `.env`
- Сгенерируй новый сильный SECRET_KEY
- Сменить `API_USERNAME`/`API_PASSWORD` и хранить секреты безопасно
- Ограничить CORS (домен фронтенда)
- Ротация токенов/секретов
- Бэкапы БД
- Логи с ротацией

## Быстрый запуск после перезагрузки

### 1) Поднять сервер (Python 3.13)

```bat
cd c:\Users\USER\Desktop\ARTIRBIT\tgser
py -3.13 -m venv venv
venv\Scripts\activate
pip install -U pip
pip install -r requirements.server.txt

# Проверь .env:
# API_USERNAME, API_PASSWORD должны совпадать с frontend/script.js
# DATABASE_URI=sqlite:///bot.db

py server.py
```
Проверка: http://localhost:5000/health

### 2) Запустить фронтенд
- Открой `frontend/index.html` двойным кликом в браузере
- Введи сообщение и нажми «Отправить»
- `userId` сохраняется в localStorage и не меняется между перезагрузками

### 3) (Опционально) Бот в отдельном окружении (Python 3.11)
```bat
winget install -e --id Python.Python.3.11
py -3.11 -m venv venv-bot
venv-bot\Scripts\activate
pip install -U pip
pip install -r requirements.txt

# Далее настроим TELEGRAM_BOT_TOKEN и запуск bot.py
```

### Частые проблемы
- 401 из фронта: проверь, что `API_USERNAME`/`API_PASSWORD` совпадают между `.env` и `frontend/script.js`
- Порт занят: измени `PORT` в `.env`, перезапусти сервер и обнови `API_BASE_URL` во фронте
- CORS в проде: ограничь домен (см. `server.py` — `CORS(app)`)

## Структура

- `server.py` — Flask API (`/api/messages`, `/api/messages/<user_id>`, `/health`)
- `models.py` — SQLAlchemy модели (`Message`), `init_db()`
- `frontend/` — статика: `index.html`, `script.js`, `style.css`
- `requirements.server.txt` — зависимости только для сервера (Py 3.13)
- `requirements.txt` — общие зависимости (в т.ч. aiogram для бота, Py 3.11)
- `.env` — настройки сервера, Basic Auth для API

## 6) Интеграция с Ollama (локально и через ngrok)

- __[Локальная сеть (рекомендуется для стабильности)]__
  1) На хосте с Ollama: запусти `ollama serve` и убедись, что отвечает `http://<IP>:11434/api/tags`.
  2) В `.env`:
     ```env
     # Прямое подключение по LAN
     OLLAMA_URL=http://192.168.0.105:11434/api/generate
     MODEL_NAME=gemma3n:latest
     OLLAMA_TIMEOUT=30
     # Русский по умолчанию (опционально)
     PROMPT_PREFIX=Отвечай на русском языке. Коротко и по делу.
     ```
  3) Перезапусти сервер: `py server.py`.

- __[Через ngrok и постоянный домен]__
  1) Проверь, что твой ПК видит Ollama-хост по LAN: `http://192.168.0.105:11434/api/tags`.
  2) На твоём ПК запусти туннель на удалённый хост:
     ```powershell
     ngrok http --domain=adapting-buck-naturally.ngrok-free.app http://192.168.0.105:11434
     ```
  3) Тест без curl (PowerShell):
     ```powershell
     $body = @{ model = "gemma3n:latest"; prompt = "Привет"; stream = $false } | ConvertTo-Json
     Invoke-RestMethod -Uri "https://adapting-buck-naturally.ngrok-free.app/api/generate" -Method Post -ContentType "application/json" -Body $body
     ```
  4) Переключи `.env` на домен ngrok и перезапусти сервер:
     ```env
     OLLAMA_URL=https://adapting-buck-naturally.ngrok-free.app/api/generate
     MODEL_NAME=gemma3n:latest
     OLLAMA_TIMEOUT=30
     PROMPT_PREFIX=Отвечай на русском языке. Коротко и по делу.
     ```
  5) Вернуться обратно на LAN — просто верни старый `OLLAMA_URL` и перезапусти.

## 7) Безопасность (важно)

- __SECRET_KEY__ — используется Flask и как API-ключ для `/api/webhook` (заголовок `X-API-Key`).
- __API_USERNAME/API_PASSWORD__ — Basic Auth для `/api/messages`, `/api/stream`.
- Рекомендации:
  - Сгенерируй сильные значения и положи в `.env`.
  - Не коммить `.env` с секретами в публичный репозиторий.
  - Меняй (ротируй) секреты при подозрении на утечку.

Примеры запросов (PowerShell):
- Basic Auth к `/api/messages`:
  ```powershell
  $cred = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("admin:change-this-password"))
  $headers = @{ Authorization = "Basic $cred" }
  $body = @{ message = "Привет"; user_id = "u1" } | ConvertTo-Json
  Invoke-RestMethod -Uri "http://localhost:5000/api/messages" -Method Post -Headers $headers -ContentType "application/json" -Body $body
  ```
- API Key к `/api/webhook`:
  ```powershell
  Invoke-RestMethod -Uri "http://localhost:5000/api/webhook" -Method Post -Headers @{ "X-API-Key" = "<SECRET_KEY>" } -ContentType "application/json" -Body (@{ event = "test" } | ConvertTo-Json)
  ```

## 8) PROMPT_PREFIX (язык по умолчанию)

- Переменная `PROMPT_PREFIX` из `.env` автоматически добавляется перед каждым промптом.
- Пример:
  ```env
  PROMPT_PREFIX=Отвечай на русском языке. Коротко и по делу.
  ```
- Реализация: см. `config.py` (`PROMPT_PREFIX`) и `server.py` (`call_ollama()`, `stream_message()`).

## 9) Troubleshooting

- __ERR_NGROK_8012 / HTML-страница ngrok вместо JSON__ — ngrok не может достучаться до `localhost:11434` или указан неверный целевой адрес. Проверь, что туннель направлен на реальный IP Ollama-хоста, например `http://192.168.0.105:11434`.
- __Дублируется значение OLLAMA_URL__ — в `.env` не оставляй две активные строки. Комментируй лишнюю `# OLLAMA_URL=...` и оставляй одну.
- __401 из фронта__ — проверь совпадение `API_USERNAME`/`API_PASSWORD` между `.env` и `frontend/script.js`.
- __Модель не найдена / 400 Bad Request__ — на машине с Ollama: `ollama list`, при необходимости `ollama pull <model>` и убедись, что `MODEL_NAME` соответствует установленной модели.

## 10) Deploy через GitHub + Vercel (фронт), сервер локально (ngrok)

Коротко: фронтенд деплоим на Vercel из папки `frontend-react/`, бэкенд остаётся у вас на ПК и публикуется через ngrok. В приложении есть ⚙ Настройки — туда вставляем публичный URL и креды, без редеплоя.

### Шаги

1) Репозиторий GitHub
   - В корне добавьте `.gitignore` (не коммитить `.env`, `venv/`, `instance/`, `node_modules/`, `dist/`).
   - Инициализация и пуш:
     ```bash
     git init
     git add .
     git commit -m "feat: chat UI with streaming, markdown, sidebar, settings"
     git branch -M main
     git remote add origin https://github.com/<you>/<repo>.git
     git push -u origin main
     ```

2) Vercel → Import Project
   - Выберите репозиторий.
   - Root Directory: `frontend-react/`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Env переменные можно не задавать — используем UI Настройки.

3) Запуск сервера локально + ngrok
   - `py server.py`
   - `ngrok http 5000` → скопируйте `https://<random>.ngrok-free.app`

4) Настройки на фронте (после деплоя)
   - Откройте Vercel-URL → нажмите ⚙ (компонент `SettingsModal.jsx`).
   - Введите `API Base URL` = ваш ngrok-URL.
   - Введите `API Username/Password` (из вашего `.env`), нажмите "Проверить соединение" → "Сохранить".
   - Отправьте сообщение — должен пойти потоковый ответ.

5) Прод рекомендации
   - Если нужен постоянный домен — рассмотрите Cloudflare Tunnel (бесплатно) → стабильный `https://api.yourdomain.com`.
   - Ограничьте CORS на стороне сервера до домена Vercel.
   - Храните секреты вне репозитория.

Troubleshooting:
- Белый экран → проверьте DevTools Console. После `npm audit fix --force` Vite мог обновиться — перезапустите dev-сервер, убедитесь что билд на Vercel успешен.
- 401/403 → проверьте креды в Настройках; запросы идут по HTTPS (ngrok).
- Нет стрима → туннель/интернет может обрываться; перезапустите ngrok и обновите URL в Настройках.
