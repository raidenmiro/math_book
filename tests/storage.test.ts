import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  exerciseCodeKey,
  loadExerciseCode,
  loadExerciseCompletion,
  resetExerciseStorage,
  saveExerciseCode,
  saveExerciseCompletion,
} from '../docs/.vitepress/theme/features/python-exercises/storage'
import { MAX_CODE_LENGTH } from '../docs/.vitepress/theme/features/python-exercises/constants'

describe('exercise local progress', () => {
  beforeEach(() => localStorage.clear())

  it('saves and restores code by exercise id', () => {
    expect(saveExerciseCode(localStorage, 'normalize-array', 'answer = 42')).toBe(true)
    expect(loadExerciseCode(localStorage, 'normalize-array', 'starter')).toBe('answer = 42')
    expect(loadExerciseCode(localStorage, 'another', 'starter')).toBe('starter')
  })

  it('falls back for damaged or oversized data', () => {
    localStorage.setItem(exerciseCodeKey('large'), 'x'.repeat(MAX_CODE_LENGTH + 1))
    expect(loadExerciseCode(localStorage, 'large', 'starter')).toBe('starter')
    expect(saveExerciseCode(localStorage, 'large', 'x'.repeat(MAX_CODE_LENGTH + 1))).toBe(false)
  })

  it('stores completion separately and resets both values', () => {
    saveExerciseCode(localStorage, 'task', 'code')
    saveExerciseCompletion(localStorage, 'task', { passed: true, checkedAt: '2026-07-10T00:00:00Z' })
    expect(loadExerciseCompletion(localStorage, 'task')?.passed).toBe(true)
    resetExerciseStorage(localStorage, 'task')
    expect(loadExerciseCode(localStorage, 'task', 'starter')).toBe('starter')
    expect(loadExerciseCompletion(localStorage, 'task')).toBeUndefined()
  })

  it('survives unavailable storage', () => {
    const brokenStorage = {
      getItem: vi.fn(() => { throw new Error('denied') }),
      setItem: vi.fn(() => { throw new Error('denied') }),
      removeItem: vi.fn(() => { throw new Error('denied') }),
    }
    expect(loadExerciseCode(brokenStorage, 'task', 'starter')).toBe('starter')
    expect(saveExerciseCode(brokenStorage, 'task', 'code')).toBe(false)
    expect(() => resetExerciseStorage(brokenStorage, 'task')).not.toThrow()
  })
})
