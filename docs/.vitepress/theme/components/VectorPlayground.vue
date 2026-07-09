<template>
  <figure class="ig-figure vector-playground">
    <figcaption v-if="label" class="ig-caption">{{ label }}</figcaption>

    <div class="ig-layout">
      <svg
        ref="svgEl"
        class="ig-canvas ig-canvas--drag"
        viewBox="0 0 360 360"
        :aria-label="`Вектор (${vx}, ${vy}) на координатной плоскости`"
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

        <line class="x-line" x1="180" y1="180" :x2="tip.x" y2="180" />
        <line class="y-line" :x1="tip.x" y1="180" :x2="tip.x" :y2="tip.y" />

        <line class="vector" x1="180" y1="180" :x2="shaft.x" :y2="shaft.y" />
        <polygon class="vector-head" :points="arrowHead" />

        <circle class="origin" cx="180" cy="180" r="4" />
        <circle class="handle" :cx="tip.x" :cy="tip.y" r="9" />

        <text class="axis-label" x="334" y="174">x</text>
        <text class="axis-label" x="188" y="34">y</text>

        <text class="coord-label" :x="coordLabelPos.x" :y="coordLabelPos.y" :text-anchor="coordLabelPos.anchor">
          ({{ fmt(vx) }}, {{ fmt(vy) }})
        </text>
        <text v-if="vx !== 0" class="x-comp-label" :x="(180 + tip.x) / 2" :y="vy >= 0 ? 198 : 166" text-anchor="middle">
          {{ fmt(vx) }}
        </text>
        <text v-if="vy !== 0" class="y-comp-label" :x="vx >= 0 ? tip.x + 8 : tip.x - 8" :y="(180 + tip.y) / 2" :text-anchor="vx >= 0 ? 'start' : 'end'">
          {{ fmt(vy) }}
        </text>
      </svg>

      <div class="ig-panel">
        <div class="ig-stat">
          <span>Вектор</span>
          <strong>({{ fmt(vx) }}, {{ fmt(vy) }})</strong>
        </div>
        <div class="ig-stat x-row">
          <span>Шаг по x</span>
          <strong>{{ fmt(vx) }}</strong>
        </div>
        <div class="ig-stat y-row">
          <span>Шаг по y</span>
          <strong>{{ fmt(vy) }}</strong>
        </div>
        <div class="ig-stat">
          <span>‖v‖ = √(x² + y²)</span>
          <strong>√{{ fmt(normSq) }} ≈ {{ fmt(norm) }}</strong>
        </div>
        <div class="ig-stat">
          <span>Угол с осью x</span>
          <strong>{{ angleDeg }}°</strong>
        </div>
      </div>
    </div>

    <div class="ig-controls">
      <button v-for="p in presets" :key="p.label" type="button" class="ig-btn" @click="setVector(p.x, p.y)">
        {{ p.label }}
      </button>
    </div>
    <p class="ig-hint">Стрелку можно двигать — тяните её прямо на графике.</p>
  </figure>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

const props = withDefaults(defineProps<{
  x?: number
  y?: number
  label?: string
}>(), {
  x: 3,
  y: 2,
})

const svgEl = ref<SVGSVGElement | null>(null)
const dragging = ref(false)
const grab = ref({ x: 0, y: 0 })
const vx = ref(props.x)
const vy = ref(props.y)

const cx = 180
const cy = 180
const unit = 30 // px per 1
const ticks = [-4, -3, -2, -1, 1, 2, 3, 4]

const presets = [
  { label: '(3, 4)', x: 3, y: 4 },
  { label: '(4, 0)', x: 4, y: 0 },
  { label: '(0, 3)', x: 0, y: 3 },
  { label: '(−2, 3)', x: -2, y: 3 },
  { label: '(−3, −3)', x: -3, y: -3 },
]

function toPx(x: number) { return cx + x * unit }
function toPy(y: number) { return cy - y * unit }

const tip = computed(() => ({ x: toPx(vx.value), y: toPy(vy.value) }))

// shaft ends slightly before the tip so the arrowhead is not overdrawn
const shaft = computed(() => {
  const dx = tip.value.x - cx
  const dy = tip.value.y - cy
  const len = Math.hypot(dx, dy)
  if (len < 1) return { x: cx, y: cy }
  const k = Math.max(len - 10, 0) / len
  return { x: cx + dx * k, y: cy + dy * k }
})

const arrowHead = computed(() => {
  const dx = tip.value.x - cx
  const dy = tip.value.y - cy
  const len = Math.hypot(dx, dy)
  if (len < 1) return ''
  const ux = dx / len
  const uy = dy / len
  const bx = tip.value.x - ux * 14
  const by = tip.value.y - uy * 14
  return `${tip.value.x},${tip.value.y} ${bx - uy * 5.5},${by + ux * 5.5} ${bx + uy * 5.5},${by - ux * 5.5}`
})

const normSq = computed(() => vx.value * vx.value + vy.value * vy.value)
const norm = computed(() => Math.sqrt(normSq.value))
const angleDeg = computed(() => {
  if (vx.value === 0 && vy.value === 0) return 0
  let deg = Math.atan2(vy.value, vx.value) * 180 / Math.PI
  if (deg < 0) deg += 360
  return Math.round(deg)
})

const coordLabelPos = computed(() => {
  const { x, y } = tip.value
  const yPos = y <= cy ? y - 16 : y + 28
  if (x + 90 < 350) return { x: x + 12, y: yPos, anchor: 'start' }
  return { x: x - 12, y: yPos, anchor: 'end' }
})

function setVector(x: number, y: number) {
  vx.value = x
  vy.value = y
}

function startDrag(e: PointerEvent) {
  const p = eventPoint(e)
  if (!p) return
  dragging.value = true
  // ухватились за стрелку — двигаем её без прыжка, сохраняя точку захвата
  const near = distToSegment(p, { x: cx, y: cy }, tip.value) < 24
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
.vector {
  stroke: var(--vp-c-brand-1);
  stroke-width: 4;
  stroke-linecap: round;
}

.vector-head {
  fill: var(--vp-c-brand-1);
}

.x-line {
  stroke: var(--vp-c-green-1);
  stroke-dasharray: 6 5;
  stroke-width: 2.5;
}

.y-line {
  stroke: var(--vp-c-indigo-1);
  stroke-dasharray: 6 5;
  stroke-width: 2.5;
}

.handle {
  fill: var(--vp-c-brand-1);
}

.coord-label,
.x-comp-label,
.y-comp-label {
  font-size: 13px;
  font-weight: 600;
  paint-order: stroke fill;
  stroke: var(--vp-c-bg-soft);
  stroke-width: 5px;
  stroke-linejoin: round;
}

.coord-label {
  fill: var(--vp-c-text-1);
}

.x-comp-label {
  fill: var(--vp-c-green-1);
}

.y-comp-label {
  fill: var(--vp-c-indigo-1);
}

.x-row span,
.x-row strong {
  color: var(--vp-c-green-1);
}

.y-row span,
.y-row strong {
  color: var(--vp-c-indigo-1);
}
</style>
