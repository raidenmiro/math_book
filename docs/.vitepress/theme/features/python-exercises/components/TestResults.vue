<template>
  <section v-if="result" class="test-results" aria-label="Результаты тестов">
    <div class="summary-row" role="status" aria-live="polite">
      <span class="summary-pill" :class="result.passed ? 'is-passed' : 'is-failed'">
        Пройдено {{ passedCount }} из {{ result.tests.length }}<template v-if="result.passed"> · все тесты ✓</template>
      </span>
    </div>

    <ul class="test-list">
      <li v-for="test in publicTests" :key="test.id" class="test-card">
        <div class="test-card-header">
          <span class="test-mark" :class="test.passed ? 'mark-passed' : 'mark-failed'" aria-hidden="true">
            {{ test.passed ? '✓' : '✕' }}
          </span>
          <strong>{{ test.title }}</strong>
          <span class="test-status">{{ test.passed ? 'Пройден' : 'Не пройден' }}</span>
        </div>
        <div v-if="test.message || test.expected || test.actual || test.traceback" class="test-card-body">
          <p v-if="test.message" class="test-message">{{ test.message }}</p>
          <div v-if="test.expected" class="diag-row">
            <span class="diag-label">ожидается</span>
            <span class="diag-value">{{ test.expected }}</span>
          </div>
          <div v-if="test.actual" class="diag-row">
            <span class="diag-label">получено</span>
            <span class="diag-value" :class="test.passed ? 'value-passed' : 'value-failed'">{{ test.actual }}</span>
          </div>
          <pre v-if="test.traceback" class="test-traceback">{{ test.traceback }}</pre>
        </div>
      </li>
    </ul>

    <p v-if="hiddenTests.length" class="hidden-note">
      Дополнительные проверки: {{ hiddenPassed ? 'пройдены' : 'есть ошибки' }}. Их содержимое скрыто
      в интерфейсе, но, поскольку проверка клиентская, результат не подходит для экзаменов или
      сертификации.
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ExerciseCheckResult } from '../types'

const props = defineProps<{ result?: ExerciseCheckResult }>()

const publicTests = computed(() => props.result?.tests.filter((test) => test.visible) ?? [])
const hiddenTests = computed(() => props.result?.tests.filter((test) => !test.visible) ?? [])
const passedCount = computed(() => props.result?.tests.filter((test) => test.passed).length ?? 0)
const hiddenPassed = computed(() => hiddenTests.value.every((test) => test.passed))
</script>

<style scoped>
.summary-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 13px;
}

.summary-pill {
  border-radius: 20px;
  padding: 5px 12px;
  font-size: 13px;
  font-weight: 600;
}

.summary-pill.is-passed {
  background: var(--vp-c-green-soft);
  color: var(--vp-c-green-1);
}

.summary-pill.is-failed {
  background: var(--vp-c-danger-soft);
  color: var(--vp-c-danger-1);
}

.test-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.test-card {
  margin: 0;
  overflow: hidden;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  background: var(--vp-c-bg);
}

.test-card-header {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 12px;
  background: var(--vp-c-bg-soft);
  font-size: 13px;
}

.test-mark {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 17px;
  height: 17px;
  border-radius: 50%;
  color: #fff;
  font-size: 11px;
}

.mark-passed { background: var(--vp-c-green-1); }
.mark-failed { background: var(--vp-c-danger-1); }

.test-status {
  margin-left: auto;
  color: var(--vp-c-text-3);
  font-size: 11.5px;
}

.test-card-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  font-family: var(--vp-font-family-mono);
  font-size: 12.5px;
}

.test-message {
  margin: 0;
  color: var(--vp-c-text-2);
  font-family: var(--vp-font-family-base);
  font-size: 13px;
}

.diag-row {
  display: flex;
  gap: 12px;
}

.diag-label {
  flex: none;
  width: 78px;
  color: var(--vp-c-text-3);
}

.diag-value {
  min-width: 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.value-passed { color: var(--vp-c-green-1); }
.value-failed { color: var(--vp-c-danger-1); }

.test-traceback {
  max-height: 14rem;
  margin: 4px 0 0;
  padding: 0.65rem;
  overflow: auto;
  border-radius: 7px;
  background: var(--vp-code-block-bg);
  color: var(--vp-code-block-color);
  font-size: 0.76rem;
  line-height: 1.5;
  white-space: pre-wrap;
}

.hidden-note {
  margin: 12px 0 0;
  color: var(--vp-c-text-3);
  font-size: 0.76rem;
  line-height: 1.5;
}
</style>
