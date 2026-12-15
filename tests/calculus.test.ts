import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import SecantTangent from '../docs/.vitepress/theme/components/SecantTangent.vue'
import SlopeTracer from '../docs/.vitepress/theme/components/SlopeTracer.vue'
import ChainNudge from '../docs/.vitepress/theme/components/ChainNudge.vue'
import LossMinimum from '../docs/.vitepress/theme/components/LossMinimum.vue'
import GradientMap from '../docs/.vitepress/theme/components/GradientMap.vue'
import Descent1D from '../docs/.vitepress/theme/components/Descent1D.vue'
import Descent2D from '../docs/.vitepress/theme/components/Descent2D.vue'
import RegressionDescent from '../docs/.vitepress/theme/components/RegressionDescent.vue'
import { contourPath, makeScale, niceStep, numDeriv, sigmoid, ticks } from '../docs/.vitepress/theme/interactive/calc'

describe('calculus helpers', () => {
  it('maps a scale both ways', () => {
    const s = makeScale([0, 10], [0, 5], 360, 280)
    expect(s.ix(s.px(3.5))).toBeCloseTo(3.5)
    expect(s.iy(s.py(1.2))).toBeCloseTo(1.2)
  })
  it('picks round tick steps', () => {
    expect(niceStep(40)).toBe(5)
    expect(ticks(0, 1, 5)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1])
  })
  it('differentiates numerically', () => {
    expect(numDeriv((x) => 20 * Math.sqrt(x), 25)).toBeCloseTo(2, 6)
    expect(sigmoid(0)).toBe(0.5)
  })
  it('traces a level curve of a circle', () => {
    const s = makeScale([-2, 2], [-2, 2], 360, 360)
    expect(contourPath((x, y) => x * x + y * y, 1, s, 40)).toMatch(/^M/)
    expect(contourPath((x, y) => x * x + y * y, 9, s, 40)).toBe('')
  })
})

describe('calculus interactives', () => {
  beforeEach(() => {
    localStorage.clear()
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q })) as unknown as typeof window.matchMedia
  })

  it('turns a secant into the tangent as h shrinks', async () => {
    const w = mount(SecantTangent)
    // h = 9: средняя скорость на [25, 34]
    expect(w.text()).toContain('1.847')
    await w.find('button').trigger('click')
    await nextTick()
    expect(w.text()).toContain('= 2')
    expect(w.find('.ig-verdict').text()).toContain('слилась')
    expect(w.find('.ig-try li.done').text()).toContain('0.1')
  })

  it('traces the derivative and switches functions', async () => {
    const w = mount(SlopeTracer)
    expect(w.text()).toContain('2x')
    const cubic = w.findAll('button').find((b) => b.text() === 'x³ − 3x')!
    await cubic.trigger('click')
    expect(w.text()).toContain('3x² − 3')
    const slider = w.find('input[type="range"]')
    await slider.setValue('1')
    expect(w.find('.ig-verdict').text()).toContain('горизонтальна')
  })

  it('multiplies stage derivatives along a chain', async () => {
    const w = mount(ChainNudge)
    // x = 3: z = 0.4, σ′ ≈ 0.24, произведение ≈ 0.192
    expect(w.find('.cn-product').text()).toContain('0.192')
    await w.findAll('button').find((b) => b.text().includes('Δx'))!.trigger('click')
    await nextTick()
    expect(w.find('.ig-verdict').text()).toContain('точно')
  })

  it('finds the mean for squares and the median for absolute values', async () => {
    const w = mount(LossMinimum)
    const toMin = () => w.findAll('button').find((b) => b.text().includes('минимуму'))!
    await toMin().trigger('click')
    await nextTick()
    expect(w.find('.ig-verdict').text()).toContain('средним')
    await w.findAll('button').find((b) => b.text() === 'модули')!.trigger('click')
    await toMin().trigger('click')
    await nextTick()
    expect(w.find('.ig-verdict').text()).toContain('медиана')
    expect(w.find('.ig-try li.done').exists()).toBe(true)
  })

  it('shows the gradient of the profit map', async () => {
    const w = mount(GradientMap)
    expect(w.text()).toContain('39.05')
    await w.findAll('button').find((b) => b.text().includes('по градиенту'))!.trigger('click')
    expect(w.find('.ig-verdict').text()).toContain('самый быстрый')
  })

  it('converges, overshoots and diverges with the learning rate', async () => {
    const w = mount(Descent1D, { props: { eta: 0.02 } })
    const run = () => w.findAll('button').find((b) => b.text().includes('20'))!.trigger('click')
    await run()
    await nextTick()
    expect(w.text()).toContain('2.5')
    const slider = w.find('input[type="range"]')
    await slider.setValue('0.08')
    expect(w.find('.ig-verdict').text()).toContain('Расходится')
  })

  it('zigzags on a long bowl', async () => {
    const w = mount(Descent2D, { props: { eta: 0.25 } })
    expect(w.find('.ig-verdict').text()).toContain('зигзагом')
    await w.findAll('button').find((b) => b.text().includes('15'))!.trigger('click')
    await nextTick()
    expect(w.findAll('.d2-step').length).toBe(15)
  })

  it('reaches the least-squares line faster after centering', async () => {
    const w = mount(RegressionDescent)
    const run100 = () => w.findAll('button').find((b) => b.text().includes('100'))!.trigger('click')
    await run100()
    await nextTick()
    // без центрирования 100 шагов мало
    expect(w.find('.ig-verdict').text()).toContain('осталось')
    await w.find('input[type="checkbox"]').setValue(true)
    await w.find('input[type="range"]').setValue('0.3')
    await w.findAll('button').find((b) => b.text().includes('10 шагов'))!.trigger('click')
    await nextTick()
    expect(w.find('.ig-verdict').text()).toContain('Дошли')
    expect(w.text()).toContain('10.2')
  })
})
