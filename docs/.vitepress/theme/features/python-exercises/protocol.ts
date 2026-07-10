import type { ExerciseCheckResult, ExerciseRunResult, PythonExerciseTest } from './types'

export type WorkerRequest =
  | { requestId: string; type: 'initialize' }
  | { requestId: string; type: 'run'; code: string; timeoutMs: number }
  | {
      requestId: string
      type: 'check'
      code: string
      entryPoint?: string
      tests: PythonExerciseTest[]
      timeoutMs: number
    }

/** Payload passed as JSON into the Pyodide runner (see exerciseRunner.py). */
export type RunnerPayload =
  | { mode: 'run'; code: string }
  | { mode: 'check'; code: string; entryPoint?: string; tests: PythonExerciseTest[] }

export type WorkerInitializationStatus =
  | 'loading-pyodide'
  | 'loading-numpy'
  | 'ready'

export type WorkerResponse =
  | {
      requestId: string
      type: 'status'
      status: WorkerInitializationStatus
    }
  | { requestId: string; type: 'ready' }
  | { requestId: string; type: 'run-result'; payload: ExerciseRunResult }
  | { requestId: string; type: 'check-result'; payload: ExerciseCheckResult }
  | {
      requestId: string
      type: 'error'
      error: { type: string; message: string; traceback?: string }
    }

const requestTypes = new Set(['initialize', 'run', 'check'])
const responseTypes = new Set(['status', 'ready', 'run-result', 'check-result', 'error'])
const initializationStatuses = new Set(['loading-pyodide', 'loading-numpy', 'ready'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasRequestId(value: Record<string, unknown>): boolean {
  return typeof value.requestId === 'string' && value.requestId.length > 0
}

export function isWorkerRequest(value: unknown): value is WorkerRequest {
  if (!isRecord(value) || !hasRequestId(value) || !requestTypes.has(String(value.type))) return false
  if (value.type === 'initialize') return true
  if (typeof value.code !== 'string' || typeof value.timeoutMs !== 'number') return false
  if (value.type === 'run') return true
  return (
    Array.isArray(value.tests) &&
    (value.entryPoint === undefined || typeof value.entryPoint === 'string') &&
    value.tests.every(isPythonExerciseTest)
  )
}

function isPythonExerciseTest(value: unknown): value is PythonExerciseTest {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.code === 'string' &&
    typeof value.visible === 'boolean'
  )
}

export function isWorkerResponse(value: unknown): value is WorkerResponse {
  if (!isRecord(value) || !hasRequestId(value) || !responseTypes.has(String(value.type))) return false

  if (value.type === 'status') return initializationStatuses.has(String(value.status))
  if (value.type === 'ready') return true
  if (value.type === 'error') return isSerializedError(value.error)
  if (value.type === 'run-result') return isRunResult(value.payload)
  return isCheckResult(value.payload)
}

function isSerializedError(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.type === 'string' &&
    typeof value.message === 'string' &&
    (value.traceback === undefined || typeof value.traceback === 'string')
  )
}

function isRunResult(value: unknown): value is ExerciseRunResult {
  return (
    isRecord(value) &&
    typeof value.durationMs === 'number' &&
    typeof value.stdout === 'string' &&
    typeof value.stderr === 'string' &&
    (value.error === undefined || isSerializedError(value.error))
  )
}

function isCheckResult(value: unknown): value is ExerciseCheckResult {
  if (!isRunResult(value) || !('passed' in value) || !('tests' in value)) return false
  return (
    typeof value.passed === 'boolean' &&
    Array.isArray(value.tests) &&
    value.tests.every((test) => {
      if (
        !isRecord(test) ||
        typeof test.id !== 'string' ||
        typeof test.title !== 'string' ||
        typeof test.visible !== 'boolean' ||
        typeof test.passed !== 'boolean'
      ) return false
      return ['message', 'expected', 'actual', 'traceback'].every(
        (key) => test[key] === undefined || typeof test[key] === 'string',
      )
    })
  )
}
