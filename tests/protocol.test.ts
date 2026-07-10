import { describe, expect, it } from 'vitest'
import { isWorkerRequest, isWorkerResponse } from '../docs/.vitepress/theme/features/python-exercises/protocol'

describe('worker protocol validation', () => {
  it('accepts typed requests and rejects damaged messages', () => {
    expect(isWorkerRequest({ requestId: 'a', type: 'run', code: 'print(1)', timeoutMs: 5_000 })).toBe(true)
    expect(isWorkerRequest({ requestId: 'a', type: 'run', code: 123, timeoutMs: 5_000 })).toBe(false)
    expect(isWorkerRequest({ type: 'initialize' })).toBe(false)
  })

  it('validates structured run and check responses', () => {
    expect(isWorkerResponse({
      requestId: 'run-1',
      type: 'run-result',
      payload: { durationMs: 1, stdout: 'ok', stderr: '' },
    })).toBe(true)
    expect(isWorkerResponse({
      requestId: 'check-1',
      type: 'check-result',
      payload: {
        passed: true,
        durationMs: 2,
        stdout: '',
        stderr: '',
        tests: [{ id: 'one', title: 'Test', visible: true, passed: true }],
      },
    })).toBe(true)
    expect(isWorkerResponse({ requestId: 'bad', type: 'check-result', payload: '[object Object]' })).toBe(false)
  })
})
