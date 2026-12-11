<template>
  <div v-if="exercise" class="playground">
    <div class="playground-toolbar">
      <a class="toolbar-back" :href="withBase('/practice/')">← Все задачи</a>
      <span class="toolbar-separator" aria-hidden="true"></span>
      <a
        class="toolbar-nav"
        :class="{ 'is-disabled': !prevExercise }"
        :href="prevExercise ? withBase(exercisePath(prevExercise.id)) : undefined"
        :aria-disabled="!prevExercise"
        aria-label="Предыдущая задача"
      >‹</a>
      <a
        class="toolbar-nav"
        :class="{ 'is-disabled': !nextExercise }"
        :href="nextExercise ? withBase(exercisePath(nextExercise.id)) : undefined"
        :aria-disabled="!nextExercise"
        aria-label="Следующая задача"
      >›</a>
      <span class="toolbar-counter">Задача {{ exerciseNumber }} / {{ exerciseList.length }}</span>
      <span class="toolbar-spacer"></span>
      <span v-if="isSolved" class="toolbar-solved">✓ Решено</span>
    </div>

    <div ref="splitElement" class="playground-split">
      <aside class="pane-description" :style="descriptionStyle">
        <div class="description-eyebrow">Практика · Python + NumPy</div>
        <div class="description-title-row">
          <h1>{{ exercise.title }}</h1>
          <span class="pill" :class="`pill-${exercise.difficulty}`">
            {{ DIFFICULTY_LABEL[exercise.difficulty] }}
          </span>
        </div>
        <div class="description-tags">
          <span v-for="tag in exercise.tags" :key="tag" class="tag">{{ tag }}</span>
        </div>

        <div class="signature">{{ exercise.signature }}</div>

        <p class="description-text">{{ exercise.description }}</p>

        <template v-if="exercise.instructions?.length">
          <div class="section-label">Условия</div>
          <div class="constraints">
            <ul>
              <li v-for="instruction in exercise.instructions" :key="instruction">{{ instruction }}</li>
            </ul>
          </div>
        </template>

        <template v-if="exercise.examples?.length">
          <div class="section-label">Примеры</div>
          <div v-for="(example, index) in exercise.examples" :key="index" class="example-card">
            <div class="example-label">Вход</div>
            <pre class="example-input">{{ example.input }}</pre>
            <div class="example-label">Ожидается</div>
            <pre class="example-output">{{ example.output }}</pre>
          </div>
        </template>
      </aside>

      <div
        class="pane-divider"
        role="separator"
        aria-orientation="vertical"
        aria-label="Изменить ширину панелей"
        @pointerdown="onDividerDown"
      ></div>

      <div class="pane-work">
        <div class="editor-area">
          <PythonEditor v-model="session.code.value" :disabled="session.isBusy.value" />
        </div>
        <p v-if="session.isCodeTooLong.value" class="limit-warning" role="alert">
          Код превышает лимит 50 000 символов. Сократите решение, чтобы запустить его.
        </p>

        <ExerciseControls
          :can-execute="session.canExecute.value"
          :is-busy="session.isBusy.value"
          :environment-status="session.environmentStatus.value"
          :environment-detail="session.environmentDetail.value"
          :operation-status="session.operationStatus.value"
          @run="runCode"
          @check="checkCode"
          @reset="session.reset"
          @retry="session.retryInitialization"
        />

        <div class="results-panel">
          <div class="results-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              class="results-tab"
              :class="{ 'is-active': bottomTab === 'tests' }"
              :aria-selected="bottomTab === 'tests'"
              @click="bottomTab = 'tests'"
            >Результаты</button>
            <button
              type="button"
              role="tab"
              class="results-tab"
              :class="{ 'is-active': bottomTab === 'console' }"
              :aria-selected="bottomTab === 'console'"
              @click="bottomTab = 'console'"
            >Консоль</button>
          </div>

          <div class="results-body">
            <template v-if="bottomTab === 'tests'">
              <p v-if="showTestsPlaceholder" class="panel-placeholder">
                Нажмите <span class="accent-check">✓ Проверить решение</span>, чтобы прогнать тесты.
                Для быстрой отладки используйте <span class="accent-run">▶ Запустить</span> с
                <code>print(...)</code>.
              </p>
              <div v-if="checkErrorMessage" class="check-error" role="alert">
                <div class="check-error-title">Ошибка выполнения</div>
                <pre>{{ checkErrorMessage }}</pre>
              </div>
              <TestResults :result="session.checkResult.value" />
            </template>

            <template v-else>
              <p v-if="!hasConsoleContent" class="panel-placeholder">
                Здесь появится вывод <code>print(...)</code> и сообщения об ошибках после запуска.
              </p>
              <ExecutionOutput
                v-else
                :result="session.runResult.value"
                :interface-error="session.interfaceError.value"
                :operation-status="session.operationStatus.value"
              />
            </template>
          </div>

          <div class="results-footnote">
            Код выполняется локально в вашем браузере (Pyodide, Web Worker). Клиентские тесты —
            учебная проверка, а не доверенный серверный результат.
          </div>
        </div>
      </div>
    </div>
  </div>
  <div v-else class="exercise-not-found" role="alert">
    Практическое задание «{{ exerciseId }}» не найдено.
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import { exerciseList, exercisePath, getExercise, getExerciseIndex } from '../exercises'
import { DIFFICULTY_LABEL } from '../constants'
import { useExerciseSession } from '../useExerciseSession'
import ExerciseControls from './ExerciseControls.vue'
import ExecutionOutput from './ExecutionOutput.vue'
import PythonEditor from './PythonEditor.vue'
import TestResults from './TestResults.vue'

