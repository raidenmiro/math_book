import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import FrequencyRun from '../docs/.vitepress/theme/components/FrequencyRun.vue'
import ConditionalSquare from '../docs/.vitepress/theme/components/ConditionalSquare.vue'
import BayesGrid from '../docs/.vitepress/theme/components/BayesGrid.vue'
import DistributionBars from '../docs/.vitepress/theme/components/DistributionBars.vue'
import ExpectationBalance from '../docs/.vitepress/theme/components/ExpectationBalance.vue'
import DensityArea from '../docs/.vitepress/theme/components/DensityArea.vue'
import { binomPmf, choose, mulberry32, normCdf, pct, poissonPmf } from '../docs/.vitepress/theme/interactive/prob'

const button = (w: ReturnType<typeof mount>, text: string) => w.findAll('button').find((b) => b.text().includes(text))!

describe('probability helpers', () => {
  it('repeats a seeded random sequence', () => {
    const a = mulberry32(1)
    const b = mulberry32(1)
    const xs = Array.from({ length: 5 }, () => a())
    expect(xs).toEqual(Array.from({ length: 5 }, () => b()))
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true)
  })
  it('counts binomial and Poisson probabilities', () => {
    expect(choose(8, 2)).toBe(28)
    expect(binomPmf(8, 0.1, 0)).toBeCloseTo(0.9 ** 8, 12)
    expect(binomPmf(3, 0.2, 1)).toBeCloseTo(0.384, 12)
    const total = Array.from({ length: 41 }, (_, k) => binomPmf(40, 0.3, k)).reduce((x, y) => x + y)
    expect(total).toBeCloseTo(1, 10)
    expect(poissonPmf(2, 0)).toBeCloseTo(Math.exp(-2), 12)
  })
  it('gives the normal CDF to four digits', () => {
    expect(normCdf(0)).toBeCloseTo(0.5, 7)
    expect(normCdf(1) - normCdf(-1)).toBeCloseTo(0.6827, 4)
    expect(1 - normCdf(2.5)).toBeCloseTo(0.00621, 4)
  })
  it('prints small probabilities without rounding them to zero', () => {
    expect(pct(0.1927)).toBe('19%')
    expect(pct(0.0062)).toBe('0.6%')
    expect(pct(0.0002)).toBe('< 0.1%')
  })
})

describe('probability interactives', () => {
  beforeEach(() => {
    localStorage.clear()
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q })) as unknown as typeof window.matchMedia
  })

  it('runs trials and approaches p', async () => {
    const w = mount(FrequencyRun)
    await button(w, 'до 10 000').trigger('click')
    await nextTick()
    expect(w.text()).toContain('10 000')
    expect(w.find('.ig-verdict').text()).toContain('меньше чем на 0.01')
    await button(w, 'заново').trigger('click')
    expect(w.find('.ig-verdict').text()).toContain('Добавь')
  })

  it('computes the total probability from a mosaic', async () => {
    const w = mount(ConditionalSquare)
    // 0.25·0.12 + 0.75·0.06 = 0.075
    expect(w.text()).toContain('0.075')
    expect(w.find('.ig-verdict').text()).toContain('выше')
    const sliders = w.findAll('input[type="range"]')
    await sliders[2].setValue('0.12')
    expect(w.find('.ig-verdict').text()).toContain('независимы')
  })

  it('shows that most alarms are false for a rare event', async () => {
    const w = mount(BayesGrid)
    // 0.005·0.95 / (0.005·0.95 + 0.995·0.02) ≈ 0.193
    expect(w.text()).toContain('0.193')
    expect(w.find('.ig-verdict').text()).toContain('19%')
    const sliders = w.findAll('input[type="range"]')
    await sliders[2].setValue('0')
    expect(w.find('.ig-verdict').text()).toContain('100%')
  })

  it('sums binomial tails and switches to Poisson', async () => {
    const w = mount(DistributionBars)
    const k = w.findAll('input[type="range"]').at(-1)!
    await k.setValue('1')
    // P(X ≥ 2) при n = 8, p = 0.1
    expect(w.text()).toContain('0.1869')
    expect(w.find('.ig-try li.done').exists()).toBe(true)
    await button(w, 'Пуассона').trigger('click')
    expect(w.text()).toContain('λ')
  })

  it('balances the beam at the mean', async () => {
    const w = mount(ExpectationBalance)
    expect(w.find('.ig-verdict').text()).toContain('левая')
    await button(w, 'уравновесить').trigger('click')
    await nextTick()
    expect(w.find('.ig-verdict').text()).toContain('Равновесие')
    await button(w, 'два полюса').trigger('click')
    // веса 5, 1, 1, 3 из 10 на значениях 0, 1, 9, 10: среднее 4
    expect(w.text()).toContain('4')
  })

  it('measures area under a density', async () => {
    const w = mount(DensityArea)
    await button(w, 'μ ± σ').trigger('click')
    expect(w.text()).toContain('0.6827')
    await button(w, 'экспоненциальное').trigger('click')
    // P(X > среднего) = e⁻¹
    expect(w.text()).toContain('0.3679')
  })
})
