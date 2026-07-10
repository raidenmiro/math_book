import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ExecutionOutput from '../docs/.vitepress/theme/features/python-exercises/components/ExecutionOutput.vue'
import TestResults from '../docs/.vitepress/theme/features/python-exercises/components/TestResults.vue'

describe('exercise result panels', () => {
  it('renders successful and failed public tests with textual status', () => {
    const wrapper = mount(TestResults, {
      props: {
        result: {
          passed: false,
          durationMs: 12,
          stdout: '',
          stderr: '',
          tests: [
            { id: 'ok', title: 'Форма', visible: true, passed: true },
            {
              id: 'bad',
              title: 'Значения',
              visible: true,
              passed: false,
              message: 'Массив отличается.',
              expected: '[0, 1]',
              actual: '[1, 0]',
              traceback: 'Traceback\n  File "<user-code>", line 2',
            },
            { id: 'hidden', title: 'Секрет', visible: false, passed: false },
          ],
        },
      },
    })

    expect(wrapper.text()).toContain('Пройдено 1 из 3')
    expect(wrapper.text()).toContain('Форма')
    expect(wrapper.text()).toContain('Пройден')
    expect(wrapper.text()).toContain('Значения')
    expect(wrapper.text()).toContain('Не пройден')
    expect(wrapper.text()).toContain('Массив отличается.')
    expect(wrapper.text()).toContain('<user-code>')
    expect(wrapper.text()).not.toContain('Секрет')
  })

  it('renders a Python traceback as text instead of an object', () => {
    const wrapper = mount(ExecutionOutput, {
      props: {
        operationStatus: 'error',
        result: {
          durationMs: 3,
          stdout: '',
          stderr: '',
          error: {
            type: 'NameError',
            message: "name 'x' is not defined",
            traceback: 'Traceback (most recent call last):\n  File "<user-code>", line 1',
          },
        },
      },
    })

    expect(wrapper.text()).toContain('NameError')
    expect(wrapper.text()).toContain('<user-code>')
    expect(wrapper.text()).not.toContain('[object Object]')
  })
})
