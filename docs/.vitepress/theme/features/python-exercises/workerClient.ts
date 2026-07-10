import {
  CODE_TOO_LONG_MESSAGE,
  DEFAULT_EXECUTION_TIMEOUT_MS,
  ENVIRONMENT_DETAIL,
  MAX_CODE_LENGTH,
  MAX_TESTS,
  PYODIDE_INITIALIZATION_TIMEOUT_MS,
  TOO_MANY_TESTS_MESSAGE,
} from './constants'
import {
  isWorkerResponse,
  type WorkerInitializationStatus,
  type WorkerRequest,
  type WorkerResponse,
} from './protocol'
import type {
  EnvironmentStatus,
  ExerciseCheckResult,
  ExerciseRunResult,
  PythonExerciseTest,
} from './types'

export interface WorkerLike {
  onmessage: ((event: MessageEvent<unknown>) => void) | null
  onerror: ((event: ErrorEvent) => void) | null
  postMessage(message: WorkerRequest): void
  terminate(): void
}

type PendingRequest = {
  resolve(value: unknown): void
  reject(error: Error): void
  timer: ReturnType<typeof setTimeout>
}

export class PythonWorkerError extends Error {
  constructor(
    message: string,
    public readonly errorType = 'WorkerError',
    public readonly traceback?: string,
  ) {
    super(message)
    this.name = 'PythonWorkerError'
  }
}

export class PythonTimeoutError extends Error {
  constructor(public readonly timeoutMs: number) {
    super(`Выполнение остановлено: превышен лимит ${timeoutMs / 1000} с.`)
    this.name = 'PythonTimeoutError'
  }
}

export class WorkerProtocolError extends Error {
  constructor(message = 'Получено повреждённое сообщение от Python worker.') {
    super(message)
    this.name = 'WorkerProtocolError'
  }
}

export type PythonWorkerClientOptions = {
  workerFactory?: () => WorkerLike
  onStatusChange?: (status: EnvironmentStatus, detail?: string) => void
  createRequestId?: () => string
}

/** Surface of the client that consumers (and their test doubles) depend on. */
export type ExerciseWorkerApi = Pick<
  PythonWorkerClient,
  'initialize' | 'run' | 'check' | 'restart' | 'dispose'
>

const STATUS_DETAIL: Record<WorkerInitializationStatus, string> = {
  'loading-pyodide': ENVIRONMENT_DETAIL.loadingPython,
  'loading-numpy': ENVIRONMENT_DETAIL.loadingNumpy,
  ready: ENVIRONMENT_DETAIL.ready,
}

export class PythonWorkerClient {
  private worker: WorkerLike
  private readonly pending = new Map<string, PendingRequest>()
  private initializationPromise: Promise<void> | undefined
  private ready = false
  private disposed = false

  private readonly workerFactory: () => WorkerLike
  private readonly onStatusChange: (status: EnvironmentStatus, detail?: string) => void
  private readonly createRequestId: () => string

  constructor(options: PythonWorkerClientOptions = {}) {
    this.workerFactory = options.workerFactory ?? (() => new Worker(
      new URL('./python.worker.ts', import.meta.url),
      { type: 'module', name: 'python-exercise-runtime' },
    ))
    this.onStatusChange = options.onStatusChange ?? (() => undefined)
    this.createRequestId = options.createRequestId ?? defaultRequestId
    this.worker = this.createWorker()
  }

  initialize(): Promise<void> {
    if (this.disposed) return Promise.reject(new PythonWorkerError('Python worker уже остановлен.'))
    if (this.ready) return Promise.resolve()
    if (this.initializationPromise) return this.initializationPromise

    this.onStatusChange('loading', ENVIRONMENT_DETAIL.loadingPython)
    this.initializationPromise = this.send<void>(
      { requestId: this.createRequestId(), type: 'initialize' },
      PYODIDE_INITIALIZATION_TIMEOUT_MS,
    ).then(() => {
      this.ready = true
      this.onStatusChange('ready', ENVIRONMENT_DETAIL.ready)
    }).catch((error: unknown) => {
      this.onStatusChange('error', toError(error).message)
      throw error
    }).finally(() => {
      this.initializationPromise = undefined
    })
    return this.initializationPromise
  }

