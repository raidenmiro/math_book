import type { PythonExercise } from '../types'

export const normalizeArrayExercise: PythonExercise = {
  id: 'normalize-array',
  title: 'Стандартизация массива NumPy',
  description:
    'Реализуйте функцию normalize_array(x), которая принимает одномерный NumPy-массив и возвращает стандартизированный массив: из каждого элемента вычитается среднее, после чего результат делится на стандартное отклонение. Если стандартное отклонение равно нулю, функция должна вернуть массив нулей той же формы.',
  difficulty: 'easy',
  tags: ['NumPy', 'Статистика'],
  blurb: 'Приведите массив к нулевому среднему и единичному σ.',
  signature: 'normalize_array(x) → ndarray  # z-оценки',
  examples: [
    { input: 'x = [1, 2, 3, 4, 5]', output: '[-1.4142, -0.7071,  0.    ,  0.7071,  1.4142]' },
    { input: 'x = [7, 7, 7]', output: '[0., 0., 0.]' },
  ],
  instructions: [
    'Не изменяйте исходный массив x.',
    'Верните numpy.ndarray той же формы.',
    'Для массива с нулевым стандартным отклонением верните нули.',
  ],
  starterCode: `import numpy as np

def normalize_array(x):
    # Напишите решение
    pass
`,
  solutionEntryPoint: 'normalize_array',
  timeoutMs: 5_000,
  publicTests: [
    {
      id: 'positive-values',
      title: 'Обычный массив положительных чисел',
      visible: true,
      code: `x = np.array([1.0, 2.0, 3.0, 4.0])
expected = (x - x.mean()) / x.std()
actual = normalize_array(x)
assert_allclose(actual, expected, rtol=1e-7, atol=1e-9)`,
    },
    {
      id: 'return-type',
      title: 'Результат — numpy.ndarray',
      visible: true,
      code: `actual = normalize_array(np.array([1.0, 2.0, 3.0]))
assert_type(actual, np.ndarray)`,
    },
    {
      id: 'result-shape',
      title: 'Форма результата сохраняется',
      visible: true,
      code: `x = np.array([2.0, 4.0, 8.0, 16.0, 32.0])
actual = normalize_array(x)
assert_shape(actual, x.shape)`,
    },
  ],
  hiddenTests: [
    {
      id: 'negative-values',
      title: 'Отрицательные значения',
      visible: false,
      code: `x = np.array([-9.0, -4.0, -1.0, -7.0])
expected = (x - x.mean()) / x.std()
assert_allclose(normalize_array(x), expected, rtol=1e-7, atol=1e-9)`,
    },
    {
      id: 'constant-values',
      title: 'Одинаковые элементы',
      visible: false,
      code: `x = np.array([5.0, 5.0, 5.0, 5.0])
assert_array_equal(normalize_array(x), np.zeros_like(x))`,
    },
    {
      id: 'single-value',
      title: 'Один элемент',
      visible: false,
      code: `x = np.array([42.0])
assert_array_equal(normalize_array(x), np.zeros_like(x))`,
    },
    {
      id: 'fractional-values',
      title: 'Дробные значения',
      visible: false,
      code: `x = np.array([0.1, 0.25, 0.9, 1.75])
expected = (x - x.mean()) / x.std()
assert_allclose(normalize_array(x), expected, rtol=1e-7, atol=1e-9)`,
    },
    {
      id: 'no-input-mutation',
      title: 'Входной массив не изменяется',
      visible: false,
      code: `x = np.array([1.0, 3.0, 8.0])
before = x.copy()
normalize_array(x)
assert_not_mutated(before, x)`,
    },
    {
      id: 'numeric-precision',
      title: 'Числовая точность',
      visible: false,
      code: `x = np.array([1e-8, 1.5e-8, 3.7e-8, 9.2e-8], dtype=np.float64)
expected = (x - x.mean()) / x.std()
actual = normalize_array(x)
assert_allclose(actual, expected, rtol=1e-7, atol=1e-10, equal_nan=True)`,
    },
  ],
}
