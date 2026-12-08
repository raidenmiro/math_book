import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import DotProductExplorer from '../docs/.vitepress/theme/components/DotProductExplorer.vue'
import VectorPlayground from '../docs/.vitepress/theme/components/VectorPlayground.vue'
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
