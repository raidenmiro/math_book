import { computed, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import {
  CODE_TOO_LONG_MESSAGE,
  DEFAULT_EXECUTION_TIMEOUT_MS,
  DRAFT_SAVE_DEBOUNCE_MS,
  ENVIRONMENT_DETAIL,
  MAX_CODE_LENGTH,
} from './constants'
import {
  loadExerciseCode,
  loadExerciseCompletion,
  resetExerciseStorage,
  saveExerciseCode,
  saveExerciseCompletion,
  type StorageLike,
} from './storage'
import type {
  EnvironmentStatus,
  ExerciseCheckResult,
  ExerciseCompletion,
  ExerciseRunResult,
  OperationStatus,
  PythonExercise,
  PythonExecutionError,
} from './types'
import {
  PythonTimeoutError,
  PythonWorkerClient,
  PythonWorkerError,
  type ExerciseWorkerApi,
} from './workerClient'

export type ExerciseSessionDependencies = {
  createClient?: () => ExerciseWorkerApi
  storage?: StorageLike
}

export function useExerciseSession(exercise: PythonExercise, dependencies: ExerciseSessionDependencies = {}) {
  const code = ref(exercise.starterCode)
  const environmentStatus = ref<EnvironmentStatus>('idle')
  const environmentDetail = ref('Python ещё не загружен')
  const operationStatus = ref<OperationStatus>('idle')
  const runResult = ref<ExerciseRunResult>()
  const checkResult = ref<ExerciseCheckResult>()
  const interfaceError = ref<PythonExecutionError>()
  const completion = ref<ExerciseCompletion>()
  let client: ExerciseWorkerApi | undefined
  let saveTimer: ReturnType<typeof setTimeout> | undefined
  let mounted = false
  const executionTimeoutMs = exercise.timeoutMs ?? DEFAULT_EXECUTION_TIMEOUT_MS

  const storage = dependencies.storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined)
  const isBusy = computed(() => operationStatus.value === 'running' || operationStatus.value === 'checking')
  const isCodeTooLong = computed(() => code.value.length > MAX_CODE_LENGTH)
  const canExecute = computed(() => environmentStatus.value === 'ready' && !isBusy.value && !isCodeTooLong.value)

  onMounted(() => {
    mounted = true
    code.value = loadExerciseCode(storage, exercise.id, exercise.starterCode)
    completion.value = loadExerciseCompletion(storage, exercise.id)
    client = dependencies.createClient?.() ?? new PythonWorkerClient({
      onStatusChange(status, detail) {
        environmentStatus.value = status
        if (detail) environmentDetail.value = detail
      },
    })
    environmentStatus.value = 'loading'
    environmentDetail.value = ENVIRONMENT_DETAIL.loadingPython
    void initializeClient()
  })

  watch(code, (value) => {
    if (!mounted) return
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(() => saveExerciseCode(storage, exercise.id, value), DRAFT_SAVE_DEBOUNCE_MS)
  })

  onBeforeUnmount(() => {
    if (saveTimer) clearTimeout(saveTimer)
    saveExerciseCode(storage, exercise.id, code.value)
    client?.dispose()
  })

  async function bootEnvironment(start: () => Promise<void>): Promise<void> {
    try {
      await start()
      environmentStatus.value = 'ready'
      environmentDetail.value = ENVIRONMENT_DETAIL.ready
    } catch (error) {
      environmentStatus.value = 'error'
      environmentDetail.value = bootErrorMessage(error)
    }
  }

  async function initializeClient(): Promise<void> {
    if (!client) return
    await bootEnvironment(() => client!.initialize())
  }

  async function retryInitialization(): Promise<void> {
    if (!client || isBusy.value) return
    environmentStatus.value = 'loading'
    environmentDetail.value = 'Перезапускаем Python…'
    await bootEnvironment(() => client!.restart())
  }

  function clearResults(): void {
    runResult.value = undefined
    checkResult.value = undefined
    interfaceError.value = undefined
  }

  async function run(): Promise<void> {
    if (!ensureExecutable() || !client) return
    operationStatus.value = 'running'
    clearResults()
    try {
      runResult.value = await client.run(code.value, executionTimeoutMs)
      operationStatus.value = runResult.value.error ? 'error' : 'completed'
    } catch (error) {
      handleOperationError(error)
    }
  }

  async function check(): Promise<void> {
    if (!ensureExecutable() || !client) return
    operationStatus.value = 'checking'
    clearResults()
    try {
      const result = await client.check({
        code: code.value,
        entryPoint: exercise.solutionEntryPoint,
        tests: [...exercise.publicTests, ...(exercise.hiddenTests ?? [])],
        timeoutMs: executionTimeoutMs,
      })
      checkResult.value = result
      operationStatus.value = result.error ? 'error' : 'completed'
      completion.value = { passed: result.passed, checkedAt: new Date().toISOString() }
      saveExerciseCompletion(storage, exercise.id, completion.value)
    } catch (error) {
      handleOperationError(error)
    }
  }

  function reset(): void {
    code.value = exercise.starterCode
    clearResults()
    completion.value = undefined
    operationStatus.value = 'idle'
    if (saveTimer) clearTimeout(saveTimer)
    resetExerciseStorage(storage, exercise.id)
  }

  function ensureExecutable(): boolean {
    if (isCodeTooLong.value) {
      interfaceError.value = {
        type: 'CodeTooLong',
        message: CODE_TOO_LONG_MESSAGE,
      }
      operationStatus.value = 'error'
      return false
    }
    if (environmentStatus.value !== 'ready') {
      interfaceError.value = {
        type: 'EnvironmentNotReady',
        message: 'Python-среда ещё не готова. Дождитесь окончания загрузки.',
      }
      operationStatus.value = 'error'
      return false
    }
    return !isBusy.value
  }

  function handleOperationError(error: unknown): void {
    if (error instanceof PythonTimeoutError) {
      operationStatus.value = 'timed-out'
      environmentStatus.value = 'loading'
      environmentDetail.value = 'Python перезапускается после таймаута…'
      interfaceError.value = { type: 'TimeoutError', message: error.message }
      return
    }
    operationStatus.value = 'error'
    interfaceError.value = error instanceof PythonWorkerError
      ? { type: error.errorType, message: error.message, traceback: error.traceback }
      : { type: error instanceof Error ? error.name : 'Error', message: friendlyMessage(error) }
  }

  return {
    code,
    environmentStatus,
    environmentDetail,
    operationStatus,
    runResult,
    checkResult,
    interfaceError,
    completion,
    isBusy,
    isCodeTooLong,
    canExecute,
    run,
    check,
    reset,
    retryInitialization,
  }
}

/** Python не загрузился: чаще всего нет сети или заблокирован CDN с Pyodide. */
function bootErrorMessage(error: unknown): string {
  const detail = friendlyMessage(error)
  if (/fetch|network|import|load/i.test(detail)) {
    return 'Не удалось загрузить Python. Проверь интернет и нажми «Повторить».'
  }
  return `Не удалось запустить Python: ${detail}`
}

function friendlyMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  try {
    return JSON.stringify(error)
  } catch {
    return 'Произошла неизвестная ошибка.'
  }
}

export type ExerciseSession = ReturnType<typeof useExerciseSession>
export type ExerciseCodeRef = Ref<string>
