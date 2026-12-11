<template>
  <section class="solve-task" :class="stateClass">
    <header class="task-header">
      <span class="task-kicker">Реши сам</span>
      <span v-if="difficulty" class="task-difficulty">{{ difficulty }}</span>
    </header>

    <h3 class="task-title">
      {{ title }}
    </h3>

    <div class="task-problem">
      <slot />
    </div>

    <form class="answer-form" @submit.prevent="checkAnswer">
      <label class="answer-label" :for="inputId">Твой ответ</label>
      <div class="answer-row">
        <input
          :id="inputId"
          v-model="value"
          class="answer-input"
          type="text"
          :placeholder="placeholder"
          :aria-describedby="feedback ? feedbackId : undefined"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
        />
        <button class="check-button" type="submit" :disabled="!value.trim()">
          Проверить
        </button>
      </div>
    </form>

    <div v-if="feedback" :id="feedbackId" class="task-feedback" role="status" aria-live="polite">
      <span class="feedback-icon" aria-hidden="true">{{ isCorrect ? '✓' : '↻' }}</span>
      <span>{{ feedback }}</span>
    </div>

    <div v-if="!isCorrect" class="task-actions">
      <button v-if="$slots.hint" class="text-button" type="button" @click="hintOpen = !hintOpen">
        {{ hintOpen ? 'Скрыть подсказку' : 'Нужна подсказка?' }}
      </button>
      <button v-if="hasAttempt" class="text-button" type="button" @click="solutionOpen = !solutionOpen">
        {{ solutionOpen ? 'Скрыть разбор' : 'Показать разбор' }}
      </button>
    </div>

    <Transition name="reveal">
      <aside v-if="hintOpen && $slots.hint" class="task-hint">
        <strong>Подсказка</strong>
        <slot name="hint" />
      </aside>
    </Transition>

    <Transition name="reveal">
      <div v-if="solutionOpen" class="task-solution">
        <div class="solution-heading">
          <span>Разбор решения</span>
          <button v-if="isCorrect" class="text-button" type="button" @click="reset">
            Решить ещё раз
          </button>
        </div>
        <slot name="solution" />
      </div>
    </Transition>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

type AnswerMode = 'number' | 'sequence' | 'text'

const props = withDefaults(defineProps<{
  taskId: string
  title: string
  answer: string
  mode?: AnswerMode
  placeholder?: string
  difficulty?: string
  tolerance?: number
}>(), {
  mode: 'text',
  placeholder: 'Введи ответ',
  difficulty: '',
  tolerance: 1e-6,
})

const value = ref('')
const hasAttempt = ref(false)
const isCorrect = ref(false)
const hintOpen = ref(false)
const solutionOpen = ref(false)
const attempts = ref(0)

const safeId = computed(() => props.taskId.replace(/[^a-zA-Z0-9_-]/g, '-'))
const inputId = computed(() => `solve-task-${safeId.value}`)
const feedbackId = computed(() => `${inputId.value}-feedback`)
const stateClass = computed(() => ({
  'is-correct': isCorrect.value,
  'is-wrong': hasAttempt.value && !isCorrect.value,
}))
const feedback = computed(() => {
  if (!hasAttempt.value) return ''
  if (isCorrect.value) return attempts.value === 1 ? 'Верно — получилось с первой попытки!' : 'Верно! Теперь всё сошлось.'
  return 'Пока не сходится. Проверь вычисления и попробуй ещё раз.'
})

function checkAnswer() {
  if (!value.value.trim()) return
  attempts.value += 1
  hasAttempt.value = true
  isCorrect.value = matches(value.value, props.answer, props.mode, props.tolerance)
  if (isCorrect.value) {
    hintOpen.value = false
    solutionOpen.value = true
  }
}

function reset() {
  value.value = ''
  hasAttempt.value = false
  isCorrect.value = false
  hintOpen.value = false
  solutionOpen.value = false
  attempts.value = 0
}

function matches(actual: string, expected: string, mode: AnswerMode, tolerance: number) {
  if (mode === 'number') {
    const a = parseNumber(actual)
    const e = parseNumber(expected)
    return Number.isFinite(a) && Number.isFinite(e) && Math.abs(a - e) <= tolerance
  }

  if (mode === 'sequence') {
    const a = parseSequence(actual)
    const e = parseSequence(expected)
    return a.length === e.length && a.every((n, i) => Math.abs(n - e[i]) <= tolerance)
  }

  return normalizeText(actual) === normalizeText(expected)
}

function parseNumber(value: string) {
  return Number(value.trim().replace(',', '.').replace('−', '-'))
}

