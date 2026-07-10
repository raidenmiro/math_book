/// <reference lib="webworker" />

import runnerSource from './exerciseRunner.py?raw'
import {
  CODE_TOO_LONG_MESSAGE,
  ERROR_TRUNCATED_MARKER,
  MAX_CODE_LENGTH,
  MAX_ERROR_LENGTH,
  MAX_OUTPUT_LENGTH,
  MAX_TESTS,
  OUTPUT_TRUNCATED_MARKER,
  PYODIDE_INDEX_URL,
  PYODIDE_MODULE_URL,
  TOO_MANY_TESTS_MESSAGE,
} from './constants'
import { isWorkerRequest, type RunnerPayload, type WorkerResponse } from './protocol'
import { clipText, LimitedTextBuffer } from './outputLimits'
import type { ExerciseCheckResult, ExerciseRunResult, PythonExecutionError } from './types'

type PyodideRuntime = {
  loadPackage(name: string): Promise<void>
  runPythonAsync(code: string): Promise<unknown>
  globals: { set(name: string, value: unknown): void; delete(name: string): void }
  setStdout(options: { batched(value: string): void }): void
  setStderr(options: { batched(value: string): void }): void
}

type PyodideModule = {
  loadPyodide(options: { indexURL: string }): Promise<PyodideRuntime>
}

let pyodide: PyodideRuntime | undefined
let initialization: Promise<PyodideRuntime> | undefined

function post(response: WorkerResponse): void {
  self.postMessage(response)
}

async function initialize(requestId: string): Promise<PyodideRuntime> {
  if (pyodide) return pyodide
  if (initialization) return initialization

  initialization = (async () => {
    post({ requestId, type: 'status', status: 'loading-pyodide' })
    const module = (await import(/* @vite-ignore */ PYODIDE_MODULE_URL)) as PyodideModule
    const runtime = await module.loadPyodide({ indexURL: PYODIDE_INDEX_URL })
    post({ requestId, type: 'status', status: 'loading-numpy' })
    await runtime.loadPackage('numpy')
    pyodide = runtime
    post({ requestId, type: 'status', status: 'ready' })
    return runtime
  })()

  try {
    return await initialization
  } finally {
    initialization = undefined
  }
}

function normalizeError(error: unknown): PythonExecutionError {
  if (error instanceof Error) {
    return {
      type: error.name || 'WorkerError',
      message: clipText(error.message || 'Неизвестная ошибка worker.', MAX_ERROR_LENGTH, ERROR_TRUNCATED_MARKER),
      traceback: error.stack
        ? clipText(error.stack, MAX_ERROR_LENGTH, ERROR_TRUNCATED_MARKER)
        : undefined,
    }
  }
  return {
    type: 'WorkerError',
    message: clipText(String(error), MAX_ERROR_LENGTH, ERROR_TRUNCATED_MARKER),
  }
}

async function execute(
  runtime: PyodideRuntime,
  payload: RunnerPayload,
): Promise<ExerciseRunResult | ExerciseCheckResult> {
  const stdout = new LimitedTextBuffer(MAX_OUTPUT_LENGTH, OUTPUT_TRUNCATED_MARKER)
  const stderr = new LimitedTextBuffer(MAX_OUTPUT_LENGTH, OUTPUT_TRUNCATED_MARKER)
  runtime.setStdout({ batched: stdout.append })
  runtime.setStderr({ batched: stderr.append })
  runtime.globals.set('__exercise_payload_json', JSON.stringify(payload))

  try {
    const rawResult = await runtime.runPythonAsync(runnerSource)
    if (typeof rawResult !== 'string') throw new TypeError('Python-раннер вернул некорректный результат.')
    const parsed = JSON.parse(rawResult) as ExerciseRunResult | ExerciseCheckResult
    return { ...parsed, stdout: stdout.value(), stderr: stderr.value() }
  } finally {
    runtime.globals.delete('__exercise_payload_json')
    runtime.globals.delete('_exercise_payload')
    runtime.globals.delete('_exercise_result_json')
  }
}

self.onmessage = async (event: MessageEvent<unknown>) => {
  const request = event.data
  if (!isWorkerRequest(request)) {
    const requestId =
      typeof request === 'object' && request !== null && 'requestId' in request
        ? String(request.requestId)
        : 'unknown'
    post({
      requestId,
      type: 'error',
      error: { type: 'ProtocolError', message: 'Worker получил повреждённое сообщение.' },
    })
    return
  }

  try {
    const runtime = await initialize(request.requestId)
    if (request.type === 'initialize') {
      post({ requestId: request.requestId, type: 'ready' })
      return
    }
    if (request.code.length > MAX_CODE_LENGTH) {
      throw new RangeError(CODE_TOO_LONG_MESSAGE)
    }

    if (request.type === 'run') {
      const result = (await execute(runtime, { mode: 'run', code: request.code })) as ExerciseRunResult
      post({ requestId: request.requestId, type: 'run-result', payload: result })
      return
    }

    if (request.tests.length > MAX_TESTS) {
      throw new RangeError(TOO_MANY_TESTS_MESSAGE)
    }
    const result = (await execute(runtime, {
      mode: 'check',
      code: request.code,
      entryPoint: request.entryPoint,
      tests: request.tests,
    })) as ExerciseCheckResult
    post({ requestId: request.requestId, type: 'check-result', payload: result })
  } catch (error) {
    post({ requestId: request.requestId, type: 'error', error: normalizeError(error) })
  }
}

export {}