const props = defineProps<{ exerciseId: string }>()
const exercise = getExercise(props.exerciseId)

if (!exercise) {
  throw new Error(`Unknown Python exercise: ${props.exerciseId}`)
}

const session = useExerciseSession(exercise)

const exerciseIndex = getExerciseIndex(exercise.id)
const exerciseNumber = String(exerciseIndex + 1).padStart(2, '0')
const prevExercise = exerciseIndex > 0 ? exerciseList[exerciseIndex - 1] : undefined
const nextExercise = exerciseIndex < exerciseList.length - 1 ? exerciseList[exerciseIndex + 1] : undefined

const isSolved = computed(() => session.completion.value?.passed ?? false)

const bottomTab = ref<'tests' | 'console'>('tests')

function runCode(): void {
  bottomTab.value = 'console'
  void session.run()
}

function checkCode(): void {
  bottomTab.value = 'tests'
  void session.check()
}

const checkErrorMessage = computed(() => {
  const runtimeError = session.checkResult.value?.error
  if (runtimeError) return runtimeError.traceback ?? `${runtimeError.type}: ${runtimeError.message}`
  const interfaceError = session.interfaceError.value
  if (interfaceError && !session.runResult.value) return interfaceError.message
  return undefined
})

const showTestsPlaceholder = computed(
  () => !session.checkResult.value && !checkErrorMessage.value,
)

const hasConsoleContent = computed(
  () =>
    Boolean(session.runResult.value) ||
    Boolean(session.interfaceError.value) ||
    session.operationStatus.value === 'timed-out',
)

// Перетаскиваемый разделитель между описанием и редактором (только десктоп).
const splitElement = ref<HTMLElement>()
const descriptionWidth = ref<number>()
const descriptionStyle = computed(() =>
  descriptionWidth.value ? { width: `${descriptionWidth.value}px` } : undefined,
)

function onDividerDown(event: PointerEvent): void {
  const container = splitElement.value
  if (!container) return
  event.preventDefault()
  const rect = container.getBoundingClientRect()
  const onMove = (moveEvent: PointerEvent) => {
    const x = moveEvent.clientX - rect.left
    descriptionWidth.value = Math.max(300, Math.min(rect.width - 380, x))
  }
  const onUp = () => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
}
</script>

<style scoped>
.playground {
  display: flex;
  flex-direction: column;
  height: calc(100dvh - var(--vp-nav-height, 64px));
  background: var(--vp-c-bg);
}

/* ---- toolbar ---- */
.playground-toolbar {
  display: flex;
  flex: none;
  align-items: center;
  gap: 10px;
  padding: 9px 18px;
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
}

.toolbar-back,
.toolbar-nav {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 13px;
  text-decoration: none;
  transition: border-color 0.15s, color 0.15s;
}

.toolbar-back {
  padding: 6px 12px;
}

.toolbar-nav {
  width: 32px;
  height: 32px;
  font-size: 15px;
}

.toolbar-back:hover,
.toolbar-nav:not(.is-disabled):hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.toolbar-nav.is-disabled {
  opacity: 0.4;
  pointer-events: none;
}

.toolbar-separator {
  width: 1px;
  height: 20px;
  margin: 0 2px;
  background: var(--vp-c-divider);
}

.toolbar-counter {
  margin-left: 4px;
  color: var(--vp-c-text-3);
  font-family: var(--vp-font-family-mono);
  font-size: 12.5px;
}

.toolbar-spacer {
  flex: 1;
}

.toolbar-solved {
  color: var(--vp-c-green-1);
  font-size: 12.5px;
  font-weight: 600;
}

