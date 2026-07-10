import type { PythonExercise } from '../types'

export const agreementMatrixExercise: PythonExercise = {
  id: 'agreement-matrix',
  title: 'Матрица согласия',
  description:
    'Чтобы сравнить всех слушателей сразу, посчитаем скалярное произведение каждой пары профилей — «сколько согласия» между их вкусами. Реализуйте agreement_matrix(listeners): для матрицы listeners формы (n, d) верните матрицу (n, n), где элемент [i, j] равен скалярному произведению строк i и j. Это одно матричное умножение.',
  difficulty: 'medium',
  tags: ['NumPy', 'Линал'],
  blurb: 'Скалярные произведения всех пар профилей одной операцией.',
  signature: 'agreement_matrix(listeners) → ndarray',
  examples: [
    {
      input: 'listeners = [[1, 0],\n             [0, 2],\n             [3, 4]]',
      output: '[[ 1.,  0.,  3.],\n [ 0.,  4.,  8.],\n [ 3.,  8., 25.]]',
    },
  ],
  instructions: [
    'listeners — двумерный массив формы (n, d).',
    'Верните массив формы (n, n): элемент [i, j] = listeners[i] · listeners[j].',
    'Матрица получается симметричной; на диагонали — квадраты длин.',
    'Не изменяйте входной массив.',
  ],
  starterCode: `import numpy as np

def agreement_matrix(listeners):
    # Скалярное произведение всех пар строк — это listeners @ listeners.T
    # Напишите решение
    pass
`,
  solutionEntryPoint: 'agreement_matrix',
  timeoutMs: 5_000,
  publicTests: [
    {
      id: 'known-values',
      title: 'Известные значения',
      visible: true,
      code: `listeners = np.array([
    [1.0, 0.0],
    [0.0, 2.0],
    [3.0, 4.0],
])
expected = listeners @ listeners.T
assert_allclose(agreement_matrix(listeners), expected)`,
    },
    {
      id: 'result-shape',
      title: 'Форма результата — (n, n)',
      visible: true,
      code: `listeners = np.array([
    [40.0, 5.0, 0.0],
    [0.0, 2.0, 30.0],
    [80.0, 10.0, 0.0],
    [5.0, 0.0, 25.0],
])
assert_shape(agreement_matrix(listeners), (4, 4))`,
    },
    {
      id: 'symmetry',
      title: 'Матрица симметрична',
      visible: true,
      code: `rng = np.random.default_rng(11)
listeners = rng.normal(size=(5, 3))
actual = agreement_matrix(listeners)
assert_allclose(actual, actual.T)`,
    },
  ],
  hiddenTests: [
    {
      id: 'diagonal-squared-norms',
      title: 'Диагональ — квадраты длин',
      visible: false,
      code: `rng = np.random.default_rng(2)
listeners = rng.normal(size=(6, 4))
actual = agreement_matrix(listeners)
expected_diag = np.sum(listeners ** 2, axis=1)
assert_allclose(np.diag(actual), expected_diag)`,
    },
    {
      id: 'reference-matmul',
      title: 'Сверка с listeners @ listeners.T',
      visible: false,
      code: `rng = np.random.default_rng(99)
listeners = rng.normal(size=(9, 7))
assert_allclose(agreement_matrix(listeners), listeners @ listeners.T)`,
    },
    {
      id: 'single-row',
      title: 'Одна строка',
      visible: false,
      code: `listeners = np.array([[3.0, 4.0]])
assert_allclose(agreement_matrix(listeners), np.array([[25.0]]))`,
    },
    {
      id: 'return-type',
      title: 'Результат — numpy.ndarray',
      visible: false,
      code: `listeners = np.array([[1.0, 2.0], [3.0, 4.0]])
assert_type(agreement_matrix(listeners), np.ndarray)`,
    },
    {
      id: 'no-input-mutation',
      title: 'Вход не изменяется',
      visible: false,
      code: `listeners = np.array([[40.0, 5.0, 0.0], [0.0, 2.0, 30.0]])
before = listeners.copy()
agreement_matrix(listeners)
assert_not_mutated(before, listeners)`,
    },
  ],
}
