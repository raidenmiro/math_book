import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { normalizeArrayExercise } from '../docs/.vitepress/theme/features/python-exercises/exercises/normalizeArray'
import { useExerciseSession } from '../docs/.vitepress/theme/features/python-exercises/useExerciseSession'
import { exerciseCodeKey } from '../docs/.vitepress/theme/features/python-exercises/storage'

function mountSession() {
  const mockClient = {
    initialize: vi.fn().mockResolvedValue(undefined),
    run: vi.fn().mockResolvedValue({ durationMs: 1, stdout: '', stderr: '' }),
    check: vi.fn().mockResolvedValue({ passed: true, durationMs: 1, stdout: '', stderr: '', tests: [] }),
    restart: vi.fn().mockResolvedValue(undefined),
    dispose: vi.fn(),
  }
  let session!: ReturnType<typeof useExerciseSession>
  const Harness = defineComponent({
    setup() {
      session = useExerciseSession(normalizeArrayExercise, {
        storage: localStorage,
        createClient: () => mockClient,
      })
      return () => h('div', session.code.value)
    },
  })
  const wrapper = mount(Harness)
  return { wrapper, session, mockClient }
}

describe('exercise session', () => {
  beforeEach(() => localStorage.clear())

  it('restores a draft and resets the editor to starter code', async () => {
    localStorage.setItem(exerciseCodeKey(normalizeArrayExercise.id), 'def normalize_array(x):\n    return x')
    const { wrapper, session } = mountSession()
    await flushPromises()
    expect(session.code.value).toContain('return x')

    session.reset()
    expect(session.code.value).toBe(normalizeArrayExercise.starterCode)
    expect(localStorage.getItem(exerciseCodeKey(normalizeArrayExercise.id))).toBeNull()
    wrapper.unmount()
  })

  it('debounces automatic draft saving', async () => {
    vi.useFakeTimers()
    const { wrapper, session } = mountSession()
    await flushPromises()
    session.code.value = 'first'
    session.code.value = 'second'
    expect(localStorage.getItem(exerciseCodeKey(normalizeArrayExercise.id))).toBeNull()
    await vi.advanceTimersByTimeAsync(400)
    expect(localStorage.getItem(exerciseCodeKey(normalizeArrayExercise.id))).toBe('second')
    wrapper.unmount()
    vi.useRealTimers()
  })
})