  async run(code: string, timeoutMs = DEFAULT_EXECUTION_TIMEOUT_MS): Promise<ExerciseRunResult> {
    validateCode(code)
    await this.initialize()
    return this.send<ExerciseRunResult>(
      { requestId: this.createRequestId(), type: 'run', code, timeoutMs },
      timeoutMs,
    )
  }

  async check(options: {
    code: string
    entryPoint?: string
    tests: PythonExerciseTest[]
    timeoutMs?: number
  }): Promise<ExerciseCheckResult> {
    validateCode(options.code)
    if (options.tests.length > MAX_TESTS) {
      throw new RangeError(TOO_MANY_TESTS_MESSAGE)
    }
    await this.initialize()
    const timeoutMs = options.timeoutMs ?? DEFAULT_EXECUTION_TIMEOUT_MS
    return this.send<ExerciseCheckResult>(
      {
        requestId: this.createRequestId(),
        type: 'check',
        code: options.code,
        entryPoint: options.entryPoint,
        tests: options.tests,
        timeoutMs,
      },
      timeoutMs,
    )
  }

  restart(): Promise<void> {
    if (this.disposed) return Promise.reject(new PythonWorkerError('Python worker уже остановлен.'))
    this.replaceWorker(new PythonWorkerError('Python worker перезапущен.'))
    return this.initialize()
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.worker.terminate()
    this.rejectAll(new PythonWorkerError('Python worker остановлен.'))
    this.initializationPromise = undefined
    this.ready = false
  }

  private createWorker(): WorkerLike {
    const worker = this.workerFactory()
    worker.onmessage = (event) => this.handleMessage(event.data)
    worker.onerror = (event) => {
      event.preventDefault?.()
      this.handleCrash(new PythonWorkerError(event.message || 'Python worker аварийно завершился.'))
    }
    return worker
  }

  private send<T>(request: WorkerRequest, timeoutMs: number): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        const pending = this.pending.get(request.requestId)
        if (!pending) return
        this.pending.delete(request.requestId)
        const error = new PythonTimeoutError(timeoutMs)
        pending.reject(error)
        this.replaceWorker(error)
        void this.initialize().catch(() => undefined)
      }, timeoutMs)

      this.pending.set(request.requestId, {
        resolve: resolve as (value: unknown) => void,
        reject,
        timer,
      })
      this.worker.postMessage(request)
    })
  }

  private handleMessage(value: unknown): void {
    if (!isWorkerResponse(value)) {
      this.handleCrash(new WorkerProtocolError())
      return
    }

    if (value.type === 'status') {
      this.onStatusChange(value.status === 'ready' ? 'ready' : 'loading', STATUS_DETAIL[value.status])
      return
    }

    const pending = this.pending.get(value.requestId)
    if (!pending) return
    clearTimeout(pending.timer)
    this.pending.delete(value.requestId)

    if (value.type === 'error') {
      pending.reject(new PythonWorkerError(value.error.message, value.error.type, value.error.traceback))
      return
    }
    if (value.type === 'ready') {
      pending.resolve(undefined)
      return
    }
    pending.resolve(value.payload)
  }

  private handleCrash(error: Error): void {
    if (this.disposed) return
    this.onStatusChange('error', error.message)
    this.replaceWorker(error)
    void this.initialize().catch(() => undefined)
  }

  private replaceWorker(reason: Error): void {
    this.worker.terminate()
    this.rejectAll(reason)
    this.initializationPromise = undefined
    this.ready = false
    if (!this.disposed) this.worker = this.createWorker()
  }

  private rejectAll(error: Error): void {
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timer)
      pending.reject(error)
    }
    this.pending.clear()
  }
}

function validateCode(code: string): void {
  if (code.length > MAX_CODE_LENGTH) {
    throw new RangeError(CODE_TOO_LONG_MESSAGE)
  }
}

function defaultRequestId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function toError(value: unknown): Error {
  return value instanceof Error ? value : new Error(String(value))
}

export type { WorkerResponse }
