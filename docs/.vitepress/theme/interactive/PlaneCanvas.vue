<template>
  <svg
    ref="svgEl"
    class="ig-canvas"
    :class="{ 'ig-canvas--drag': handles.some((h) => !h.locked), 'is-dragging': active !== null }"
    viewBox="0 0 360 360"
    :aria-label="ariaLabel"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
  >
    <line v-for="t in TICKS" :key="'gv' + t" class="grid-line" :x1="toPx(t)" y1="30" :x2="toPx(t)" y2="330" />
    <line v-for="t in TICKS" :key="'gh' + t" class="grid-line" x1="30" :y1="toPy(t)" x2="330" :y2="toPy(t)" />
    <line class="axis" x1="30" y1="180" x2="330" y2="180" />
    <line class="axis" x1="180" y1="30" x2="180" y2="330" />
    <text v-for="t in TICKS" :key="'tnx' + t" class="tick-num" :x="toPx(t)" y="194" text-anchor="middle">{{ fmt(t) }}</text>
    <text v-for="t in TICKS" :key="'tny' + t" class="tick-num" x="172" :y="toPy(t) + 3" text-anchor="end">{{ fmt(t) }}</text>
    <text class="axis-label" x="334" y="174">x</text>
    <text class="axis-label" x="188" y="34">y</text>

    <!-- Сцена компонента -->
    <slot />

    <circle class="origin" cx="180" cy="180" r="4" />

    <!-- Ручки -->
    <circle
      v-for="h in handles.filter((h) => !h.locked)"
      :key="'h' + h.id"
      class="handle ig-handle"
      :class="[`ig-c-${h.color ?? 'brand'}`, { 'is-active': active === h.id }]"
      :cx="toPx(h.at.x)"
      :cy="toPy(h.at.y)"
      :r="active === h.id ? 11 : 9"
    />

    <!-- «Салют» при выполнении задания -->
    <g v-for="b in bursts" :key="b.key" class="ig-burst" :transform="`translate(${b.x} ${b.y})`">
      <circle class="ig-burst-ring" r="12" />
      <circle
        v-for="k in 8"
        :key="k"
        class="ig-burst-spark"
        r="3"
        :style="{ '--dx': `${Math.cos(k * Math.PI / 4) * 34}px`, '--dy': `${Math.sin(k * Math.PI / 4) * 34}px` }"
      />
    </g>
  </svg>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { TICKS, distToSegment, fmt, fromScreen, snap, toPx, toPy, toScreen, type Vec } from './plane'

export interface Handle {
  id: string
  /** Где ручка (математические координаты). */
  at: Vec
  /** Начало стрелки: за её древко тоже можно ухватиться. */
  from?: Vec
  color?: 'brand' | 'green' | 'indigo' | 'warning' | 'red'
  locked?: boolean
}

const props = withDefaults(defineProps<{
  handles?: Handle[]
  ariaLabel?: string
  step?: number
  /** Увеличь число — у последней тронутой ручки вспыхнет «салют». */
  celebrate?: number
}>(), {
  handles: () => [],
  ariaLabel: 'Координатная плоскость',
  step: 0.5,
  celebrate: 0,
})

const emit = defineEmits<{
  move: [id: string, at: Vec]
  dragging: [on: boolean]
}>()

const svgEl = ref<SVGSVGElement | null>(null)
const active = ref<string | null>(null)
const lastTouched = ref<string | null>(null)
let grab: Vec = { x: 0, y: 0 }

function screenPoint(e: PointerEvent): Vec | null {
  const el = svgEl.value
  if (!el) return null
  const r = el.getBoundingClientRect()
  return { x: (e.clientX - r.left) / r.width * 360, y: (e.clientY - r.top) / r.height * 360 }
}

function onDown(e: PointerEvent) {
  const p = screenPoint(e)
  const free = props.handles.filter((h) => !h.locked)
  if (!p || !free.length) return
  let best = free[0]
  let bestD = Infinity
  for (const h of free) {
    const tip = toScreen(h.at)
    const d = distToSegment(p, h.from ? toScreen(h.from) : tip, tip)
    if (d < bestD) { best = h; bestD = d }
  }
  active.value = best.id
  lastTouched.value = best.id
  // ухватились за саму стрелку — двигаем без прыжка; иначе конец прыгает к пальцу
  const m = fromScreen(p)
  grab = bestD < 24 ? { x: best.at.x - m.x, y: best.at.y - m.y } : { x: 0, y: 0 }
  ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
  emit('dragging', true)
  moveTo(p)
}

function onMove(e: PointerEvent) {
  if (active.value === null) return
  const p = screenPoint(e)
  if (p) moveTo(p)
}

function onUp() {
  if (active.value === null) return
  active.value = null
  emit('dragging', false)
}

function moveTo(p: Vec) {
  const m = fromScreen(p)
  const next = { x: snap(m.x + grab.x, props.step), y: snap(m.y + grab.y, props.step) }
  const h = props.handles.find((x) => x.id === active.value)
  if (h && (h.at.x !== next.x || h.at.y !== next.y)) emit('move', h.id, next)
}

const bursts = ref<{ key: number; x: number; y: number }[]>([])
watch(() => props.celebrate, (n, old) => {
  if (!n || n === old) return
  const h = props.handles.find((x) => x.id === lastTouched.value) ?? props.handles[0]
  const at = h ? toScreen(h.at) : { x: 180, y: 180 }
  const key = Date.now()
  bursts.value = [...bursts.value, { key, ...at }]
  setTimeout(() => { bursts.value = bursts.value.filter((b) => b.key !== key) }, 1000)
})
</script>
