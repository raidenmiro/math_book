import type { PythonExercise } from '../types'

export const nearestListenerExercise: PythonExercise = {
  id: 'nearest-listener',
  title: 'Ближайший слушатель',
  description:
    'Сервис хранит слушателей как строки матрицы listeners (n×d): по одному числу на жанр — часы за месяц. Реализуйте nearest_listener(listeners, query), которая возвращает индекс строки, ближайшей к профилю query по евклидову расстоянию. Это первый шаг рекомендателя: «на кого ты больше всего похож».',
  difficulty: 'medium',
  tags: ['NumPy', 'Линал', 'Рекомендатели'],
  blurb: 'Индекс строки, ближайшей к запросу по евклидову расстоянию.',
  signature: 'nearest_listener(listeners, query) → int',
  examples: [
    {
      input: 'listeners = [[1, 2], [10, 10], [2, 3]]\nquery     = [2, 2]',
      output: '0    # ничья с индексом 2 → берём меньший',
    },
  ],
  instructions: [
    'listeners — двумерный NumPy-массив формы (n, d), query — одномерный формы (d,).',
    'Расстояние — евклидово: корень из суммы квадратов разностей по жанрам.',
    'Верните индекс (целое число) ближайшей строки. При равенстве расстояний — наименьший индекс.',
    'Не изменяйте входные массивы.',
  ],
  starterCode: `import numpy as np

def nearest_listener(listeners, query):
    # Подсказка: listeners - query вычитает query из каждой строки,
    # np.linalg.norm(..., axis=1) даёт длину каждой разности.
    # Напишите решение
    pass
`,
  solutionEntryPoint: 'nearest_listener',
  timeoutMs: 5_000,
  publicTests: [
    {
      id: 'explicit-nearest',
      title: 'Ближайший из трёх слушателей',
      visible: true,
      code: `listeners = np.array([
    [40.0, 5.0, 0.0],
    [0.0, 2.0, 30.0],
    [80.0, 10.0, 0.0],
])
query = np.array([38.0, 6.0, 1.0])
assert_scalar_equal(nearest_listener(listeners, query), 0)`,
    },
    {
      id: 'return-type-int',
      title: 'Результат — целочисленный индекс',
      visible: true,
      code: `listeners = np.array([[1.0, 0.0], [0.0, 1.0]])
query = np.array([0.9, 0.1])
actual = nearest_listener(listeners, query)
assert_scalar_equal(int(actual), 0)`,
    },
    {
      id: 'exact-row',
      title: 'query совпадает со строкой',
      visible: true,
      code: `listeners = np.array([
    [40.0, 5.0, 0.0],
    [0.0, 2.0, 30.0],
    [5.0, 0.0, 25.0],
])
query = np.array([0.0, 2.0, 30.0])
assert_scalar_equal(nearest_listener(listeners, query), 1)`,
    },
  ],
  hiddenTests: [
    {
      id: 'reference-argmin',
      title: 'Сверка с argmin по расстояниям',
      visible: false,
      code: `rng = np.random.default_rng(7)
listeners = rng.normal(size=(12, 5))
query = rng.normal(size=5)
expected = int(np.argmin(np.linalg.norm(listeners - query, axis=1)))
assert_scalar_equal(int(nearest_listener(listeners, query)), expected)`,
    },
    {
      id: 'tie-smallest-index',
      title: 'Ничья — наименьший индекс',
      visible: false,
      code: `listeners = np.array([
    [1.0, 0.0],
    [-1.0, 0.0],
    [0.0, 1.0],
])
query = np.array([0.0, 0.0])
assert_scalar_equal(int(nearest_listener(listeners, query)), 0)`,
    },
    {
      id: 'single-row',
      title: 'Одна строка',
      visible: false,
      code: `listeners = np.array([[3.0, 4.0]])
query = np.array([100.0, -100.0])
assert_scalar_equal(int(nearest_listener(listeners, query)), 0)`,
    },
    {
      id: 'high-dim',
      title: 'Многомерные профили',
      visible: false,
      code: `rng = np.random.default_rng(21)
listeners = rng.normal(size=(30, 64))
query = listeners[17] + 1e-3
assert_scalar_equal(int(nearest_listener(listeners, query)), 17)`,
    },
    {
      id: 'no-input-mutation',
      title: 'Входы не изменяются',
      visible: false,
      code: `listeners = np.array([[40.0, 5.0, 0.0], [0.0, 2.0, 30.0]])
query = np.array([1.0, 1.0, 1.0])
before_l = listeners.copy()
before_q = query.copy()
nearest_listener(listeners, query)
assert_not_mutated(before_l, listeners)
assert_not_mutated(before_q, query)`,
    },
  ],
}
