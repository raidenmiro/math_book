import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import Lab from '../docs/.vitepress/theme/features/labs/Lab.vue'
import LabStep from '../docs/.vitepress/theme/features/labs/LabStep.vue'
import LabFigure from '../docs/.vitepress/theme/features/labs/LabFigure.vue'
import { buildNotebook } from '../docs/.vitepress/theme/features/labs/notebook'
import { isWorkerResponse } from '../docs/.vitepress/theme/features/python-exercises/protocol'
import runnerSource from '../docs/.vitepress/theme/features/python-exercises/exerciseRunner.py?raw'

function labWithSteps() {
  return defineComponent({
    render: () => h(Lab, { id: 't', title: 'Тест' }, {
      default: () => [
        h(LabStep, { title: 'Первый', answer: '6.71', tolerance: 0.01 }, {
          default: () => h('p', 'условие'),
          explain: () => h('p', { class: 'explain' }, 'разбор'),
        }),
        h(LabStep, { title: 'Второй' }, { default: () => h('p', 'без ответа') }),
      ],
      finding: () => h('p', { class: 'finding' }, 'вывод'),
    }),
  })
}

describe('лаборатория', () => {
  it('нумерует шаги и сверяет ответ с допуском', async () => {
    const wrapper = mount(labWithSteps())
    await nextTick()
    const numbers = wrapper.findAll('.lab-step-n').map((n) => n.text())
    expect(numbers).toEqual(['1', '2'])
    expect(wrapper.text()).toContain('Сверено шагов: 0 из 1')

    const input = wrapper.find('input')
    await input.setValue('6,6')
    await wrapper.find('form').trigger('submit')
    expect(wrapper.text()).toContain('Не сходится')
    expect(wrapper.find('.explain').exists()).toBe(false)

    await input.setValue('6,705')
    await wrapper.find('form').trigger('submit')
    expect(wrapper.text()).toContain('Сходится.')
    expect(wrapper.find('.explain').exists()).toBe(true)
    expect(wrapper.text()).toContain('Сверено шагов: 1 из 1')
  })

  it('прячет вывод до нажатия', async () => {
    const wrapper = mount(labWithSteps())
    expect(wrapper.find('.finding').exists()).toBe(false)
    await wrapper.find('.lab-finding-toggle').trigger('click')
    expect(wrapper.find('.finding').exists()).toBe(true)
  })
})

describe('рисунки лаборатории', () => {
  it('рисует стрелки и столбики, nan показывает текстом', () => {
    const plane = mount(LabFigure, {
      props: { figure: { kind: 'plane', title: 'q и A', items: [
        { type: 'arrow', x: 3, y: 1, label: 'q' },
        { type: 'arrow', x: 9, y: 4, label: 'A' },
      ] } },
    })
    expect(plane.findAll('polygon')).toHaveLength(2)
    expect(plane.text()).toContain('q и A')

    const bars = mount(LabFigure, {
      props: { figure: { kind: 'bars', title: '', labels: ['a', 'b'], values: [0.975, null] } },
    })
    expect(bars.findAll('.lab-bar-fill')).toHaveLength(1)
    expect(bars.text()).toContain('nan')
  })

  it('рисует прямые поверх точек', () => {
    const fit = mount(LabFigure, {
      props: { figure: { kind: 'plane', title: '', items: [
        { type: 'point', x: 1, y: 14, label: '' },
        { type: 'point', x: 5, y: 59, label: '' },
      ], lines: [{ a: 10.2, b: 3.6, label: 'МНК' }] } },
    })
    expect(fit.findAll('.lab-fit line')).toHaveLength(1)
    expect(fit.text()).toContain('МНК')
  })

  it('протокол принимает рисунки и отвергает битые', () => {
    const ok = { requestId: 'r', type: 'run-result', payload: {
      durationMs: 1, stdout: '', stderr: '',
      figures: [{ kind: 'bars', title: '', labels: ['a'], values: [1] }],
    } }
    expect(isWorkerResponse(ok)).toBe(true)
    const bad = { ...ok, payload: { ...ok.payload, figures: [{ kind: 'bars', title: '', labels: ['a'], values: [] }] } }
    expect(isWorkerResponse(bad)).toBe(false)
    const badLine = { ...ok, payload: { ...ok.payload, figures: [
      { kind: 'plane', title: '', items: [], lines: [{ a: 1, b: null, label: '' }] },
    ] } }
    expect(isWorkerResponse(badLine)).toBe(false)
  })

  it('раннер даёт коду vectors, points и bars', () => {
    expect(runnerSource).toContain('def _make_figure_helpers')
    expect(runnerSource).toContain('"figures": figures')
  })
})

describe('экспорт в Jupyter', () => {
  it('собирает корректный notebook с помощниками и кодом', () => {
    const nb = JSON.parse(buildNotebook('Сожми письмо', 'print(1)\n'))
    expect(nb.nbformat).toBe(4)
    expect(nb.cells).toHaveLength(3)
    expect(nb.cells[1].source.join('')).toContain('def vectors')
    expect(nb.cells[2].source.join('')).toBe('print(1)')
  })
})
