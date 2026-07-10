export type PythonExerciseTest = {
  id: string
  title: string
  code: string
  visible: boolean
}

export type ExerciseDifficulty = 'easy' | 'medium' | 'hard'

export type PythonExerciseExample = {
  input: string
  output: string
}

export type PythonExercise = {
  id: string
  title: string
  description: string
  difficulty: ExerciseDifficulty
  tags: string[]
  blurb: string
  signature: string
  examples?: PythonExerciseExample[]
  instructions?: string[]
  starterCode: string
  solutionEntryPoint?: string
  timeoutMs?: number
  publicTests: PythonExerciseTest[]
  hiddenTests?: PythonExerciseTest[]
}

export type PythonExecutionError = {
  type: string
  message: string
  traceback?: string
}

export type ExerciseRunResult = {
  durationMs: number
  stdout: string
  stderr: string
  error?: PythonExecutionError
}

export type ExerciseTestResult = {
  id: string
  title: string
  visible: boolean
  passed: boolean
  message?: string
  expected?: string
  actual?: string
  traceback?: string
}

export type ExerciseCheckResult = ExerciseRunResult & {
  passed: boolean
  tests: ExerciseTestResult[]
}

export type ExerciseCompletion = {
  passed: boolean
  checkedAt: string
}

export type EnvironmentStatus = 'idle' | 'loading' | 'ready' | 'error'

export type OperationStatus =
  | 'idle'
  | 'running'
  | 'checking'
  | 'completed'
  | 'timed-out'
  | 'error'
