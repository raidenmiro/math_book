import type { PythonExercise } from '../types'

export const blendTastesExercise: PythonExercise = {
  id: 'blend-tastes',
  title: 'Общий вкус группы',
  description:
    'Друзья собираются на совместную вечеринку, и рекомендателю нужен один профиль на всю компанию. У каждого — свой вектор часов по жанрам (строка матрицы profiles формы n×d), а weights задаёт, чей вкус учитывать сильнее. Реализуйте blend(profiles, weights) — взвешенную линейную комбинацию профилей: сумму строк, где каждая умножена на свой вес.',
  difficulty: 'easy',
  tags: ['NumPy', 'Линал'],
  blurb: 'Взвешенная линейная комбинация профилей группы.',
  signature: 'blend(profiles, weights) → ndarray',
  examples: [
    {
      input: 'profiles = [[40, 5, 0], [0, 2, 30]]\nweights  = [1, 2]',
      output: '[40.,  9., 60.]',
    },
  ],
  instructions: [
    'profiles — двумерный массив формы (n, d), weights — одномерный формы (n,).',
    'Верните вектор формы (d,): сумму по слушателям weights[i] * profiles[i].',
    'Результат — numpy.ndarray.',
    'Не изменяйте входные массивы.',
  ],
  starterCode: `import numpy as np

def blend(profiles, weights):
    # Линейная комбинация строк: weights[0]*profiles[0] + weights[1]*profiles[1] + ...
    # Одна операция NumPy делает это без цикла.
    # Напишите решение
    pass
`,
  solutionEntryPoint: 'blend',
  timeoutMs: 5_000,
  publicTests: [
    {
      id: 'known-combination',
      title: 'Известная комбинация',
      visible: true,
      code: `profiles = np.array([
    [40.0, 5.0, 0.0],
    [0.0, 2.0, 30.0],
])
weights = np.array([1.0, 2.0])
expected = np.array([40.0, 9.0, 60.0])
assert_allclose(blend(profiles, weights), expected)`,
    },
    {
      id: 'result-shape',
      title: 'Форма результата — (d,)',
      visible: true,
      code: `profiles = np.array([[1.0, 2.0, 3.0, 4.0], [5.0, 6.0, 7.0, 8.0]])
weights = np.array([0.5, 0.5])
assert_shape(blend(profiles, weights), (4,))`,
    },
    {
      id: 'return-type',
      title: 'Результат — numpy.ndarray',
      visible: true,
      code: `profiles = np.array([[1.0, 0.0], [0.0, 1.0]])
weights = np.array([2.0, 3.0])
assert_type(blend(profiles, weights), np.ndarray)`,
    },
  ],
  hiddenTests: [
    {
      id: 'reference-matmul',
      title: 'Сверка с weights @ profiles',
      visible: false,
      code: `rng = np.random.default_rng(3)
profiles = rng.normal(size=(6, 4))
weights = rng.normal(size=6)
assert_allclose(blend(profiles, weights), weights @ profiles)`,
    },
    {
      id: 'single-profile',
      title: 'Один слушатель',
      visible: false,
      code: `profiles = np.array([[40.0, 5.0, 0.0]])
weights = np.array([3.0])
assert_allclose(blend(profiles, weights), np.array([120.0, 15.0, 0.0]))`,
    },
    {
      id: 'zero-weights',
      title: 'Нулевые веса — нулевой вектор',
      visible: false,
      code: `profiles = np.array([[40.0, 5.0, 0.0], [0.0, 2.0, 30.0]])
weights = np.array([0.0, 0.0])
assert_allclose(blend(profiles, weights), np.zeros(3))`,
    },
    {
      id: 'negative-weights',
      title: 'Отрицательные веса',
      visible: false,
      code: `profiles = np.array([[2.0, 4.0], [1.0, 1.0]])
weights = np.array([1.0, -2.0])
assert_allclose(blend(profiles, weights), np.array([0.0, 2.0]))`,
    },
    {
      id: 'no-input-mutation',
      title: 'Входы не изменяются',
      visible: false,
      code: `profiles = np.array([[40.0, 5.0, 0.0], [0.0, 2.0, 30.0]])
weights = np.array([1.0, 2.0])
before_p = profiles.copy()
before_w = weights.copy()
blend(profiles, weights)
assert_not_mutated(before_p, profiles)
assert_not_mutated(before_w, weights)`,
    },
  ],
}