function parseSequence(value: string) {
  return value
    .replace(/[()[\]{}]/g, ' ')
    .replace(/−/g, '-')
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map(Number)
}

function normalizeText(value: string) {
  return value.trim().toLocaleLowerCase('ru-RU').replace(/\s+/g, ' ')
}
</script>

<style scoped>
.solve-task {
  --task-accent: var(--vp-c-brand-1);
  margin: 2rem 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  padding: 1.4rem;
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--task-accent) 7%, transparent), transparent 42%),
    var(--vp-c-bg-soft);
  box-shadow: 0 10px 30px color-mix(in srgb, var(--vp-c-text-1) 5%, transparent);
  transition: border-color 0.2s ease, background 0.2s ease;
}

.solve-task.is-correct { --task-accent: var(--vp-c-green-1); }
.solve-task.is-wrong { --task-accent: var(--vp-c-warning-1); }

.task-header,
.solution-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.task-kicker {
  color: var(--task-accent);
  font-size: 0.78rem;
  font-weight: 750;
  letter-spacing: 0.09em;
  text-transform: uppercase;
}

.task-difficulty {
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  padding: 0.15rem 0.55rem;
  color: var(--vp-c-text-2);
  font-size: 0.75rem;
}

.task-title {
  margin: 0.45rem 0 0.75rem;
  border: 0;
  font-size: 1.25rem;
  line-height: 1.35;
}

.task-problem :deep(p:first-child),
.task-solution :deep(p:first-child),
.task-hint :deep(p:first-child) { margin-top: 0; }
.task-problem :deep(p:last-child),
.task-solution :deep(p:last-child),
.task-hint :deep(p:last-child) { margin-bottom: 0; }

.answer-form { margin-top: 1.25rem; }
.answer-label {
  display: block;
  margin-bottom: 0.45rem;
  font-size: 0.82rem;
  font-weight: 650;
  color: var(--vp-c-text-2);
}
.answer-row { display: flex; gap: 0.65rem; }
.answer-input {
  min-width: 0;
  flex: 1;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  padding: 0.72rem 0.85rem;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font: inherit;
  font-variant-numeric: tabular-nums;
  outline: none;
}
.answer-input:focus {
  border-color: var(--task-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--task-accent) 15%, transparent);
}
.check-button {
  border: 0;
  border-radius: 10px;
  padding: 0.72rem 1rem;
  background: var(--vp-c-brand-1);
  color: var(--vp-c-white);
  font-weight: 650;
  cursor: pointer;
}
.check-button:hover:not(:disabled) { background: var(--vp-c-brand-2); }
.check-button:disabled { cursor: not-allowed; opacity: 0.45; }

.task-feedback {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  margin-top: 0.8rem;
  color: var(--task-accent);
  font-size: 0.9rem;
  font-weight: 650;
}
.feedback-icon {
  display: inline-grid;
  width: 1.35rem;
  height: 1.35rem;
  place-items: center;
  border-radius: 50%;
  background: color-mix(in srgb, var(--task-accent) 14%, transparent);
}
.task-actions { display: flex; gap: 1rem; margin-top: 0.8rem; }
.text-button {
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--vp-c-brand-1);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 650;
  cursor: pointer;
}
.text-button:hover { text-decoration: underline; }
.task-hint,
.task-solution {
  margin-top: 1rem;
  border-radius: 12px;
  padding: 1rem;
}
.task-hint {
  border-left: 3px solid var(--vp-c-warning-1);
  background: var(--vp-c-warning-soft);
}
.task-hint strong { display: block; margin-bottom: 0.35rem; }
.task-solution {
  border: 1px solid color-mix(in srgb, var(--vp-c-green-1) 35%, var(--vp-c-divider));
  background: color-mix(in srgb, var(--vp-c-green-soft) 55%, var(--vp-c-bg));
}
.solution-heading {
  margin-bottom: 0.7rem;
  color: var(--vp-c-green-1);
  font-weight: 750;
}
.reveal-enter-active, .reveal-leave-active { transition: opacity 0.18s ease, transform 0.18s ease; }
.reveal-enter-from, .reveal-leave-to { opacity: 0; transform: translateY(-4px); }

@media (max-width: 540px) {
  .solve-task { padding: 1.1rem; border-radius: 14px; }
  .answer-row { flex-direction: column; }
  .check-button { width: 100%; }
}

@media (prefers-reduced-motion: reduce) {
  .solve-task, .reveal-enter-active, .reveal-leave-active { transition: none; }
}
</style>
