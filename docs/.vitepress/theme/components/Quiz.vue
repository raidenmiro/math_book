<template>
  <div v-if="questions.length" class="quiz">
    <div class="quiz-header">
      <h4 class="quiz-title">
        Проверь себя
      </h4>
      <span class="quiz-progress-label">{{ answeredCount }} / {{ questions.length }}</span>
    </div>
    <div class="quiz-progress-track" role="progressbar" :aria-valuenow="answeredCount" :aria-valuemin="0" :aria-valuemax="questions.length">
      <div class="quiz-progress-fill" :style="{ width: progressPercent + '%' }"></div>
    </div>

    <div v-for="(q, qi) in questions" :key="qi" class="quiz-question">
      <p class="quiz-q-text">
        <span class="quiz-q-number">{{ qi + 1 }}</span>
        {{ q.question }}
      </p>

      <div class="quiz-options">
        <button
          v-for="(opt, oi) in q.options"
          :key="oi"
          type="button"
          class="quiz-option"
          :class="optionClass(qi, oi)"
          :disabled="isAnswered(qi)"
          @click="choose(qi, oi)"
        >
          <span class="option-badge" aria-hidden="true">{{ letters[oi] }}</span>
          <span class="option-text">{{ opt }}</span>
          <span class="option-mark" aria-hidden="true">
            <svg v-if="markFor(qi, oi) === 'correct'" viewBox="0 0 16 16" width="16" height="16"><path fill="currentColor" d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.75.75 0 0 1 1.06-1.06L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z" /></svg>
            <svg v-else-if="markFor(qi, oi) === 'wrong'" viewBox="0 0 16 16" width="16" height="16"><path fill="currentColor" d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.75.75 0 1 1 1.06 1.06L9.06 8l3.22 3.22a.75.75 0 1 1-1.06 1.06L8 9.06l-3.22 3.22a.75.75 0 0 1-1.06-1.06L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z" /></svg>
          </span>
        </button>
      </div>

      <Transition name="feedback">
        <div
          v-if="isAnswered(qi)"
          class="quiz-feedback"
          :class="isCorrect(qi) ? 'is-correct' : 'is-wrong'"
          role="status"
        >
          <p class="feedback-title">
            {{ isCorrect(qi) ? 'Верно!' : `Не совсем — правильный ответ: ${letters[q.correct]}` }}
          </p>
          <p v-if="q.explanation" class="feedback-text">
            {{ q.explanation }}
          </p>
        </div>
      </Transition>
    </div>

    <Transition name="feedback">
      <div v-if="allAnswered" class="quiz-result">
        <p class="result-score">
          {{ score }} из {{ questions.length }}
          <span class="result-message">{{ resultMessage }}</span>
        </p>
        <button type="button" class="quiz-retry" @click="reset">
          Пройти ещё раз
        </button>
      </div>
    </Transition>
  </div>
  <div v-else class="quiz-empty">
    <em>Задания для этого урока ещё не добавлены.</em>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

interface Question {
  question: string
  options: string[]
  correct: number
  explanation?: string
}

interface StoredQuizResult {
  lessonId: string
  score: number
  total: number
  answers: Record<number, number>
  completedAt: string
}

const props = defineProps<{ lessonId: string }>()

const letters = ['А', 'Б', 'В', 'Г', 'Д', 'Е']
const storageKey = 'math-book:quiz-results'

const questions = ref<Question[]>([])
const chosen = ref<Record<number, number>>({})

const quizModules = import.meta.glob('../../../chapters/**/_data/*-quiz.json', { eager: true })

onMounted(() => {
  const [section, lesson] = props.lessonId.split('/')
  const target = `${section}/_data/${lesson}-quiz.json`
  const key = Object.keys(quizModules).find(k => k.endsWith(target))
  if (key) {
    questions.value = (quizModules[key] as { default: Question[] }).default
  }
})

const answeredCount = computed(() => Object.keys(chosen.value).length)
const allAnswered = computed(() => questions.value.length > 0 && answeredCount.value === questions.value.length)
const progressPercent = computed(() => (answeredCount.value / questions.value.length) * 100)
const score = computed(() =>
  questions.value.reduce((n, q, qi) => n + (chosen.value[qi] === q.correct ? 1 : 0), 0)
)
const resultMessage = computed(() => {
  const ratio = score.value / questions.value.length
  if (ratio === 1) return 'Отлично, все ответы верные!'
  if (ratio >= 0.5) return 'Хорошо! Загляни в объяснения к ошибкам.'
  return 'Стоит перечитать урок — объяснения выше помогут.'
})

function isAnswered(qi: number) {
  return chosen.value[qi] !== undefined
}

function isCorrect(qi: number) {
  return chosen.value[qi] === questions.value[qi].correct
}

function choose(qi: number, oi: number) {
  if (isAnswered(qi)) return
  chosen.value[qi] = oi
  if (answeredCount.value === questions.value.length) {
    saveResult()
  }
}

function markFor(qi: number, oi: number): 'correct' | 'wrong' | null {
  if (!isAnswered(qi)) return null
  if (questions.value[qi].correct === oi) return 'correct'
  if (chosen.value[qi] === oi) return 'wrong'
  return null
}

function optionClass(qi: number, oi: number) {
  if (!isAnswered(qi)) return ''
  const mark = markFor(qi, oi)
  if (mark === 'correct') return 'option-correct'
  if (mark === 'wrong') return 'option-wrong'
  return 'option-muted'
}

