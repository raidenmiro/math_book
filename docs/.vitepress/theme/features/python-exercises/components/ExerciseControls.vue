<template>
  <div class="exercise-controls">
    <div class="button-row">
      <button
        type="button"
        class="action-button run-button"
        :disabled="!canExecute"
        @click="$emit('run')"
      >
        <span aria-hidden="true">▶</span>
        {{ operationStatus === 'running' ? 'Выполняется…' : 'Запустить' }}
      </button>
      <button
        type="button"
        class="action-button check-button"
        :disabled="!canExecute"
        @click="$emit('check')"
      >
        <span aria-hidden="true">✓</span>
        {{ operationStatus === 'checking' ? 'Проверяем…' : 'Проверить решение' }}
      </button>
      <button
        type="button"
        class="action-button reset-button"
        :disabled="isBusy"
        @click="$emit('reset')"
      >
        Сбросить
      </button>
    </div>

    <div class="environment-status" :class="`status-${environmentStatus}`" role="status" aria-live="polite">
      <span class="status-dot" aria-hidden="true"></span>
      <span>{{ environmentDetail }}</span>
      <button
        v-if="environmentStatus === 'error'"
        type="button"
        class="retry-button"
        @click="$emit('retry')"
      >
        Повторить
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { EnvironmentStatus, OperationStatus } from '../types'

defineProps<{
  canExecute: boolean
  isBusy: boolean
  environmentStatus: EnvironmentStatus
  environmentDetail: string
  operationStatus: OperationStatus
}>()

defineEmits<{ run: []; check: []; reset: []; retry: [] }>()
</script>

<style scoped>
.exercise-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.9rem;
  margin: 1rem 0;
}

.button-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
}

.action-button,
.retry-button {
  border: 1px solid transparent;
  border-radius: 8px;
  font: inherit;
  font-size: 0.87rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, opacity 0.15s;
}

.action-button {
  padding: 0.58rem 0.9rem;
}

.action-button:focus-visible,
.retry-button:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.action-button:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.run-button {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-1);
  color: var(--vp-c-white, #fff);
}

.run-button:not(:disabled):hover {
  background: var(--vp-c-brand-2);
}

.check-button {
  border-color: var(--vp-c-green-1);
  background: var(--vp-c-green-soft);
  color: var(--vp-c-green-1);
}

.reset-button {
  border-color: var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
}

.check-button:not(:disabled):hover,
.reset-button:not(:disabled):hover {
  background: var(--vp-c-bg-soft);
}

.environment-status {
  display: inline-flex;
  flex-wrap: wrap;
  max-width: 100%;
  align-items: center;
  gap: 0.45rem;
  min-width: 0;
  color: var(--vp-c-text-2);
  font-size: 0.8rem;
}

/* длинное сообщение об ошибке (с URL) переносится, а не выталкивает кнопку за экран */
.environment-status > span:not(.status-dot) {
  min-width: 0;
  overflow-wrap: anywhere;
  flex: 1 1 12rem;
}

.status-dot {
  width: 0.5rem;
  height: 0.5rem;
  flex: 0 0 auto;
  border-radius: 50%;
  background: var(--vp-c-text-3);
}

.status-loading .status-dot {
  background: var(--vp-c-warning-1);
  animation: pulse 1.2s ease-in-out infinite;
}

.status-ready .status-dot {
  background: var(--vp-c-green-1);
}

.status-error .status-dot {
  background: var(--vp-c-danger-1);
}

.retry-button {
  padding: 0.2rem 0.45rem;
  border-color: var(--vp-c-divider);
  background: transparent;
  color: var(--vp-c-brand-1);
}

@keyframes pulse {
  50% { opacity: 0.35; }
}

@media (max-width: 640px) {
  .exercise-controls,
  .button-row {
    align-items: stretch;
    width: 100%;
  }

  .action-button {
    flex: 1 1 auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  .status-loading .status-dot { animation: none; }
}
</style>
