import type { PythonExercise } from '../types'

export const cosineMatrixExercise: PythonExercise = {
  id: 'cosine-matrix',
  title: 'Матрица косинусного сходства',
  description:
    'Скалярное произведение смешивает угол и длину: слушатель, который просто слушает вдвое больше, кажется «сильнее согласным». Уберём длину — оставим чистое направление. Реализуйте cosine_matrix(listeners): для матрицы (n, d) верните матрицу (n, n) косинусных сходств между всеми парами строк. Это финальный шаг рекомендателя — сравнение по вкусу, а не по объёму прослушанного.',
  difficulty: 'hard',
  tags: ['NumPy', 'Линал', 'Рекомендатели'],
  blurb: 'Попарные косинусные сходства строк матрицы.',
  signature: 'cosine_matrix(listeners) → ndarray',
  examples: [
    {
      input: 'listeners = [[1, 0],\n             [0, 1],\n             [1, 1]]',
      output: '[[1.    , 0.    , 0.7071],\n [0.    , 1.    , 0.7071],\n [0.7071, 0.7071, 1.    ]]',
    },
  ],
  instructions: [
    'listeners — двумерный массив формы (n, d), все строки ненулевые.',
    'Верните массив (n, n): элемент [i, j] = cos-сходство строк i и j.',
    'Приём: нормируйте строки на их длину, затем перемножьте матрицу на её транспонированную.',
    'На диагонали должны быть единицы; пропорциональные строки дают сходство 1.',
    'Не изменяйте входной массив.',
  ],
  starterCode: `import numpy as np

def cosine_matrix(listeners):
    # 1) длины строк: np.linalg.norm(listeners, axis=1, keepdims=True)
    #    keepdims=True сохраняет форму (n, 1), чтобы деление шло построчно
    # 2) единичные строки, затем units @ units.T
    # Напишите решение
    pass
`,
  solutionEntryPoint: 'cosine_matrix',
  timeoutMs: 5_000,
  publicTests: [
    {
      id: 'diagonal-ones',
      title: 'Диагональ — единицы',
      visible: true,
      code: `listeners = np.array([
    [40.0, 5.0, 0.0],
    [0.0, 2.0, 30.0],
    [80.0, 10.0, 0.0],
])
actual = cosine_matrix(listeners)
assert_allclose(np.diag(actual), np.ones(3), atol=1e-9)`,
    },
    {
      id: 'proportional-rows',
      title: 'Пропорциональные вкусы — сходство 1',
      visible: true,
      code: `# boris слушает то же, что anna, но вдвое больше
listeners = np.array([
    [40.0, 5.0, 0.0],
    [80.0, 10.0, 0.0],
])
actual = cosine_matrix(listeners)
assert_allclose(actual[0, 1], 1.0, atol=1e-9)`,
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
assert_shape(cosine_matrix(listeners), (4, 4))`,
    },
  ],
  hiddenTests: [
    {
      id: 'reference-formula',
      title: 'Сверка с нормировкой + матумножением',
      visible: false,
      code: `rng = np.random.default_rng(5)
listeners = np.abs(rng.normal(size=(8, 6))) + 0.1
units = listeners / np.linalg.norm(listeners, axis=1, keepdims=True)
expected = units @ units.T
assert_allclose(cosine_matrix(listeners), expected, atol=1e-9)`,
    },
    {
      id: 'symmetry',
      title: 'Матрица симметрична',
      visible: false,
      code: `rng = np.random.default_rng(31)
listeners = rng.normal(size=(7, 4))
actual = cosine_matrix(listeners)
assert_allclose(actual, actual.T, atol=1e-9)`,
    },
    {
      id: 'value-range',
      title: 'Значения в диапазоне [-1, 1]',
      visible: false,
      code: `rng = np.random.default_rng(44)
listeners = rng.normal(size=(10, 5))
actual = cosine_matrix(listeners)
assert_scalar_equal(bool(np.all(actual <= 1.0 + 1e-9)), True)
assert_scalar_equal(bool(np.all(actual >= -1.0 - 1e-9)), True)`,
    },
    {
      id: 'orthogonal-rows',
      title: 'Ортогональные вкусы — сходство 0',
      visible: false,
      code: `listeners = np.array([
    [50.0, 0.0, 0.0],
    [0.0, 0.0, 20.0],
])
actual = cosine_matrix(listeners)
assert_allclose(actual[0, 1], 0.0, atol=1e-9)`,
    },
    {
      id: 'no-input-mutation',
      title: 'Вход не изменяется',
      visible: false,
      code: `listeners = np.array([[40.0, 5.0, 0.0], [0.0, 2.0, 30.0]])
before = listeners.copy()
cosine_matrix(listeners)
assert_not_mutated(before, listeners)`,
    },
  ],
}
