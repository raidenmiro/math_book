---
name: write-math-book-lesson
description: Create, extend, or edit Russian-language lessons in this math_book VitePress project. Use for lesson Markdown, mathematical explanations, in-lesson solve-first checkpoints, quizzes, navigation entries, notation, exercises, and reviews of educational content under docs/chapters.
---

# Write Math Book Lesson

Write in Russian, moving from intuition to notation, a worked example, a solve-first checkpoint, a DS interpretation, and a final mixed quiz.

## Workflow

1. Read the section index, adjacent lessons, and one quiz JSON before editing.
2. Preserve the lesson frontmatter and prerequisite chain.
3. Reuse registered Vue components and established Markdown conventions.
4. Place solve-first checkpoints after the concepts they test; do not postpone all practice until the end.
5. Update the section index, `docs/.vitepress/config.ts`, and all `_data/<quiz-id>-quiz.json` files when adding a lesson.
6. Run `pnpm build`, `pnpm typecheck`, `pnpm test`, and `git diff --check`.

## Solve-first checkpoints

Make the reader calculate before seeing the result. Use `SolveTask` for an open-answer checkpoint inside the lesson; reserve `Quiz` for the final multiple-choice assessment:

```md
<SolveTask
  task-id="vector-norms-l2"
  title="Найди длину вектора"
  answer="10"
  mode="number"
  placeholder="Одно число"
  difficulty="1–2 минуты"
>

Вычисли $L_2$-норму вектора $(6,8)$.

<template #hint>
Возведи компоненты в квадрат, сложи и извлеки корень.
</template>

<template #solution>
$\sqrt{6^2+8^2}=\sqrt{100}=10$.
</template>

</SolveTask>
```

Use `mode="number"` for one numeric answer, `mode="sequence"` for an ordered list of numbers, and `mode="text"` for a short exact phrase. Keep the final lesson quiz under the main lesson ID in `_data`.

### Placement and quantity

- Add one checkpoint immediately after each major computational idea, usually 2–4 per 20–40 minute lesson.
- Let the reader see one fully worked example before the first checkpoint of that type.
- Test the exact operation just taught; do not require a later concept.
- Keep the uninterrupted theory stretch before a checkpoint under roughly 5–8 minutes of reading.
- Use a final quiz for cumulative transfer, not as the first chance to calculate.

### Question design

- Start with an explicit action: «Вычисли», «Найди», «Собери», «Определи размерность».
- Give small numbers that can be handled by hand in 30–120 seconds.
- Require calculation or a short chain of reasoning. Do not let definition-recognition dominate; at least half of all lesson questions must require producing an intermediate result.
- Prefer open input through `SolveTask`: producing an answer is stronger practice than recognizing it among choices.
- For the final `Quiz`, provide 3–4 plausible options built from real mistakes: missed square root, wrong sign, componentwise operation, forgotten normalization, confused count of vectors with dimension.
- Do not reveal the formula substitution, intermediate result, or answer in the prose immediately above the input.
- Keep one learning objective per question.

### Feedback design

Use the `solution` slot as a compact worked solution:

1. name the rule;
2. substitute the given values;
3. show the decisive intermediate step;
4. state the result;
5. when useful, diagnose the most likely wrong option.

The `SolveTask` slots support Markdown and MathJax, so show readable formulas there. The final `Quiz` still renders JSON fields as plain text: use Unicode (`√`, `²`, `‖v‖`) and do not put `$...$`, Markdown, or HTML into quiz JSON.

### Required review

Before finishing a lesson, verify:

- a learner must submit an answer before feedback or the solution appears;
- feedback appears immediately after the choice and contains the calculation;
- a wrong answer permits another attempt and does not reveal the solution automatically;
- every `task-id` is unique, stable, and prefixed by the lesson slug;
- the final quiz mixes calculation, interpretation, and one transfer question;
- conceptual recall questions are no more than half of the full lesson question set.

## Mathematical notation and tooltips

Treat `docs/.vitepress/theme/notation.ts` as the single source of truth for mathematical notation.

- Before explaining a symbol in prose, search `notation.ts` for its notation ID.
- Wrap the symbol or term at its first meaningful occurrence with `<MathTip t="id">...</MathTip>`.
- Prefer a tooltip over a sentence that merely decodes a symbol. Keep prose only when it develops the mathematical idea beyond the tooltip.
- If a required symbol is absent, add one concise entry to `notation.ts`, then use that ID in the lesson. Never use a nonexistent ID: `MathTip` silently falls back to plain content.
- Do not duplicate the same tooltip on every occurrence. Introduce it once, then use ordinary notation.
- Check rendered output: LaTeX must remain inside the `MathTip` slot.

Example:

```md
Вектор из $n$ чисел живёт в <MathTip t="Rn">пространстве $\mathbb{R}^n$</MathTip>:

$$
\mathbf{x}=(x_1,\ldots,x_n) <MathTip t="in">\in</MathTip> \mathbb{R}^n.
$$
```

Avoid:

```md
Символ $\mathbb{R}$ означает вещественные числа, а верхний индекс $n$ — количество координат.
```

After editing, search the changed lesson for newly introduced notation and verify each unfamiliar symbol either already appeared in a prerequisite lesson or has a registered `MathTip`.

## Content checks

- Distinguish exact mathematical statements from intuition and approximation.
- Define edge cases such as zero vectors, division by zero, and numerical tolerance.
- Use examples that can be recomputed by hand or NumPy.
- Do not promise unwritten lessons as existing content.
- Make quiz IDs exactly match the JSON filename and keep `correct` zero-based.
