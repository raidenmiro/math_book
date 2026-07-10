<template>
  <section v-if="hasContent" class="output-panel" aria-labelledby="output-title">
    <div class="panel-header">
      <h2 id="output-title">Вывод программы</h2>
      <span v-if="result" class="duration">{{ formatDuration(result.durationMs) }}</span>
    </div>

    <div v-if="result?.stdout" class="output-section stdout-section">
      <h3>stdout</h3>
      <pre>{{ result.stdout }}</pre>
    </div>
    <div v-if="result?.stderr" class="output-section warning-section">
      <h3>stderr и предупреждения</h3>
      <pre>{{ result.stderr }}</pre>
    </div>
    <div v-if="displayedError" class="output-section error-section" role="alert">
      <h3>{{ displayedError.type }}</h3>
      <p>{{ displayedError.message }}</p>
      <pre v-if="displayedError.traceback">{{ displayedError.traceback }}</pre>
    </div>
    <div v-if="operationStatus === 'timed-out'" class="timeout-note" role="status">
      Worker был остановлен. Python-среда автоматически загружается заново.
    </div>
    <p v-if="result && !result.stdout && !result.stderr && !displayedError" class="empty-output">
      Программа завершилась без вывода.
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ExerciseRunResult, OperationStatus, PythonExecutionError } from '../types'

const props = defineProps<{
  result?: ExerciseRunResult
  interfaceError?: PythonExecutionError
  operationStatus: OperationStatus
}>()

const displayedError = computed(() => props.interfaceError ?? props.result?.error)
const hasContent = computed(() => Boolean(props.result || displayedError.value || props.operationStatus === 'timed-out'))

function formatDuration(durationMs: number): string {
  return durationMs < 1 ? '< 1 мс' : `${Math.round(durationMs)} мс`
}
</script>

<style scoped>
.output-panel {
  overflow: hidden;
  margin-top: 1rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.7rem 0.9rem;
  border-bottom: 1px solid var(--vp-c-divider);
}

h2,
h3,
p {
  margin: 0;
}

h2 {
  border: 0;
  font-size: 0.92rem;
}

h3 {
  margin-bottom: 0.45rem;
  font-size: 0.75rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.duration {
  color: var(--vp-c-text-3);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}

.output-section {
  padding: 0.8rem 0.9rem;
}

.output-section + .output-section {
  border-top: 1px solid var(--vp-c-divider);
}

.stdout-section h3 { color: var(--vp-c-text-2); }
.warning-section { background: var(--vp-c-warning-soft); }
.warning-section h3 { color: var(--vp-c-warning-1); }
.error-section { background: var(--vp-c-danger-soft); }
.error-section h3 { color: var(--vp-c-danger-1); }
.error-section p { margin-bottom: 0.5rem; color: var(--vp-c-text-1); }

pre {
  max-height: 22rem;
  margin: 0;
  padding: 0.7rem;
  overflow: auto;
  border-radius: 7px;
  background: var(--vp-code-block-bg);
  color: var(--vp-code-block-color);
  font-size: 0.8rem;
  line-height: 1.55;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.timeout-note,
.empty-output {
  padding: 0.8rem 0.9rem;
  color: var(--vp-c-text-2);
  font-size: 0.86rem;
}

.timeout-note {
  background: var(--vp-c-warning-soft);
}
</style>
