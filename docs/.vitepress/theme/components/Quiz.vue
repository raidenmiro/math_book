<template>
  <div class="quiz" v-if="questions.length">
    <h4 class="quiz-title">Проверь себя</h4>
    <div v-for="(q, qi) in questions" :key="qi" class="quiz-question">
      <p class="quiz-q-text">{{ qi + 1 }}. {{ q.question }}</p>
      <div v-for="(opt, oi) in q.options" :key="oi" class="quiz-option">
        <label :class="optionClass(qi, oi)">
          <input
            type="radio"
            :name="`q-${qi}`"
            :value="oi"
            v-model="answers[qi]"
            :disabled="revealed[qi]"
            @change="reveal(qi, oi, q.correct)"
          />
          {{ opt }}
        </label>
      </div>
      <p v-if="revealed[qi] !== undefined" class="quiz-feedback" :class="revealed[qi] ? 'correct' : 'wrong'">
        {{ revealed[qi] ? '✓ Верно' : `✗ Неверно — правильный ответ: ${q.options[q.correct]}` }}
      </p>
    </div>
  </div>
  <div v-else class="quiz-empty">
    <em>Задания для этого урока ещё не добавлены.</em>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

interface Question {
  question: string
  options: string[]
  correct: number
}

const props = defineProps<{ lessonId: string }>()

const questions = ref<Question[]>([])
const answers = ref<Record<number, number>>({})
const revealed = ref<Record<number, boolean>>({})

const quizModules = import.meta.glob('../../../chapters/**/_data/*-quiz.json', { eager: true })

onMounted(() => {
  const [section, lesson] = props.lessonId.split('/')
  const target = `${section}/_data/${lesson}-quiz.json`
  const key = Object.keys(quizModules).find(k => k.endsWith(target))
  if (key) {
    questions.value = (quizModules[key] as { default: Question[] }).default
  }
})

function reveal(qi: number, chosen: number, correct: number) {
  revealed.value[qi] = chosen === correct
}

function optionClass(qi: number, oi: number) {
  if (revealed.value[qi] === undefined) return ''
  if (questions.value[qi].correct === oi) return 'option-correct'
  if (answers.value[qi] === oi) return 'option-wrong'
  return ''
}
</script>

<style scoped>
.quiz {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  padding: 1.25rem 1.5rem;
  margin: 1.5rem 0;
}
.quiz-title {
  margin: 0 0 1rem;
  font-size: 1rem;
  color: var(--vp-c-text-1);
}
.quiz-question {
  margin-bottom: 1.25rem;
}
.quiz-q-text {
  font-weight: 500;
  margin-bottom: 0.5rem;
}
.quiz-option label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.15s;
}
.quiz-option label:hover {
  background: var(--vp-c-bg-mute);
}
.option-correct { color: var(--vp-c-green-1); font-weight: 500; }
.option-wrong   { color: var(--vp-c-red-1); text-decoration: line-through; }
.quiz-feedback  { font-size: 0.875rem; margin-top: 0.5rem; padding: 0.25rem 0.5rem; border-radius: 4px; }
.quiz-feedback.correct { background: var(--vp-c-green-soft); color: var(--vp-c-green-1); }
.quiz-feedback.wrong   { background: var(--vp-c-red-soft);   color: var(--vp-c-red-1); }
.quiz-empty { color: var(--vp-c-text-3); font-size: 0.9rem; margin: 1rem 0; }
</style>
