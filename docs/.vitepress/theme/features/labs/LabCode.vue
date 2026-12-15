<template>
  <div class="lab-code">
    <div v-show="!editing" ref="staticElement" class="lab-code-static">
      <slot />
    </div>
    <PythonEditor
      v-if="editing"
      v-model="code"
      :filename="filename"
      :height="editorHeight"
      no-wrap
      :disabled="running"
    />

    <div class="lab-code-bar">
      <button class="lab-run" type="button" :disabled="running || !code" @click="run">
        {{ running ? 'Выполняется…' : 'Запустить' }}
      </button>
      <button v-if="!editing" class="lab-link" type="button" :disabled="!code" @click="editing = true">
        Изменить код
      </button>
      <button v-else-if="code !== original" class="lab-link" type="button" :disabled="running" @click="restore">
        Вернуть исходный код
      </button>
      <button class="lab-link lab-download" type="button" :disabled="!code" @click="download">
        Скачать .ipynb
      </button>
    </div>

    <p v-if="loadingNote" class="lab-status" role="status">
      {{ loadingNote }}
    </p>

    <div v-if="result || error" class="lab-output" aria-live="polite">
      <pre v-if="result?.stdout" class="lab-stdout">{{ result.stdout }}</pre>
      <pre v-if="result?.stderr" class="lab-stderr">{{ result.stderr }}</pre>
      <div v-if="shownError" class="lab-error" role="alert">
        <strong>{{ shownError.type }}</strong>: {{ shownError.message }}
        <pre v-if="shownError.traceback">{{ shownError.traceback }}</pre>
      </div>
      <LabFigure v-for="(figure, i) in result?.figures ?? []" :key="i" :figure="figure" />
      <p v-if="result && !result.stdout && !result.stderr && !shownError && !result.figures?.length" class="lab-empty">
        Код выполнился без вывода. Добавь <code>print(...)</code>, чтобы увидеть числа.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref, watch } from 'vue'
import LabFigure from './LabFigure.vue'
import { useLabRuntime } from './labRuntime'
import { downloadNotebook } from './notebook'
import type { ExerciseRunResult, PythonExecutionError } from '../python-exercises/types'
import { PythonTimeoutError, PythonWorkerError } from '../python-exercises/workerClient'

const PythonEditor = defineAsyncComponent(() => import('../python-exercises/components/PythonEditor.vue'))

const props = withDefaults(defineProps<{
  /** Ключ для сохранения правок в localStorage и имя .ipynb. */
  id: string
  title?: string
  filename?: string
}>(), {
  title: 'Лаборатория',
  filename: 'lab.py',
})

const STORAGE_PREFIX = 'lab-code:'
const runtime = useLabRuntime()
const staticElement = ref<HTMLElement>()
const original = ref('')
const code = ref('')
const editing = ref(false)
const running = ref(false)
const result = ref<ExerciseRunResult>()
const error = ref<PythonExecutionError>()

const shownError = computed(() => error.value ?? result.value?.error)
const editorHeight = computed(() => `${Math.min(30, Math.max(8, code.value.split('\n').length + 2)) * 22 + 24}px`)
const loadingNote = computed(() => {
  if (!running.value || runtime.status.value !== 'loading') return ''
  return `${runtime.detail.value} Первый запуск скачивает Python и NumPy (около 10 МБ), это 5–20 секунд.`
})

onMounted(() => {
  // Код берём из обычного блока ```python внутри компонента: без JS читатель всё равно его видит.
  original.value = (staticElement.value?.querySelector('pre code')?.textContent ?? '').replace(/\s+$/, '') + '\n'
  let saved: string | null = null
  try { saved = globalThis.localStorage?.getItem(STORAGE_PREFIX + props.id) ?? null } catch { /* нет хранилища */ }
  code.value = saved ?? original.value
  if (saved !== null && saved !== original.value) editing.value = true
})

watch(code, (value) => {
  if (!original.value) return
  try {
    if (value === original.value) globalThis.localStorage?.removeItem(STORAGE_PREFIX + props.id)
    else globalThis.localStorage?.setItem(STORAGE_PREFIX + props.id, value)
  } catch { /* нет хранилища — правки живут до перезагрузки */ }
})

async function run() {
  running.value = true
  result.value = undefined
  error.value = undefined
  try {
    result.value = await runtime.run(code.value)
  } catch (e) {
    if (e instanceof PythonTimeoutError) {
      error.value = { type: 'Время вышло', message: `${e.message} Возможно, в коде бесконечный цикл.` }
    } else if (e instanceof PythonWorkerError) {
      error.value = { type: e.errorType, message: e.message, traceback: e.traceback }
    } else {
      error.value = { type: 'Ошибка', message: e instanceof Error ? e.message : String(e) }
    }
  } finally {
    running.value = false
  }
}

function restore() {
  code.value = original.value
  result.value = undefined
  error.value = undefined
}

function download() {
  downloadNotebook(props.id, props.title, code.value)
}
</script>

<style scoped>
.lab-code { margin: 1rem 0; }
.lab-code-static :deep(div[class*='language-']) { margin: 0; }
.lab-code-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1.1rem;
  margin-top: 0.6rem;
}
.lab-run {
  border: 0;
  border-radius: 8px;
  padding: 0.45rem 0.95rem;
  background: var(--vp-c-brand-1);
  color: var(--vp-c-white);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 650;
  cursor: pointer;
}
.lab-run:hover:not(:disabled) { background: var(--vp-c-brand-2); }
.lab-run:disabled { cursor: default; opacity: 0.55; }
.lab-link {
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--vp-c-brand-1);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}
.lab-link:hover:not(:disabled) { text-decoration: underline; }
.lab-link:disabled { cursor: default; opacity: 0.5; }
.lab-download { margin-left: auto; color: var(--vp-c-text-2); font-weight: 500; }
.lab-status {
  margin: 0.6rem 0 0;
  color: var(--vp-c-text-2);
  font-size: 0.82rem;
}
.lab-output {
  overflow: hidden;
  margin-top: 0.7rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  background: var(--vp-c-bg-soft);
}
.lab-output > * + * { border-top: 1px solid var(--vp-c-divider); }
.lab-output pre {
  max-height: 20rem;
  margin: 0;
  padding: 0.75rem 0.9rem;
  overflow: auto;
  font-family: var(--vp-font-family-mono);
  font-size: 0.8rem;
  line-height: 1.55;
  white-space: pre;
}
.lab-stderr { background: var(--vp-c-warning-soft); }
.lab-error {
  padding: 0.75rem 0.9rem;
  background: var(--vp-c-danger-soft);
  font-size: 0.85rem;
  overflow-wrap: anywhere;
}
.lab-error strong { color: var(--vp-c-danger-1); }
.lab-error pre { padding: 0.5rem 0 0; white-space: pre-wrap; }
.lab-empty {
  margin: 0;
  padding: 0.75rem 0.9rem;
  color: var(--vp-c-text-2);
  font-size: 0.85rem;
}
</style>
