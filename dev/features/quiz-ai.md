# Фича: AI-генерируемый квиз

## Что строим

Компонент `<QuizAI>` в конце урока: пользователь нажимает кнопку → агент генерирует вопросы по материалу урока → пользователь отвечает → получает результат с объяснениями.

Статические квизы `<Quiz>` из JSON остаются — для фиксированных вопросов. `<QuizAI>` — динамический слой поверх.

---

## Архитектура

```
[ QuizAI.vue ]
     │
     │  POST /api/quiz
     ▼
[ Hono server :3001 ]
     │  читает .md → structured summary
     │  POST /chat/completions
     ▼
[ cloud.ru Foundation Models API ]
     │  JSON { questions: [...] }
     ▼
[ валидация + retry ]
     │
     ▼
[ QuizAI.vue ] → рендер вопросов
```

VitePress проксирует `/api/*` → `localhost:3001` через `vite.server.proxy` в `config.ts`.

**Почему отдельный сервер:** API-ключ нельзя выносить в браузер. Hono переедет в Cloudflare Workers / Edge без изменений кода.

---

## Структура файлов

```
api/
├── server.ts          # точка входа Hono
├── quiz.ts            # POST /api/quiz — вызов модели
└── prompt.ts          # buildPrompt() + extractLessonContext()

docs/.vitepress/theme/components/
├── QuizAI.vue         # оркестратор, машина состояний
├── QuizAIQuestion.vue # один вопрос с вариантами
└── QuizAIResult.vue   # итоговый экран
```

---

## Cloud.ru API

**Подтверждено:** OpenAI-compatible API.

| Параметр | Значение |
|----------|----------|
| Base URL | `https://foundation-models.api.cloud.ru/v1` |
| Эндпоинт | `POST /chat/completions` |
| Авторизация | `Authorization: Bearer <API_KEY>` |
| Рекомендуемая модель | `GigaChat-2-Max` (131K ctx, русскоязычная) |

`.env`:
```
CLOUD_API_KEY=...
CLOUD_API_BASE_URL=https://foundation-models.api.cloud.ru/v1
CLOUD_MODEL=GigaChat-2-Max
```

Пример вызова (`quiz.ts`):
```ts
await fetch(`${process.env.CLOUD_API_BASE_URL}/chat/completions`, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${process.env.CLOUD_API_KEY}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: process.env.CLOUD_MODEL,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user',   content: userPrompt },
    ],
    temperature: 0.7,
    max_tokens: 1500,
  }),
})
```

---

## Контекст урока для модели

**Подход: structured summary** (~200–400 токенов, в 5–10x дешевле полного текста).

Функция `extractLessonContext(mdPath)` извлекает из `.md`:
1. Заголовки `##`
2. Формулы между `$$`
3. Первый абзац после каждого заголовка

Полный текст доступен через `?fullContext=true` для отладки.

---

## Форматы данных

### API Request `POST /api/quiz`
```ts
interface QuizRequest {
  lessonId:   string    // "linear-algebra/vectors"
  title:      string
  tags:       string[]
  difficulty: 'beginner' | 'intermediate' | 'advanced'
}
```

### API Response
```ts
interface QuizResponse {
  questions: Question[]
}

interface Question {
  question:    string    // текст вопроса
  options:     string[]  // ровно 4 варианта
  correct:     number    // индекс (0–3)
  explanation: string    // 1–3 предложения почему ответ верный
}
```

Ошибка: `{ error: string }` со статусом 500.

---

## Промпт агента

**System:**
```
Ты — преподаватель математики для специалистов по data science.
Сгенерируй 4 вопроса с множественным выбором по теме урока.

Правила:
- Вопросы проверяют понимание, а не запоминание формул
- Дистракторы должны быть правдоподобными
- Уровень сложности: {difficulty}
- Объяснение показывает, где это применяется в ML/DS

Верни ТОЛЬКО валидный JSON без markdown-обёртки:
{"questions":[{"question":"...","options":["...","...","...","..."],"correct":0,"explanation":"..."}]}
```

**User:**
```
Тема: {title}
Уровень: {difficulty}
Теги: {tags}

Содержание урока:
{structuredContext}
```

---

## Машина состояний

```
idle
  → [кнопка "Сгенерировать"] → loading
      → [успех]  → answering
          → [ответил на всё] → results
          → [кнопка "Заново"] → idle
      → [ошибка] → error
          → [retry] → loading
```

```ts
type QuizState = 'idle' | 'loading' | 'answering' | 'results' | 'error'
```

---

## Интерфейс компонентов

### `<QuizAI>`
```ts
// props
lessonId:   string
title:      string
tags:       string[]
difficulty?: 'beginner' | 'intermediate' | 'advanced'  // default: 'beginner'
```

Использование в уроке:
```md
<QuizAI
  lessonId="linear-algebra/vectors"
  title="Векторы"
  :tags="['vector', 'dot-product', 'norm']"
/>
```

### `<QuizAIQuestion>`
```ts
props:  { question: Question, index: number }
emits:  { answered: [index: number, correct: boolean] }
```

### `<QuizAIResult>`
```ts
props:  { score: number, total: number, questions: Question[], answers: number[] }
emits:  { retry: [] }
```

---

## Шаги реализации

### Шаг 1 — API сервер (~2 ч)
1. `pnpm add -D hono tsx @types/node`
2. `api/server.ts` — Hono app, CORS, `/api/quiz` route
3. `api/prompt.ts` — `extractLessonContext()` + `buildPrompt()`
4. `api/quiz.ts` — вызов cloud.ru API, retry при JSON-ошибке (до 2 раз)
5. `package.json`: добавить `"api": "tsx watch api/server.ts"`
6. `config.ts`: добавить `vite.server.proxy`
7. Проверить через `curl`

### Шаг 2 — Компоненты (~3 ч)
1. `QuizAIQuestion.vue` — вопрос + варианты + подсветка после ответа
2. `QuizAIResult.vue` — счёт + все вопросы с объяснениями
3. `QuizAI.vue` — машина состояний + fetch + скелетон-лоадер

### Шаг 3 — Интеграция (~1 ч)
1. Зарегистрировать в `theme/index.ts`
2. Добавить `<QuizAI>` в `01-vectors.md`
3. Проверить полный флоу

### Шаг 4 — Защита (~1 ч)
1. Rate limit: 5 req/мин на IP (Hono middleware)
2. `.env.example` с нужными переменными
3. Добавить `.env` в `.gitignore`

---

## Не входит в эту итерацию

- Сохранение результатов (нет аккаунтов)
- LaTeX в вариантах ответа
- Стриминг от модели
- История попыток