/* ---- split ---- */
.playground-split {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.pane-description {
  flex: none;
  width: 44%;
  overflow: auto;
  padding: 28px 32px;
}

.pane-divider {
  flex: none;
  width: 6px;
  background: var(--vp-c-divider);
  cursor: col-resize;
  transition: background 0.15s;
}

.pane-divider:hover {
  background: var(--vp-c-brand-1);
}

.pane-work {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

/* ---- description pane ---- */
.description-eyebrow {
  color: var(--vp-c-brand-1);
  font-family: var(--vp-font-family-mono);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.09em;
  text-transform: uppercase;
}

.description-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 13px;
  margin: 11px 0 10px;
}

h1 {
  margin: 0;
  font-size: 27px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.25;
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

.description-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-bottom: 16px;
}

.tag {
  border-radius: 6px;
  padding: 3px 9px;
  background: var(--vp-c-default-soft);
  color: var(--vp-c-text-2);
  font-family: var(--vp-font-family-mono);
  font-size: 11.5px;
}

.signature {
  margin-bottom: 18px;
  padding: 11px 14px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 9px;
  background: var(--vp-c-bg-soft);
  font-family: var(--vp-font-family-mono);
  font-size: 13px;
}

.description-text {
  margin: 0;
  font-size: 15px;
  line-height: 1.62;
}

.section-label {
  margin: 22px 0 10px;
  color: var(--vp-c-text-3);
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.constraints {
  padding: 15px 18px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
}

.constraints ul {
  margin: 0;
  padding-left: 18px;
  list-style: disc;
  font-size: 14.5px;
  line-height: 1.7;
}

.example-card {
  margin-top: 12px;
  padding: 12px 14px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 11px;
}

.example-label {
  margin-bottom: 5px;
  color: var(--vp-c-text-3);
  font-size: 10.5px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.example-card pre {
  margin: 0 0 13px;
  font-family: var(--vp-font-family-mono);
  font-size: 13px;
  line-height: 1.5;
  white-space: pre-wrap;
}

.example-output {
  margin-bottom: 0 !important;
  color: var(--vp-c-brand-1);
}

/* ---- work pane ---- */
.editor-area {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 180px;
}

.editor-area :deep(.python-editor-shell) {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  border: none;
  border-radius: 0;
  border-bottom: 1px solid var(--vp-c-divider);
}

.editor-area :deep(.python-editor) {
  flex: 1;
  height: auto;
  min-height: 0;
}

.limit-warning {
  margin: 0;
  padding: 8px 15px;
  color: var(--vp-c-danger-1);
  font-size: 0.83rem;
}

.pane-work :deep(.exercise-controls) {
  flex: none;
  margin: 0;
  padding: 11px 15px;
  border-bottom: 1px solid var(--vp-c-divider);
}

/* ---- bottom panel ---- */
.results-panel {
  display: flex;
  flex: none;
  flex-direction: column;
  height: 290px;
  background: var(--vp-c-bg-soft);
}

.results-tabs {
  display: flex;
  flex: none;
  gap: 2px;
  padding: 6px 12px 0;
  border-bottom: 1px solid var(--vp-c-divider);
}

.results-tab {
  position: relative;
  border: none;
  background: none;
  padding: 9px 12px;
  color: var(--vp-c-text-2);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.results-tab.is-active {
  color: var(--vp-c-text-1);
}

.results-tab.is-active::after {
  position: absolute;
  right: 10px;
  bottom: -1px;
  left: 10px;
  height: 2px;
  border-radius: 2px;
  background: var(--vp-c-brand-1);
  content: '';
}

.results-body {
  flex: 1;
  overflow: auto;
  padding: 14px 16px;
}

.panel-placeholder {
  margin: 0;
  color: var(--vp-c-text-3);
  font-size: 13.5px;
  line-height: 1.6;
}

.accent-check {
  color: var(--vp-c-green-1);
  font-weight: 600;
}

.accent-run {
  color: var(--vp-c-brand-1);
  font-weight: 600;
}

.check-error {
  margin-bottom: 12px;
  padding: 12px 14px;
  border: 1px solid var(--vp-c-danger-1);
  border-radius: 10px;
  background: var(--vp-c-danger-soft);
}

.check-error-title {
  margin-bottom: 5px;
  color: var(--vp-c-danger-1);
  font-size: 13px;
  font-weight: 600;
}

.check-error pre {
  margin: 0;
  color: var(--vp-c-danger-1);
  font-family: var(--vp-font-family-mono);
  font-size: 12.5px;
  white-space: pre-wrap;
}

.results-footnote {
  flex: none;
  padding: 7px 16px;
  border-top: 1px solid var(--vp-c-divider);
  color: var(--vp-c-text-3);
  font-size: 11px;
  line-height: 1.4;
}

.exercise-not-found {
  display: grid;
  min-height: 18rem;
  margin: 2rem auto;
  max-width: 640px;
  place-items: center;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
}

/* ---- mobile: панели в столбик, без фиксированной высоты ---- */
@media (max-width: 959px) {
  .playground {
    height: auto;
  }

  .playground-split {
    flex-direction: column;
    overflow: visible;
  }

  .pane-description {
    width: 100% !important;
    padding: 22px 20px;
    overflow: visible;
  }

  .pane-divider {
    display: none;
  }

  .editor-area,
  .editor-area :deep(.python-editor-shell) {
    flex: none;
  }

  .editor-area :deep(.python-editor) {
    /* без flex: none десктопное flex: 1 схлопывало редактор до 5px */
    flex: none;
    height: clamp(320px, 48vh, 520px);
  }

  .results-panel {
    height: auto;
  }

  .results-body {
    max-height: 340px;
  }
}
</style>
