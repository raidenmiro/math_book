<template>
  <div class="practice-catalog">
    <div class="catalog-inner">
      <div class="catalog-eyebrow">Практика · Python + NumPy</div>
      <h1>Практика Python и NumPy</h1>
      <p class="catalog-intro">
        Небольшие задачи по датасайнс: реализуйте функцию, запустите свой код и прогоните тесты
        прямо в браузере. Python и NumPy исполняются локально через Pyodide.
      </p>

      <section class="progress-card" aria-label="Ваш прогресс">
        <div class="progress-ring">
          <svg width="88" height="88" viewBox="0 0 88 88" aria-hidden="true">
            <circle cx="44" cy="44" r="34" fill="none" class="ring-track" stroke-width="9" />
            <circle
              cx="44"
              cy="44"
              r="34"
              fill="none"
              class="ring-value"
              stroke-width="9"
              stroke-linecap="round"
              :stroke-dasharray="ringCircumference"
              :stroke-dashoffset="ringOffset"
              transform="rotate(-90 44 44)"
            />
          </svg>
          <div class="ring-label">
            <span class="ring-count">{{ solvedCount }} / {{ exerciseList.length }}</span>
            <span class="ring-caption">решено</span>
          </div>
        </div>
        <div class="progress-text">
          <div class="progress-title">Ваш прогресс</div>
          <div class="progress-note">
            Задача засчитывается, когда пройдены все её тесты. Прогресс и черновики кода
            сохраняются в этом браузере.
          </div>
          <div class="difficulty-chips">
            <span class="chip chip-easy">Легко · {{ stats.easy.done }}/{{ stats.easy.total }}</span>
            <span class="chip chip-medium">Средне · {{ stats.medium.done }}/{{ stats.medium.total }}</span>
            <span class="chip chip-hard">Сложно · {{ stats.hard.done }}/{{ stats.hard.total }}</span>
          </div>
        </div>
      </section>

      <div class="list-header">
        <span class="list-title">Задачи</span>
        <span class="list-count">{{ exerciseList.length }} задач</span>
      </div>

      <nav class="task-list" aria-label="Список задач">
        <a
          v-for="(exercise, index) in exerciseList"
          :key="exercise.id"
          class="task-row"
          :href="withBase(exercisePath(exercise.id))"
        >
          <span class="task-num">{{ String(index + 1).padStart(2, '0') }}</span>
          <span class="task-main">
            <span class="task-title-row">
              <span class="task-title">{{ exercise.title }}</span>
              <span v-if="solvedIds.has(exercise.id)" class="solved-badge">✓ решено</span>
            </span>
            <span class="task-blurb">{{ exercise.blurb }}</span>
          </span>
          <span class="task-tags">
            <span v-for="tag in exercise.tags" :key="tag" class="task-tag">{{ tag }}</span>
          </span>
          <span class="task-difficulty">
            <span class="pill" :class="`pill-${exercise.difficulty}`">
              {{ DIFFICULTY_LABEL[exercise.difficulty] }}
            </span>
          </span>
          <span class="task-chevron" aria-hidden="true">›</span>
        </a>
      </nav>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { exerciseList, exercisePath } from '../exercises'
import { DIFFICULTY_LABEL } from '../constants'
import { loadExerciseCompletion } from '../storage'
import type { ExerciseDifficulty } from '../types'

const solvedIds = ref(new Set<string>())

onMounted(() => {
  const storage = window.localStorage
  const solved = new Set<string>()
  for (const exercise of exerciseList) {
    if (loadExerciseCompletion(storage, exercise.id)?.passed) solved.add(exercise.id)
  }
  solvedIds.value = solved
})

const solvedCount = computed(() => solvedIds.value.size)
const ringCircumference = 2 * Math.PI * 34
const ringOffset = computed(() => {
  const share = exerciseList.length ? solvedCount.value / exerciseList.length : 0
  return ringCircumference * (1 - share)
})

const stats = computed(() => {
  const byDifficulty = (difficulty: ExerciseDifficulty) => {
    const group = exerciseList.filter((exercise) => exercise.difficulty === difficulty)
    return {
      total: group.length,
      done: group.filter((exercise) => solvedIds.value.has(exercise.id)).length,
    }
  }
  return { easy: byDifficulty('easy'), medium: byDifficulty('medium'), hard: byDifficulty('hard') }
})
</script>

