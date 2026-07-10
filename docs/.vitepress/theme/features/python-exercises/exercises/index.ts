import { normalizeArrayExercise } from './normalizeArray'
import { nearestListenerExercise } from './nearestListener'
import { blendTastesExercise } from './blendTastes'
import { agreementMatrixExercise } from './agreementMatrix'
import { cosineMatrixExercise } from './cosineMatrix'
import type { PythonExercise } from '../types'

// Порядок определяет нумерацию в каталоге и навигацию «‹ ›» на странице задачи.
export const exerciseList: PythonExercise[] = [
  normalizeArrayExercise,
  nearestListenerExercise,
  blendTastesExercise,
  agreementMatrixExercise,
  cosineMatrixExercise,
]

export function getExercise(exerciseId: string): PythonExercise | undefined {
  return exerciseList.find((exercise) => exercise.id === exerciseId)
}

export function getExerciseIndex(exerciseId: string): number {
  return exerciseList.findIndex((exercise) => exercise.id === exerciseId)
}

export function exercisePath(exerciseId: string): string {
  return `/practice/${exerciseId}`
}