function reset() {
  chosen.value = {}
}

function saveResult() {
  if (typeof window === 'undefined') return

  const result: StoredQuizResult = {
    lessonId: props.lessonId,
    score: score.value,
    total: questions.value.length,
    answers: { ...chosen.value },
    completedAt: new Date().toISOString()
  }

  try {
    const parsedResults = JSON.parse(window.localStorage.getItem(storageKey) || '{}')
    const storedResults = isStoredResults(parsedResults) ? parsedResults : {}
    storedResults[props.lessonId] = result
    window.localStorage.setItem(storageKey, JSON.stringify(storedResults))
  } catch {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ [props.lessonId]: result }))
    } catch {
      // localStorage can be unavailable or full; the quiz itself should keep working.
    }
  }
}

function isStoredResults(value: unknown): value is Record<string, StoredQuizResult> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
</script>

<style scoped>
.quiz {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  padding: 1.5rem;
  margin: 1.5rem 0;
}

.quiz-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
}
.quiz-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
}
.quiz-progress-label {
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
  color: var(--vp-c-text-2);
}

.quiz-progress-track {
  height: 4px;
  margin: 0.6rem 0 1.5rem;
  border-radius: 2px;
  background: var(--vp-c-default-soft);
  overflow: hidden;
}
.quiz-progress-fill {
  height: 100%;
  border-radius: 2px;
  background: var(--vp-c-brand-1);
  transition: width 0.3s ease;
}

.quiz-question {
  margin-bottom: 1.75rem;
}
.quiz-question:last-of-type {
  margin-bottom: 0;
}
.quiz-q-text {
  display: flex;
  gap: 0.6rem;
  align-items: baseline;
  font-weight: 500;
  line-height: 1.5;
  margin: 0 0 0.75rem;
  color: var(--vp-c-text-1);
}
.quiz-q-number {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.5rem;
  height: 1.5rem;
  padding: 0 0.3rem;
  border-radius: 6px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-size: 0.8rem;
  font-weight: 600;
  transform: translateY(-0.05em);
}

.quiz-options {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.quiz-option {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  padding: 0.6rem 0.75rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 0.9rem;
  line-height: 1.45;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s, opacity 0.2s;
}
.quiz-option:not(:disabled):hover {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-bg-elv);
}
.quiz-option:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}
.quiz-option:disabled {
  cursor: default;
}

.option-badge {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.6rem;
  height: 1.6rem;
  border-radius: 50%;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 0.75rem;
  font-weight: 600;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.quiz-option:not(:disabled):hover .option-badge {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.option-text {
  flex: 1;
}
.option-mark {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
}

.option-correct {
  border-color: var(--vp-c-green-1);
  background: var(--vp-c-green-soft);
}
.option-correct .option-badge {
  border-color: transparent;
  background: var(--vp-c-green-1);
  color: var(--vp-c-white, #fff);
}
.option-correct .option-mark {
  color: var(--vp-c-green-1);
}

.option-wrong {
  border-color: var(--vp-c-red-1);
  background: var(--vp-c-red-soft);
}
.option-wrong .option-badge {
  border-color: transparent;
  background: var(--vp-c-red-1);
  color: var(--vp-c-white, #fff);
}
.option-wrong .option-mark {
  color: var(--vp-c-red-1);
}

.option-muted {
  opacity: 0.55;
}

.quiz-feedback {
  margin-top: 0.75rem;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  border-left: 3px solid;
  font-size: 0.875rem;
  line-height: 1.55;
}
.quiz-feedback.is-correct {
  background: var(--vp-c-green-soft);
  border-color: var(--vp-c-green-1);
}
.quiz-feedback.is-wrong {
  background: var(--vp-c-red-soft);
  border-color: var(--vp-c-red-1);
}
.feedback-title {
  margin: 0;
  font-weight: 600;
}
.is-correct .feedback-title { color: var(--vp-c-green-1); }
.is-wrong .feedback-title { color: var(--vp-c-red-1); }
.feedback-text {
  margin: 0.25rem 0 0;
  color: var(--vp-c-text-1);
}

.quiz-result {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 1.5rem;
  padding: 1rem 1.25rem;
  border-radius: 8px;
  background: var(--vp-c-brand-soft);
}
.result-score {
  margin: 0;
  font-weight: 700;
  color: var(--vp-c-brand-1);
}
.result-message {
  margin-left: 0.5rem;
  font-weight: 400;
  color: var(--vp-c-text-1);
}
.quiz-retry {
  padding: 0.45rem 1rem;
  border: 1px solid var(--vp-c-brand-1);
  border-radius: 8px;
  background: transparent;
  color: var(--vp-c-brand-1);
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}
.quiz-retry:hover {
  background: var(--vp-c-brand-1);
  color: var(--vp-c-white, #fff);
}
.quiz-retry:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.feedback-enter-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.feedback-enter-from {
  opacity: 0;
  transform: translateY(-4px);
}

@media (prefers-reduced-motion: reduce) {
  .quiz-progress-fill,
  .quiz-option,
  .option-badge,
  .quiz-retry,
  .feedback-enter-active {
    transition: none;
  }
}

.quiz-empty {
  color: var(--vp-c-text-3);
  font-size: 0.9rem;
  margin: 1rem 0;
}
</style>
