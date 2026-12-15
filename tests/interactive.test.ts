import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import DotProductExplorer from '../docs/.vitepress/theme/components/DotProductExplorer.vue'
import VectorPlayground from '../docs/.vitepress/theme/components/VectorPlayground.vue'
import MatMulStepper from '../docs/.vitepress/theme/components/MatMulStepper.vue'
import MatrixCompose from '../docs/.vitepress/theme/components/MatrixCompose.vue'
import MatrixScale from '../docs/.vitepress/theme/components/MatrixScale.vue'
import DeterminantExplorer from '../docs/.vitepress/theme/components/DeterminantExplorer.vue'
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
