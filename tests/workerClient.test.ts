import { describe, expect, it, vi } from 'vitest'
import type { WorkerRequest, WorkerResponse } from '../docs/.vitepress/theme/features/python-exercises/protocol'
import {
  PythonTimeoutError,
  PythonWorkerClient,
  WorkerProtocolError,
  type WorkerLike,
} from '../docs/.vitepress/theme/features/python-exercises/workerClient'

class FakeWorker implements WorkerLike {
  onmessage: ((event: MessageEvent<unknown>) => void) | null = null
  onerror: ((event: ErrorEvent) => void) | null = null
  messages: WorkerRequest[] = []
  terminate = vi.fn()

  postMessage(message: WorkerRequest): void {
    this.messages.push(message)
  }

  emit(message: WorkerResponse | unknown): void {
    this.onmessage?.({ data: message } as MessageEvent<unknown>)
  }
}

function createHarness() {
  const workers: FakeWorker[] = []
  let id = 0
  const client = new PythonWorkerClient({
    workerFactory: () => {
      const worker = new FakeWorker()
      workers.push(worker)
      return worker
    },
    createRequestId: () => `request-${++id}`,
  })
  return { client, workers }
}

async function finishInitialization(client: PythonWorkerClient, worker: FakeWorker): Promise<void> {
  const promise = client.initialize()
  const request = worker.messages.at(-1)!
  worker.emit({ requestId: request.requestId, type: 'ready' })
  await promise
}

describe('PythonWorkerClient', () => {
  it('matches responses by requestId and ignores unrelated responses', async () => {
    const { client, workers } = createHarness()
    await finishInitialization(client, workers[0])

    const runPromise = client.run('print(1)')
    await Promise.resolve()
    const runRequest = workers[0].messages.at(-1)!
    expect(runRequest.type).toBe('run')
    workers[0].emit({
      requestId: 'another-request',
      type: 'run-result',
      payload: { durationMs: 0, stdout: 'wrong', stderr: '' },
    })
    workers[0].emit({
      requestId: runRequest.requestId,
      type: 'run-result',
      payload: { durationMs: 1, stdout: '1', stderr: '' },
    })

    await expect(runPromise).resolves.toMatchObject({ stdout: '1' })
    client.dispose()
  })

  it('terminates and recreates the worker after a timeout', async () => {
    vi.useFakeTimers()
    const { client, workers } = createHarness()
    await finishInitialization(client, workers[0])
    const runPromise = client.run('while True: pass', 50)
    await Promise.resolve()

    const rejection = expect(runPromise).rejects.toBeInstanceOf(PythonTimeoutError)
    await vi.advanceTimersByTimeAsync(50)
    await rejection
    expect(workers[0].terminate).toHaveBeenCalled()
    expect(workers).toHaveLength(2)
    expect(workers[1].messages[0]?.type).toBe('initialize')
    client.dispose()
    vi.useRealTimers()
  })

  it('rejects damaged worker messages and starts a clean worker', async () => {
    const { client, workers } = createHarness()
    const promise = client.initialize()
    workers[0].emit({ nonsense: true })
    await expect(promise).rejects.toBeInstanceOf(WorkerProtocolError)
    expect(workers).toHaveLength(2)
    client.dispose()
  })
})
