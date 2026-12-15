import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import DotProductExplorer from '../docs/.vitepress/theme/components/DotProductExplorer.vue'
import VectorPlayground from '../docs/.vitepress/theme/components/VectorPlayground.vue'
import MatMulStepper from '../docs/.vitepress/theme/components/MatMulStepper.vue'
import MatrixCompose from '../docs/.vitepress/theme/components/MatrixCompose.vue'
import MatrixScale from '../docs/.vitepress/theme/components/MatrixScale.vue'
import DeterminantExplorer from '../docs/.vitepress/theme/components/DeterminantExplorer.vue'
import GaussStepper from '../docs/.vitepress/theme/components/GaussStepper.vue'
import SystemLines from '../docs/.vitepress/theme/components/SystemLines.vue'
import InverseExplorer from '../docs/.vitepress/theme/components/InverseExplorer.vue'
import KernelExplorer from '../docs/.vitepress/theme/components/KernelExplorer.vue'
import ProjectionExplorer from '../docs/.vitepress/theme/components/ProjectionExplorer.vue'
import LeastSquaresFit from '../docs/.vitepress/theme/components/LeastSquaresFit.vue'
import EigenExplorer from '../docs/.vitepress/theme/components/EigenExplorer.vue'
import PowerSteps from '../docs/.vitepress/theme/components/PowerSteps.vue'
import SvdSteps from '../docs/.vitepress/theme/components/SvdSteps.vue'
import PcaExplorer from '../docs/.vitepress/theme/components/PcaExplorer.vue'
import { angleBetween, arrowHead, clipLine, fmt, snap } from '../docs/.vitepress/theme/interactive/plane'

describe('plane geometry', () => {
  it('snaps to the half grid and clamps to the field', () => {
    expect(snap(1.26)).toBe(1.5)
    expect(snap(-9)).toBe(-4.5)
  })
  it('formats numbers with a real minus', () => {
    expect(fmt(-1.5)).toBe('−1.5')
  })
  it('measures angles between vectors', () => {
    expect(angleBetween({ x: 1, y: 0 }, { x: 0, y: 2 })).toBeCloseTo(90)
    expect(arrowHead({ x: 0, y: 0 }, { x: 0, y: 0 })).toBe('')
  })
  it('clips a line to the field', () => {
    expect(clipLine({ x: 0, y: 1 }, { x: 1, y: 0 }, 5)).toEqual([{ x: -5, y: 1 }, { x: 5, y: 1 }])
    expect(clipLine({ x: 0, y: 9 }, { x: 1, y: 0 }, 5)).toBeNull()
  })
})

describe('explorers', () => {
  beforeEach(() => localStorage.clear())

  it('dot product shows the live formula and the try list', () => {
    const w = mount(DotProductExplorer)
    expect(w.text()).toContain('= 7')
    expect(w.findAll('.ig-try li')).toHaveLength(3)
    expect(w.findAll('.ig-try li.done')).toHaveLength(0)
  })

  it('marks a try as done when its condition holds and restores it later', async () => {
    const w = mount(DotProductExplorer, { props: { ax: 1, ay: 3 } })
    // условие проверяется при изменении сцены
    w.findComponent({ name: 'PlaneCanvas' }).vm.$emit('move', 'a', { x: 1, y: 3.5 })
    await nextTick()
    w.findComponent({ name: 'PlaneCanvas' }).vm.$emit('move', 'a', { x: 1, y: 3 })
    await nextTick()
    expect(w.find('.ig-try li.done').text()).toContain('= 0')
    expect(JSON.parse(localStorage.getItem('ig-try:dot-product')!)).toContain('zero')
    const again = mount(DotProductExplorer)
    await nextTick()
    expect(again.findAll('.ig-try li.done')).toHaveLength(2) // zero + neg (a·b было −0.5)
  })

  it('try list can be hidden', () => {
    expect(mount(VectorPlayground, { props: { tries: false } }).find('.ig-try').exists()).toBe(false)
  })
})

