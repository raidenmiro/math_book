<template>
  <figure class="ig-figure vector-scaling">
    <figcaption v-if="label" class="ig-caption">
      {{ label }}
    </figcaption>

    <div class="ig-layout">
      <svg
        ref="svgEl"
        class="ig-canvas ig-canvas--drag"
        viewBox="0 0 360 360"
        :aria-label="`Вектор (${vx}, ${vy}), умноженный на ${c}`"
        @pointerdown="startDrag"
        @pointermove="onDrag"
        @pointerup="stopDrag"
        @pointercancel="stopDrag"
      >
        <line
          v-for="t in ticks" :key="'gv' + t"
          class="grid-line" :x1="toPx(t)" y1="30" :x2="toPx(t)" y2="330"
        />
        <line
          v-for="t in ticks" :key="'gh' + t"
          class="grid-line" x1="30" :y1="toPy(t)" x2="330" :y2="toPy(t)"
        />
        <line class="axis" x1="30" y1="180" x2="330" y2="180" />
        <line class="axis" x1="180" y1="30" x2="180" y2="330" />
        <text
          v-for="t in ticks" :key="'tnx' + t"
          class="tick-num" :x="toPx(t)" y="194" text-anchor="middle"
        >{{ fmt(t) }}</text>
        <text
          v-for="t in ticks" :key="'tny' + t"
          class="tick-num" x="172" :y="toPy(t) + 3" text-anchor="end"
        >{{ fmt(t) }}</text>

        <line class="span-line" :x1="spanLine.x1" :y1="spanLine.y1" :x2="spanLine.x2" :y2="spanLine.y2" />

        <line class="scaled" x1="180" y1="180" :x2="shaftScaled.x" :y2="shaftScaled.y" />
        <polygon class="scaled-head" :points="headScaled" />

        <line class="base" x1="180" y1="180" :x2="shaftBase.x" :y2="shaftBase.y" />
        <polygon class="base-head" :points="headBase" />

        <circle class="origin" cx="180" cy="180" r="4" />
        <circle class="handle" :cx="tipBase.x" :cy="tipBase.y" r="6.5" />

        <text class="axis-label" x="334" y="174">x</text>
        <text class="axis-label" x="188" y="34">y</text>
        <text class="base-label" :x="labelBase.x" :y="labelBase.y" text-anchor="middle">v</text>
        <text v-if="Math.abs(c - 1) > 0.01" class="scaled-label" :x="labelScaled.x" :y="labelScaled.y" text-anchor="middle">
          {{ fmt(c) }}·v
        </text>
      </svg>

      <div class="ig-panel">
        <div class="ig-stat base-row">
          <span>v</span>
          <strong>({{ fmt(vx) }}, {{ fmt(vy) }})</strong>
        </div>
        <div class="ig-stat">
          <span>c</span>
          <strong>{{ fmt(c) }}</strong>
        </div>
        <div class="ig-stat scaled-row">
          <span>c·v</span>
          <strong>({{ fmt(c * vx) }}, {{ fmt(c * vy) }})</strong>
        </div>
        <div class="ig-stat">
          <span>‖c·v‖ = |c|·‖v‖</span>
          <strong>{{ fmt(Math.abs(c) * norm) }}</strong>
        </div>
        <p class="ig-note">
          Серая прямая — все кратные вектора v: куда бы ни двигался c, вектор c·v остаётся на ней.
        </p>
      </div>
    </div>

    <div class="ig-controls">
      <div class="ig-sliderline">
        <span class="ig-slider-name">Множитель c</span>
        <input
          v-model.number="c"
          class="ig-slider"
          type="range"
          min="-3"
          max="3"
          step="0.1"
          aria-label="Множитель c"
        />
        <span class="ig-slider-value">{{ fmt(c) }}</span>
      </div>
      <button v-for="p in presets" :key="p" type="button" class="ig-btn" @click="c = p">
        c = {{ fmt(p) }}
      </button>
    </div>
    <TryList :tries="tries" />
    <p class="ig-hint">
      Вектор v тоже можно двигать — тяните его прямо на графике.
    </p>
  </figure>
</template>

<script setup lang="ts">
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { computed, ref } from 'vue'

const props = withDefaults(defineProps<{
  x?: number
  y?: number
  scale?: number
  label?: string
}>(), {
  x: 2,
  y: 1,
  scale: 1.5,
})

const svgEl = ref<SVGSVGElement | null>(null)
const dragging = ref(false)
const grab = ref({ x: 0, y: 0 })
const vx = ref(props.x)
const vy = ref(props.y)
const c = ref(props.scale)
const presets = [-1, 0.5, 1, 2]

const cx = 180
const cy = 180
const unit = 30
const ticks = [-4, -3, -2, -1, 1, 2, 3, 4]

function toPx(x: number) { return cx + x * unit }
function toPy(y: number) { return cy - y * unit }

const tipBase = computed(() => ({ x: toPx(vx.value), y: toPy(vy.value) }))
const tipScaled = computed(() => ({ x: toPx(c.value * vx.value), y: toPy(c.value * vy.value) }))
const norm = computed(() => Math.hypot(vx.value, vy.value))

const spanLine = computed(() => {
  const len = Math.hypot(vx.value, vy.value)
  if (len < 0.01) return { x1: cx, y1: cy, x2: cx, y2: cy }
  const ux = vx.value / len
  const uy = vy.value / len
  const R = 220
  return {
    x1: cx - ux * R,
    y1: cy + uy * R,
    x2: cx + ux * R,
    y2: cy - uy * R,
  }
})

