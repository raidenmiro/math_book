<template>
  <section class="lab" :aria-labelledby="titleId">
    <header class="lab-head">
      <span class="lab-kicker">Лаборатория</span>
      <span v-if="time" class="lab-time">{{ time }}</span>
    </header>
    <h3 :id="titleId" class="lab-title">
      {{ title }}
    </h3>

    <div v-if="$slots.question" class="lab-question">
      <slot name="question" />
    </div>

    <ol class="lab-steps">
      <slot />
    </ol>

    <div v-if="$slots.finding" class="lab-finding">
      <button class="lab-finding-toggle" type="button" :aria-expanded="findingOpen" @click="findingOpen = !findingOpen">
        {{ findingOpen ? 'Скрыть вывод' : 'Показать вывод' }}
      </button>
      <span v-if="mounted && checkable > 0 && !findingOpen" class="lab-progress">
        Сверено шагов: {{ solvedCount }} из {{ checkable }}
      </span>
      <div v-if="findingOpen" class="lab-finding-body">
        <slot name="finding" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, provide, ref } from 'vue'
import { LAB_KEY } from './labContext'

const props = defineProps<{
  id: string
  title: string
  /** Например «около 20 минут». */
  time?: string
}>()

const titleId = computed(() => `lab-${props.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`)
const findingOpen = ref(false)
// Шаги регистрируются в setup детей: при SSR к моменту строки прогресса они уже
// посчитаны, а при гидратации ещё нет. Показываем прогресс только после монтирования,
// иначе Vue видит расхождение разметки.
const mounted = ref(false)
onMounted(() => { mounted.value = true })
const solved = ref<Record<number, boolean>>({})
let counter = 0

provide(LAB_KEY, {
  nextStep: () => ++counter,
  report(step, ok) {
    solved.value = { ...solved.value, [step]: ok }
  },
  solved,
})

const checkable = computed(() => Object.keys(solved.value).length)
const solvedCount = computed(() => Object.values(solved.value).filter(Boolean).length)
</script>

<style scoped>
.lab {
  margin: 2.2rem 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  padding: 1.4rem 1.4rem 1.2rem;
  background: var(--vp-c-bg-soft);
}
.lab-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.lab-kicker {
  color: var(--vp-c-indigo-1);
  font-size: 0.78rem;
  font-weight: 750;
  letter-spacing: 0.09em;
  text-transform: uppercase;
}
.lab-time { color: var(--vp-c-text-3); font-size: 0.8rem; }
.lab-title {
  margin: 0.4rem 0 0.8rem;
  border: 0;
  font-size: 1.3rem;
  line-height: 1.35;
}
.lab-question {
  border-left: 3px solid var(--vp-c-indigo-1);
  padding: 0.1rem 0 0.1rem 0.9rem;
}
.lab-question :deep(p) { margin: 0.4rem 0; }
.lab-steps {
  margin: 1.2rem 0 0;
  padding: 0;
  list-style: none;
}
.lab-finding {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
  margin-top: 1.2rem;
  border-top: 1px solid var(--vp-c-divider);
  padding-top: 1rem;
}
.lab-finding-toggle {
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  padding: 0.45rem 0.9rem;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 650;
  cursor: pointer;
}
.lab-finding-toggle:hover { border-color: var(--vp-c-indigo-1); }
.lab-progress { color: var(--vp-c-text-3); font-size: 0.8rem; }
.lab-finding-body {
  flex-basis: 100%;
  border-radius: 12px;
  padding: 0.2rem 1rem;
  background: var(--vp-c-bg);
}

@media (max-width: 540px) {
  .lab { padding: 1.1rem 0.95rem 1rem; border-radius: 14px; }
}
</style>
