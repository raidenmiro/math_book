import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SolveTask from '../docs/.vitepress/theme/components/SolveTask.vue'

describe('SolveTask', () => {
  it('allows retries and reveals the solution only after a correct answer', async () => {
    const wrapper = mount(SolveTask, {
      props: {
        taskId: 'length',
        title: 'Найди длину',
        answer: '13',
        mode: 'number',
      },
      slots: { default: 'Условие', solution: 'Подробное решение' },
    })

    expect(wrapper.text()).not.toContain('Подробное решение')

    await wrapper.get('input').setValue('12')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.text()).toContain('Пока не сходится')
    expect(wrapper.text()).not.toContain('Подробное решение')

    await wrapper.get('input').setValue('13')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.text()).toContain('Верно!')
    expect(wrapper.text()).toContain('Подробное решение')
  })

  it('accepts equivalent sequence separators and brackets', async () => {
    const wrapper = mount(SolveTask, {
      props: {
        taskId: 'components',
        title: 'Запиши компоненты',
        answer: '12 3 5',
        mode: 'sequence',
      },
    })

    await wrapper.get('input').setValue('(12, 3, 5)')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.text()).toContain('Верно — получилось с первой попытки!')
  })

  it('accepts a decimal comma in numeric mode', async () => {
    const wrapper = mount(SolveTask, {
      props: {
        taskId: 'decimal',
        title: 'Вычисли',
        answer: '2.5',
        mode: 'number',
      },
    })

    await wrapper.get('input').setValue('2,5')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.text()).toContain('Верно — получилось с первой попытки!')
  })
})