describe('matrix interactives', () => {
  beforeEach(() => {
    localStorage.clear()
    // анимации в тестах не нужны: просим «поменьше движения», и сцена сразу встаёт в итог
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q })) as unknown as typeof window.matchMedia
  })

  it('steps through a matrix product cell by cell', async () => {
    const w = mount(MatMulStepper, { props: { a: [[40, 1], [60, 2], [90, 3]], b: [[0.1, 0.4], [1, 5]] } })
    const cells = () => w.findAll('.mm-cell--res').map((c) => c.text())
    // в начале посчитана только первая клетка
    expect(cells()).toEqual(['5', '?', '?', '?', '?', '?'])
    await w.findAll('.mm-cell--res')[5].trigger('click')
    expect(cells()).toEqual(['5', '21', '8', '34', '12', '51'])
    expect(w.find('.mm-calc').text()).toContain('= 51')
  })

  it('composes transformations right to left and notices AB ≠ BA', async () => {
    const w = mount(MatrixCompose, { props: { a: 'mirror', b: 'rot' } })
    expect(w.findAll('.mc-mat--res span').map((x) => x.text())).toEqual(['0', '1', '1', '0'])
    expect(w.find('.ig-verdict').text()).toContain('Порядок важен')
    const btn = w.findAll('button').find((b) => b.text().includes('поменять'))!
    await btn.trigger('click')
    expect(w.findAll('.mc-mat--res span').map((x) => x.text())).toEqual(['0', '−1', '−1', '0'])
    expect(w.find('.ig-try li.done').text()).toContain('поменяй порядок')
  })

  it('scales a matrix by a number elementwise', async () => {
    const w = mount(MatrixScale)
    await w.find('input.ig-slider').setValue('-1')
    expect(w.findAll('.ms-mat--res span').map((x) => x.text())).toEqual(['−1.5', '−0.5', '−0.5', '−1'])
    expect(w.find('.ig-verdict').text()).toContain('180°')
  })

  it('shows the determinant as a signed area', async () => {
    const w = mount(DeterminantExplorer)
    expect(w.text()).toContain('= 3')
    await w.findAll('button').find((b) => b.text() === 'зеркало')!.trigger('click')
    expect(w.text()).toContain('= −1')
    expect(w.find('.ig-verdict').text()).toContain('перевёрнута')
    w.findComponent({ name: 'PlaneCanvas' }).vm.$emit('move', 'a2', { x: -2, y: 0 })
    await nextTick()
    expect(w.find('.ig-verdict').text()).toContain('det = 0')
  })
})

