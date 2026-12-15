# Учебник по математике

Интерактивный веб-учебник по математике: теория, интуиция, графики и AI-задания. Разделы добавляются постепенно.

## Быстрый старт

```bash
pnpm install
pnpm dev        # http://localhost:5173
```

## Структура проекта

```
docs/
  chapters/       # уроки в Markdown
    linear-algebra/
    calculus/
    probability/
    statistics/
  .vitepress/
    theme/
      components/ # Vue-компоненты (Insight, FunctionPlot, Quiz, QuizAI)
api/              # Hono-сервер для AI-помощника (в разработке)
dev/              # планы и спецификации
```

## Добавить урок

1. Создать файл `docs/chapters/<раздел>/<NN>-<slug>.md`
2. Заполнить фронтмэттер:
   ```yaml
   ---
   title: "Название урока"
   section: linear-algebra
   lesson: 2
   difficulty: beginner
   estimated_time: 25
   tags: [тег1, тег2]
   ---
   ```
3. Добавить урок в сайдбар `docs/.vitepress/config.ts`

## Компоненты

| Компонент | Использование |
|-----------|---------------|
| `<Insight>` | Блок с интуицией / неформальным объяснением |
| `<FunctionPlot fn="sin(x)" xRange="[-5,5]" />` | Интерактивный график функции |
| `<Quiz lessonId="linear-algebra/vectors" />` | Статический квиз из JSON |
| `<QuizAI lessonId="..." title="..." :tags="[...]" />` | AI-генерируемый квиз (требует API-сервера) |
| `<Lab>`, `<LabStep>`, `<LabCode>` | Лаборатория: исследовательский вопрос, шаги со сверкой ответа, ячейки Python с рисунками, вывод. Пример и правила — [dev/features/labs.md](dev/features/labs.md) |
| `<PythonExercisePage exercise-id="normalize-array" />` | Практика Python/NumPy в браузере через Pyodide |

## Проверки проекта

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Первая загрузка практического задания скачивает Pyodide и NumPy с jsDelivr. Подробности архитектуры и границ изоляции: [dev/features/python-exercises.md](dev/features/python-exercises.md).

## Dev-документация

- [Roadmap и архитектура](dev/roadmap.md)
- [Фича: AI Quiz](dev/features/quiz-ai.md)
- [Промпт для генерации урока](dev/prompts/new-lesson.md)