function shaftEnd(to: { x: number; y: number }) {
  const dx = to.x - cx
  const dy = to.y - cy
  const len = Math.hypot(dx, dy)
  if (len < 1) return { x: cx, y: cy }
  const k = Math.max(len - 10, 0) / len
  return { x: cx + dx * k, y: cy + dy * k }
}

function head(to: { x: number; y: number }) {
  const dx = to.x - cx
  const dy = to.y - cy
  const len = Math.hypot(dx, dy)
  if (len < 1) return ''
  const ux = dx / len
  const uy = dy / len
  const bx = to.x - ux * 14
  const by = to.y - uy * 14
  return `${to.x},${to.y} ${bx - uy * 5.5},${by + ux * 5.5} ${bx + uy * 5.5},${by - ux * 5.5}`
}

const shaftBase = computed(() => shaftEnd(tipBase.value))
const headBase = computed(() => head(tipBase.value))
const shaftScaled = computed(() => shaftEnd(tipScaled.value))
const headScaled = computed(() => head(tipScaled.value))

function offsetLabel(tip: { x: number; y: number }, offset: number) {
  const dx = tip.x - cx
  const dy = tip.y - cy
  const len = Math.hypot(dx, dy) || 1
  return { x: tip.x - dy / len * offset, y: tip.y + dx / len * offset + 4 }
}

const labelBase = computed(() => offsetLabel(tipBase.value, 16))
const labelScaled = computed(() => ({
  x: clampPx(offsetLabel(tipScaled.value, -18).x),
  y: clampPx(offsetLabel(tipScaled.value, -18).y),
}))

function clampPx(v: number) {
  return Math.min(Math.max(v, 20), 340)
}

function startDrag(e: PointerEvent) {
  const p = eventPoint(e)
  if (!p) return
  dragging.value = true
  // ухватились за стрелку v — двигаем её без прыжка, сохраняя точку захвата
  const near = distToSegment(p, { x: cx, y: cy }, tipBase.value) < 24
  const pd = { x: (p.sx - cx) / unit, y: (cy - p.sy) / unit }
  grab.value = near ? { x: vx.value - pd.x, y: vy.value - pd.y } : { x: 0, y: 0 }
  ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
  updateVector(e)
}
function onDrag(e: PointerEvent) {
  if (!dragging.value) return
  updateVector(e)
}
function stopDrag() {
  dragging.value = false
}
function eventPoint(e: PointerEvent) {
  const el = svgEl.value
  if (!el) return null
  const rect = el.getBoundingClientRect()
  return {
    sx: (e.clientX - rect.left) / rect.width * 360,
    sy: (e.clientY - rect.top) / rect.height * 360,
  }
}
function distToSegment(p: { sx: number; sy: number }, s: { x: number; y: number }, t: { x: number; y: number }) {
  const dx = t.x - s.x
  const dy = t.y - s.y
  const len2 = dx * dx + dy * dy
  let k = len2 > 0 ? ((p.sx - s.x) * dx + (p.sy - s.y) * dy) / len2 : 0
  k = Math.max(0, Math.min(1, k))
  return Math.hypot(p.sx - (s.x + k * dx), p.sy - (s.y + k * dy))
}
function updateVector(e: PointerEvent) {
  const p = eventPoint(e)
  if (!p) return
  vx.value = clamp(Math.round(((p.sx - cx) / unit + grab.value.x) * 2) / 2, -4.5, 4.5)
  vy.value = clamp(Math.round(((cy - p.sy) / unit + grab.value.y) * 2) / 2, -4.5, 4.5)
}

function clamp(v: number, min: number, max: number) {
  return Math.min(Math.max(v, min), max)
}

function fmt(v: number) {
  return Number(v.toFixed(2)).toString().replace('-', '−')
}

// «Попробуй»: короткие наблюдения, которые стоит сделать руками
const tries = useTries('vector-scaling', [
  { id: 'neg', text: 'Поставь <i>c</i> = −1: вектор развернулся, а длина осталась прежней.', check: () => Math.abs(c.value + 1) < 1e-9 },
  { id: 'zero', text: 'Поставь <i>c</i> = 0. Что осталось от вектора?', check: () => Math.abs(c.value) < 1e-9 },
  { id: 'hit', text: 'При <i>v</i> = (2, 1) подбери <i>c</i>, чтобы получить (−3, −1.5).', check: () => vx.value === 2 && vy.value === 1 && Math.abs(c.value + 1.5) < 1e-9 },
], computed(() => !!dragging.value))
</script>

<style scoped>
.span-line {
  stroke: var(--vp-c-text-3);
  stroke-width: 1.5;
  stroke-dasharray: 4 6;
}

.base {
  stroke: var(--vp-c-brand-1);
  stroke-width: 2.5;
  stroke-linecap: round;
}

.base-head {
  fill: var(--vp-c-brand-1);
}

.scaled {
  stroke: var(--vp-c-warning-1);
  stroke-width: 2.5;
  stroke-linecap: round;
}

.scaled-head {
  fill: var(--vp-c-warning-1);
}

.handle {
  fill: var(--vp-c-brand-1);
}

.base-label,
.scaled-label {
  font-size: 14px;
  font-weight: 600;
  font-style: italic;
  paint-order: stroke fill;
  stroke: var(--vp-c-bg);
  stroke-width: 5px;
  stroke-linejoin: round;
}

.base-label {
  fill: var(--vp-c-brand-1);
}

.scaled-label {
  fill: var(--vp-c-warning-1);
}

.base-row span,
.base-row strong {
  color: var(--vp-c-brand-1);
}

.scaled-row span,
.scaled-row strong {
  color: var(--vp-c-warning-1);
}
</style>