describe('linear algebra 16–21 interactives', () => {
  beforeEach(() => {
    localStorage.clear()
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q })) as unknown as typeof window.matchMedia
  })

  const cells = (w: ReturnType<typeof mount>) => w.findAll('.gs-cell').map((c) => c.text())

  it('runs Gaussian elimination and back substitution', async () => {
    const w = mount(GaussStepper)
    await w.findAll('button').find((b) => b.text().includes('проиграть'))!.trigger('click')
    expect(cells(w)).toEqual(['1', '1', '1', '1000', '0', '2', '6', '1800', '0', '0', '7', '1400'])
    expect(w.find('.gs-back').text()).toContain('z = 200')
    expect(w.find('.gs-back').text()).toContain('x = 500')
  })

  it('detects a redundant equation and an inconsistent system', async () => {
    const many = mount(GaussStepper, { props: { m: [[1, 2, 1, 3], [2, 5, 4, 8], [1, 4, 5, 7]] } })
    await many.findAll('button').find((b) => b.text().includes('проиграть'))!.trigger('click')
    expect(many.find('.gs-back').text()).toContain('бесконечно много')
    const none = mount(GaussStepper, { props: { m: [[1, 2, 4], [2, 4, 3]] } })
    await none.findAll('button').find((b) => b.text().includes('проиграть'))!.trigger('click')
    expect(none.find('.gs-back').text()).toContain('нет решений')
  })

  it('finds an inverse with Gauss–Jordan', async () => {
    const w = mount(GaussStepper, { props: { m: [[2, 1, 1, 0], [5, 3, 0, 1]], rhs: 2, full: true } })
    await w.findAll('button').find((b) => b.text().includes('проиграть'))!.trigger('click')
    expect(cells(w)).toEqual(['1', '0', '3', '−1', '0', '1', '−5', '2'])
    expect(w.find('.gs-back').text()).toContain('обратная матрица')
  })

  it('shows one, none or infinitely many solutions of two lines', async () => {
    const w = mount(SystemLines)
    expect(w.text()).toContain('x = 2, y = 1')
    await w.findAll('button').find((b) => b.text() === 'нет решений')!.trigger('click')
    expect(w.find('.ig-verdict').text()).toContain('параллельны')
    await w.findAll('button').find((b) => b.text() === 'бесконечно много')!.trigger('click')
    expect(w.find('.ig-verdict').text()).toContain('совпали')
  })

  it('computes the inverse of a 2×2 matrix and refuses a singular one', async () => {
    const w = mount(InverseExplorer)
    expect(w.findAll('.ie-mat--res span').map((x) => x.text())).toEqual(['0.75', '−0.5', '−0.5', '1'])
    await w.findAll('button').find((b) => b.text() === 'сплющена')!.trigger('click')
    expect(w.text()).toContain('не существует')
  })

  it('keeps Ax fixed along the kernel', async () => {
    const w = mount(KernelExplorer)
    const canvas = w.findComponent({ name: 'PlaneCanvas' })
    canvas.vm.$emit('move', 'x', { x: 2, y: -1 })
    await nextTick()
    expect(w.find('.ig-verdict').text()).toContain('лежит в ядре')
    canvas.vm.$emit('move', 'x', { x: 1, y: 1 })
    await nextTick()
    const before = w.find('.ig-res').text()
    canvas.vm.$emit('move', 'x', { x: -1, y: 2 })
    await nextTick()
    expect(w.find('.ig-res').text()).toBe(before)
  })

  it('projects b onto a line', async () => {
    const w = mount(ProjectionExplorer)
    await w.findAll('button').find((b) => b.text().includes('ближайшую'))!.trigger('click')
    expect(w.find('.ig-res').text()).toBe('1')
    expect(w.find('.ig-verdict').text()).toContain('перпендикулярна')
  })

  it('fits a least-squares line', async () => {
    const w = mount(LeastSquaresFit)
    await w.findAll('button').find((b) => b.text().includes('подогнать'))!.trigger('click')
    expect(w.find('.ig-eq').text()).toContain('10.2')
    expect(w.find('.ig-eq').text()).toContain('3.6')
    expect(w.find('.lsq-sse').text()).toBe('4.4')
  })

  it('finds real eigenvalues and none for a rotation', async () => {
    const w = mount(EigenExplorer)
    expect(w.text()).toContain('2 и 0.5')
    await w.find('input.ig-slider').setValue('45')
    expect(w.find('.ig-verdict').text()).toContain('Ax = 2·x')
    await w.findAll('button').find((b) => b.text() === 'поворот 90°')!.trigger('click')
    expect(w.text()).toContain('нет вещественных')
  })

  it('converges to the stationary distribution', async () => {
    const w = mount(PowerSteps)
    await w.findAll('button').find((b) => b.text().includes('следующий'))!.trigger('click')
    await w.findAll('button').find((b) => b.text().includes('следующий'))!.trigger('click')
    await w.findAll('button').find((b) => b.text().includes('следующий'))!.trigger('click')
    expect(w.findAll('.ig-stat strong')[0].text()).toBe('825')
    expect(w.findAll('.ig-stat strong')[2].text()).toBe('(800; 200)')
  })

  it('decomposes a matrix into rotation, stretch, rotation', () => {
    const w = mount(SvdSteps, { props: { m11: 2, m12: 2, m21: -1, m22: 2 } })
    const s = w.findAll('.ig-stat strong').map((x) => x.text())
    expect(s.slice(0, 3)).toEqual(['3', '2', '6'])
  })

  it('finds the first principal component', async () => {
    const w = mount(PcaExplorer)
    await w.findAll('button').find((b) => b.text().includes('главную'))!.trigger('click')
    expect(w.find('.ig-res').text()).toBe('37.24°')
    expect(w.text()).toContain('96%')
  })
})
