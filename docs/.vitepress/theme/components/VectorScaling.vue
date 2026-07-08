<template>
  <figure class="vector-scaling">
    <figcaption v-if="label" class="vs-label">{{ label }}</figcaption>

    <div class="vs-layout">
      <svg
        ref="svgEl"
        class="vs-svg"
        viewBox="0 0 360 360"
        :aria-label="`Вектор (${vx}, ${vy}), умноженный на ${c}`"
        style="touch-action: none; cursor: grab"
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

        <line class="span-line" :x1="spanLine.x1" :y1="spanLine.y1" :x2="spanLine.x2" :y2="spanLine.y2" />

        <line class="scaled" x1="180" y1="180" :x2="shaftScaled.x" :y2="shaftScaled.y" />
        <polygon class="scaled-head" :points="headScaled" />

        <line class="base" x1="180" y1="180" :x2="shaftBase.x" :y2="shaftBase.y" />
        <polygon class="base-head" :points="headBase" />

        <circle class="origin" cx="180" cy="180" r="4" />
        <circle class="handle" :cx="tipBase.x" :cy="tipBase.y" r="9" />

        <text class="axis-label" x="334" y="174">x</text>
        <text class="axis-label" x="188" y="34">y</text>
        <text class="base-label" :x="labelBase.x" :y="labelBase.y" text-anchor="middle">v</text>
        <text v-if="Math.abs(c - 1) > 0.01" class="scaled-label" :x="labelScaled.x" :y="labelScaled.y" text-anchor="middle">
          {{ fmt(c) }}·v
        </text>
      </svg>

      <div class="vs-values">
        <div class="value-row base-row">
          <span>v</span>
          <strong>({{ fmt(vx) }}, {{ fmt(vy) }})</strong>
        </div>
        <div class="value-row">
          <span>c</span>
          <strong>{{ fmt(c) }}</strong>
        </div>
        <div class="value-row scaled-row">
          <span>c·v</span>
          <strong>({{ fmt(c * vx) }}, {{ fmt(c * vy) }})</strong>
        </div>
        <div class="value-row">
          <span>‖c·v‖ = |c|·‖v‖</span>
          <strong>{{ fmt(Math.abs(c) * norm) }}</strong>
        </div>
        <p class="vs-hint">
          Серая прямая — все кратные вектора v: куда бы ни двигался c, вектор c·v остаётся на ней.
        </p>
      </div>
    </div>

    <div class="vs-controls">
      <input
        v-model.number="c"
        class="c-slider"
        type="range"
        min="-3"
        max="3"
        step="0.1"
        aria-label="Множитель c"
      />
      <div class="c-buttons">
        <button v-for="p in presets" :key="p" type="button" @click="c = p">
          c = {{ fmt(p) }}
        </button>
      </div>
    </div>
  </figure>
</template>

<script setup lang="ts">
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
</script>

<style scoped>
.vector-scaling {
  margin: 1.75rem 0;
}

.vs-label {
  color: var(--vp-c-text-2);
  font-size: 0.9rem;
  font-style: italic;
  margin-bottom: 0.5rem;
}

.vs-layout {
  display: grid;
  grid-template-columns: minmax(260px, 1fr) minmax(180px, 240px);
  gap: 1rem;
  align-items: center;
}

.vs-svg {
  width: 100%;
  max-width: 460px;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
}

.grid-line {
  stroke: var(--vp-c-divider);
  stroke-width: 1;
}

.axis {
  stroke: var(--vp-c-text-3);
  stroke-width: 1.5;
}

.span-line {
  stroke: var(--vp-c-text-3);
  stroke-width: 1.5;
  stroke-dasharray: 4 6;
}

.base {
  stroke: var(--vp-c-brand-1);
  stroke-width: 4;
  stroke-linecap: round;
}

.base-head {
  fill: var(--vp-c-brand-1);
}

.scaled {
  stroke: var(--vp-c-warning-1);
  stroke-width: 4;
  stroke-linecap: round;
}

.scaled-head {
  fill: var(--vp-c-warning-1);
}

.origin {
  fill: var(--vp-c-text-2);
}

.handle {
  fill: var(--vp-c-brand-1);
  stroke: var(--vp-c-bg);
  stroke-width: 2;
  cursor: grab;
}

.handle:active {
  cursor: grabbing;
}

.axis-label {
  fill: var(--vp-c-text-2);
  font-size: 13px;
}

.base-label,
.scaled-label {
  font-size: 14px;
  font-weight: 600;
  font-style: italic;
  paint-order: stroke fill;
  stroke: var(--vp-c-bg-soft);
  stroke-width: 5px;
  stroke-linejoin: round;
}

.base-label {
  fill: var(--vp-c-brand-1);
}

.scaled-label {
  fill: var(--vp-c-warning-1);
}

.vs-values {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  padding: 1rem;
}

.value-row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  border-bottom: 1px solid var(--vp-c-divider);
  padding: 0.55rem 0;
}

.value-row:first-child {
  padding-top: 0;
}

.value-row span {
  color: var(--vp-c-text-2);
}

.value-row strong {
  color: var(--vp-c-text-1);
  font-weight: 600;
  text-align: right;
}

.base-row span,
.base-row strong {
  color: var(--vp-c-brand-1);
}

.scaled-row span,
.scaled-row strong {
  color: var(--vp-c-warning-1);
}

.vs-hint {
  color: var(--vp-c-text-2);
  font-size: 0.82rem;
  line-height: 1.4;
  margin: 0.6rem 0 0;
}

.vs-controls {
  margin-top: 0.75rem;
}

.c-slider {
  width: 100%;
  accent-color: var(--vp-c-brand-1);
}

.c-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-top: 0.5rem;
}

.c-buttons button {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  color: var(--vp-c-text-1);
  cursor: pointer;
  font-size: 0.85rem;
  padding: 0.3rem 0.55rem;
}

.c-buttons button:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

@media (max-width: 720px) {
  .vs-layout {
    grid-template-columns: 1fr;
  }

  .vs-svg {
    max-width: none;
  }
}
</style>
