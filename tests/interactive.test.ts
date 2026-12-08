import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive, ref } from 'vue'
import { useMissions, type Mission } from '../docs/.vitepress/theme/interactive/missions'
import MissionPanel from '../docs/.vitepress/theme/interactive/MissionPanel.vue'
import DotProductExplorer from '../docs/.vitepress/theme/components/DotProductExplorer.vue'
import VectorPlayground from '../docs/.vitepress/theme/components/VectorPlayground.vue'
import { angleBetween, arrowHead, fmt, snap } from '../docs/.vitepress/theme/interactive/plane'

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
})

async function settle() {
  await nextTick()
  vi.advanceTimersByTime(500)
  await nextTick()
}

function harness(missions: Mission[], busy = ref(false)) {
  let api!: ReturnType<typeof useMissions>
  const Host = defineComponent({
    setup() {
      api = useMissions('test', missions, { busy })
      return () => h(MissionPanel, { m: api })
    },
  })
  const wrapper = mount(Host)
  return { wrapper, api: () => api }
}

describe('missions engine', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers()
  })

  it('walks predict → play → success, saves progress and finishes', async () => {
    const s = reactive({ n: 0 })
    const busy = ref(false)
    const { wrapper, api } = harness([
      { id: 'one', task: 'Сделай n = 1', check: () => s.n === 1, aha: 'Ага один' },
      {
        id: 'two',
        task: 'Сделай n = 2',
        check: () => s.n === 2,
        aha: 'Ага два',
        predict: { question: 'Сколько?', options: ['1', '2'], answer: 1 },
      },
    ], busy)
    await settle()
    expect(wrapper.text()).toContain('Задание 1 из 2')
    expect(wrapper.text()).toContain('Сделай n = 1')

    // пока тянут — не засчитывается
    busy.value = true
    s.n = 1
    await settle()
    expect(api().status.value).toBe('play')
    busy.value = false
    await settle()
    expect(api().status.value).toBe('success')
    expect(wrapper.text()).toContain('Ага один')
    expect(api().wins.value).toBe(1)
    expect(JSON.parse(localStorage.getItem('ig-missions:test')!)).toEqual(['one'])

    await wrapper.find('.ig-mission-actions .ig-btn').trigger('click')
    expect(api().status.value).toBe('predict')
    expect(wrapper.text()).toContain('Как думаешь?')
    await wrapper.findAll('.ig-mission-options .ig-btn')[0].trigger('click')
    s.n = 2
    await settle()
    expect(wrapper.text()).toContain('верно: «2»')

    await wrapper.find('.ig-mission-actions .ig-btn').trigger('click')
    expect(api().status.value).toBe('finished')
    expect(wrapper.text()).toContain('песочница')
  })

  it('opens in sandbox mode when all missions were done before', async () => {
    localStorage.setItem('ig-missions:test', JSON.stringify(['one']))
    const { api } = harness([{ id: 'one', task: 't', check: () => false, aha: 'a' }])
    await settle()
    expect(api().free.value).toBe(true)
  })
})

describe('upgraded explorers', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers()
  })

  it('dot product explorer starts with the first mission and locks b', async () => {
    const w = mount(DotProductExplorer)
    await settle()
    expect(w.text()).toContain('a·b стало ровно 0')
    expect(w.text()).toContain('закреплён')
    expect(w.findAll('.ig-handle')).toHaveLength(1)
  })

  it('vector playground shows a target for the first mission', async () => {
    const w = mount(VectorPlayground)
    await settle()
    expect(w.find('.ig-target').exists()).toBe(true)
  })

  it('missions can be turned off', async () => {
    const w = mount(DotProductExplorer, { props: { missions: false } })
    await settle()
    expect(w.find('.ig-mission').exists()).toBe(false)
    expect(w.findAll('.ig-btn').length).toBeGreaterThan(0)
  })
})
