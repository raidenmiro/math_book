import { MAX_CODE_LENGTH } from './constants'
import type { ExerciseCompletion } from './types'

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const exerciseCodeKey = (exerciseId: string) => `python-exercise:${exerciseId}`
export const exerciseStatusKey = (exerciseId: string) => `python-exercise-status:${exerciseId}`

export function loadExerciseCode(
  storage: StorageLike | undefined,
  exerciseId: string,
  starterCode: string,
): string {
  if (!storage) return starterCode
  try {
    const stored = storage.getItem(exerciseCodeKey(exerciseId))
    return stored !== null && stored.length <= MAX_CODE_LENGTH ? stored : starterCode
  } catch {
    return starterCode
  }
}

export function saveExerciseCode(
  storage: StorageLike | undefined,
  exerciseId: string,
  code: string,
): boolean {
  if (!storage || code.length > MAX_CODE_LENGTH) return false
  try {
    storage.setItem(exerciseCodeKey(exerciseId), code)
    return true
  } catch {
    return false
  }
}

export function loadExerciseCompletion(
  storage: StorageLike | undefined,
  exerciseId: string,
): ExerciseCompletion | undefined {
  if (!storage) return undefined
  try {
    const value: unknown = JSON.parse(storage.getItem(exerciseStatusKey(exerciseId)) ?? 'null')
    if (
      typeof value === 'object' &&
      value !== null &&
      'passed' in value &&
      'checkedAt' in value &&
      typeof value.passed === 'boolean' &&
      typeof value.checkedAt === 'string'
    ) {
      return { passed: value.passed, checkedAt: value.checkedAt }
    }
  } catch {
    // Corrupted or unavailable client storage must not break an exercise.
  }
  return undefined
}

export function saveExerciseCompletion(
  storage: StorageLike | undefined,
  exerciseId: string,
  completion: ExerciseCompletion,
): boolean {
  if (!storage) return false
  try {
    storage.setItem(exerciseStatusKey(exerciseId), JSON.stringify(completion))
    return true
  } catch {
    return false
  }
}

export function resetExerciseStorage(storage: StorageLike | undefined, exerciseId: string): void {
  if (!storage) return
  try {
    storage.removeItem(exerciseCodeKey(exerciseId))
    storage.removeItem(exerciseStatusKey(exerciseId))
  } catch {
    // Reset still updates in-memory state when storage is unavailable.
  }
}
