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

export type LabPlaneItem = {
  type: 'arrow' | 'point'
  x: number
  y: number
  label: string
}

/** Прямая y = a + b·x поверх точек (например, подогнанная регрессия). */
export type LabPlaneLine = {
  a: number
  b: number
  label: string
}

/** Рисунок, который код лаборатории попросил через vectors(), points() или bars(). */
export type LabFigure =
  | { kind: 'plane'; title: string; items: LabPlaneItem[]; lines?: LabPlaneLine[] }
  | { kind: 'bars'; title: string; labels: string[]; values: (number | null)[] }

export type ExerciseRunResult = {
  durationMs: number
  stdout: string
  stderr: string
  error?: PythonExecutionError
  figures?: LabFigure[]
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