<style scoped>
.practice-catalog {
  min-height: calc(100dvh - var(--vp-nav-height, 64px));
  background: var(--vp-c-bg);
}

.catalog-inner {
  max-width: 1000px;
  margin: 0 auto;
  padding: 38px 30px 60px;
}

.catalog-eyebrow {
  color: var(--vp-c-brand-1);
  font-family: var(--vp-font-family-mono);
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.09em;
  text-transform: uppercase;
}

h1 {
  margin: 12px 0 8px;
  font-size: 32px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.25;
}

.catalog-intro {
  max-width: 640px;
  margin: 0;
  color: var(--vp-c-text-2);
  font-size: 15.5px;
  line-height: 1.55;
}

.progress-card {
  display: flex;
  align-items: center;
  gap: 26px;
  margin: 26px 0 28px;
  padding: 22px 24px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  background: var(--vp-c-bg-soft);
  box-shadow: var(--vp-shadow-1);
}

.progress-ring {
  position: relative;
  flex: none;
  width: 88px;
  height: 88px;
}

.ring-track {
  stroke: var(--vp-c-default-soft);
}

.ring-value {
  stroke: var(--vp-c-brand-1);
  transition: stroke-dashoffset 0.5s ease;
}

.ring-label {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.ring-count {
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.ring-caption {
  color: var(--vp-c-text-3);
  font-size: 9.5px;
  letter-spacing: 0.07em;
  text-transform: uppercase;
}

.progress-title {
  margin-bottom: 3px;
  font-size: 15.5px;
  font-weight: 600;
}

.progress-note {
  max-width: 520px;
  color: var(--vp-c-text-2);
  font-size: 13.5px;
  line-height: 1.5;
}

.difficulty-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 14px;
}

.chip {
  border-radius: 8px;
  padding: 5px 11px;
  font-size: 12.5px;
  font-weight: 600;
}

.chip-easy { background: var(--vp-c-green-soft); color: var(--vp-c-green-1); }
.chip-medium { background: var(--vp-c-warning-soft); color: var(--vp-c-warning-1); }
.chip-hard { background: var(--vp-c-danger-soft); color: var(--vp-c-danger-1); }

.list-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 12px;
}

.list-title {
  color: var(--vp-c-text-3);
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.list-count {
  color: var(--vp-c-text-3);
  font-size: 12.5px;
}

.task-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.task-row {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 15px 18px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  color: inherit;
  text-decoration: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.task-row:hover {
  border-color: var(--vp-c-brand-1);
  box-shadow: var(--vp-shadow-1);
}

.task-num {
  flex: none;
  width: 24px;
  color: var(--vp-c-text-3);
  font-family: var(--vp-font-family-mono);
  font-size: 13px;
}

.task-main {
  flex: 1;
  min-width: 0;
}

.task-title-row {
  display: flex;
  align-items: center;
  gap: 9px;
}

.task-title {
  font-size: 15.5px;
  font-weight: 600;
}

.solved-badge {
  border-radius: 6px;
  padding: 2px 7px;
  background: var(--vp-c-green-soft);
  color: var(--vp-c-green-1);
  font-size: 11.5px;
  font-weight: 600;
}

.task-blurb {
  display: block;
  margin-top: 3px;
  color: var(--vp-c-text-2);
  font-size: 13px;
}

.task-tags {
  display: flex;
  flex: none;
  gap: 6px;
}

.task-tag {
  border-radius: 6px;
  padding: 3px 8px;
  background: var(--vp-c-default-soft);
  color: var(--vp-c-text-2);
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
}

.task-difficulty {
  display: flex;
  flex: none;
  justify-content: flex-end;
  width: 72px;
}

.pill {
  border-radius: 20px;
  padding: 4px 11px;
  font-size: 12px;
  font-weight: 600;
}

.pill-easy { background: var(--vp-c-green-soft); color: var(--vp-c-green-1); }
.pill-medium { background: var(--vp-c-warning-soft); color: var(--vp-c-warning-1); }
.pill-hard { background: var(--vp-c-danger-soft); color: var(--vp-c-danger-1); }

.task-chevron {
  flex: none;
  color: var(--vp-c-text-3);
  font-size: 19px;
}

@media (max-width: 720px) {
  .catalog-inner {
    padding: 28px 20px 48px;
  }

  .progress-card {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }

  .task-tags {
    display: none;
  }
}
</style>
