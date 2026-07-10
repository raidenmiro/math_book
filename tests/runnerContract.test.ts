import { describe, expect, it } from 'vitest'
import runnerSource from '../docs/.vitepress/theme/features/python-exercises/exerciseRunner.py?raw'
import { normalizeArrayExercise } from '../docs/.vitepress/theme/features/python-exercises/exercises/normalizeArray'

describe('NumPy runner contract', () => {
  it('uses NumPy-native comparison rules including NaN tolerance', () => {
    expect(runnerSource).toContain('_np.array_equal(actual, expected, equal_nan=equal_nan)')
    expect(runnerSource).toContain('_np.allclose(actual, expected, rtol=rtol, atol=atol, equal_nan=equal_nan)')
    expect(runnerSource).toContain('def assert_shape')
    expect(runnerSource).toContain('def assert_type')
    expect(runnerSource).toContain('def assert_dtype')
  })

  it('checks input mutation with NaN-aware array equality', () => {
    expect(runnerSource).toContain('def assert_not_mutated')
    expect(runnerSource).toContain('_np.array_equal(before, after, equal_nan=True)')
    expect(normalizeArrayExercise.hiddenTests?.some((test) => test.code.includes('assert_not_mutated'))).toBe(true)
  })

  it('covers required demo edge cases and floating-point tolerance', () => {
    const hiddenCode = normalizeArrayExercise.hiddenTests?.map((test) => test.code).join('\n') ?? ''
    expect(hiddenCode).toContain('[-9.0, -4.0, -1.0, -7.0]')
    expect(hiddenCode).toContain('[5.0, 5.0, 5.0, 5.0]')
    expect(hiddenCode).toContain('[42.0]')
    expect(hiddenCode).toContain('rtol=1e-7')
    expect(hiddenCode).toContain('equal_nan=True')
  })
})
