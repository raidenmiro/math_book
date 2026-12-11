<template>
  <figure class="ig-figure unit-vector-explorer">
    <figcaption v-if="label" class="ig-caption">
      {{ label }}
    </figcaption>

    <div class="ig-layout">
      <svg
        ref="svgEl"
        class="ig-canvas ig-canvas--drag"
        viewBox="0 0 360 360"
        :aria-label="`Вектор (${fmt(vx)}, ${fmt(vy)}) и его нормированная версия`"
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

        <!-- единичная окружность: все векторы длины 1 -->
        <circle class="unit-circle" :cx="cx" :cy="cy" :r="unit" />

        <line class="vector" x1="180" y1="180" :x2="shaft.x" :y2="shaft.y" />
        <polygon class="vector-head" :points="arrowHead" />

        <template v-if="hatTip">
          <line class="hat-vector" x1="180" y1="180" :x2="hatShaft.x" :y2="hatShaft.y" />
          <polygon class="hat-head" :points="hatArrowHead" />
        </template>

        <circle class="origin" cx="180" cy="180" r="4" />
        <circle class="handle" :cx="tip.x" :cy="tip.y" r="6.5" />

        <text class="axis-label" x="334" y="174">x</text>
        <text class="axis-label" x="188" y="34">y</text>
        <text class="coord-label" :x="coordLabelPos.x" :y="coordLabelPos.y" :text-anchor="coordLabelPos.anchor">
          v = ({{ fmt(vx) }}, {{ fmt(vy) }})
        </text>
        <text v-if="hatTip" class="hat-label" :x="hatLabelPos.x" :y="hatLabelPos.y" :text-anchor="hatLabelPos.anchor">
          v̂
        </text>
      </svg>

      <div class="ig-panel">
        <div class="ig-stat">
          <span>Вектор v</span>
          <strong>({{ fmt(vx) }}, {{ fmt(vy) }})</strong>
        </div>
        <div class="ig-stat">
          <span>‖v‖</span>
          <strong>{{ fmt(norm) }}</strong>
        </div>
        <div class="ig-stat hat-row">
          <span>v̂ = v / ‖v‖</span>
          <strong v-if="norm > 0">({{ fmt(vx / norm) }}, {{ fmt(vy / norm) }})</strong>
          <strong v-else>—</strong>
        </div>
        <div class="ig-stat hat-row">
          <span>‖v̂‖</span>
          <strong v-if="norm > 0">1</strong>
          <strong v-else>нормировать нечего</strong>
        </div>
      </div>
    </div>
    <TryList :tries="tries" />
    <p class="ig-hint">
      Стрелку можно двигать — тяните её прямо на графике.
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
  label?: string
}>(), {
  x: 2.4,
  y: 1.8,
})

const svgEl = ref<SVGSVGElement | null>(null)
const dragging = ref(false)
const grab = ref({ x: 0, y: 0 })
const vx = ref(props.x)
const vy = ref(props.y)

const cx = 180
const cy = 180
const unit = 45
const ticks = [-3, -2, -1, 1, 2, 3]

function toPx(x: number) { return cx + x * unit }
function toPy(y: number) { return cy - y * unit }

const tip = computed(() => ({ x: toPx(vx.value), y: toPy(vy.value) }))
const norm = computed(() => Math.hypot(vx.value, vy.value))

const hatTip = computed(() => {
  if (norm.value < 0.05) return null
  return { x: toPx(vx.value / norm.value), y: toPy(vy.value / norm.value) }
})

function shaftFor(target: { x: number; y: number }, cut: number) {
  const dx = target.x - cx
  const dy = target.y - cy
  const len = Math.hypot(dx, dy)
  if (len < 1) return { x: cx, y: cy }
  const k = Math.max(len - cut, 0) / len
  return { x: cx + dx * k, y: cy + dy * k }
}

function headFor(target: { x: number; y: number }, size: number) {
  const dx = target.x - cx
  const dy = target.y - cy
  const len = Math.hypot(dx, dy)
  if (len < 1) return ''
  const ux = dx / len
  const uy = dy / len
  const bx = target.x - ux * size
  const by = target.y - uy * size
  const w = size * 0.4
  return `${target.x},${target.y} ${bx - uy * w},${by + ux * w} ${bx + uy * w},${by - ux * w}`
}

const shaft = computed(() => shaftFor(tip.value, 10))
const arrowHead = computed(() => headFor(tip.value, 14))
const hatShaft = computed(() => (hatTip.value ? shaftFor(hatTip.value, 8) : { x: cx, y: cy }))
const hatArrowHead = computed(() => (hatTip.value ? headFor(hatTip.value, 12) : ''))

const coordLabelPos = computed(() => {
  const { x, y } = tip.value
  const yPos = y <= cy ? y - 16 : y + 28
  if (x + 110 < 350) return { x: x + 12, y: yPos, anchor: 'start' }
  return { x: x - 12, y: yPos, anchor: 'end' }
})

const hatLabelPos = computed(() => {
  if (!hatTip.value) return { x: 0, y: 0, anchor: 'start' }
  const { x, y } = hatTip.value
  return { x: x + (x >= cx ? -14 : 14), y: y + (y <= cy ? 20 : -12), anchor: 'middle' }
})

function startDrag(e: PointerEvent) {
  const p = eventPoint(e)
  if (!p) return
  dragging.value = true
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
  vx.value = clamp(Math.round(((p.sx - cx) / unit + grab.value.x) * 10) / 10, -3.2, 3.2)
  vy.value = clamp(Math.round(((cy - p.sy) / unit + grab.value.y) * 10) / 10, -3.2, 3.2)
}

function clamp(v: number, min: number, max: number) {
  return Math.min(Math.max(v, min), max)
}

function fmt(v: number) {
  return Number(v.toFixed(2)).toString().replace('-', '−')
}

// «Попробуй»: короткие наблюдения, которые стоит сделать руками
const tries = useTries('unit-vector-explorer', [
  { id: 'up', text: 'Поставь <i>v</i> = (0, 3). Чему равен <i>v̂</i>?', check: () => vx.value === 0 && vy.value === 3 },
  { id: 'dir', text: 'Найди <i>v</i>, для которого <i>v̂</i> = (0.6, 0.8). Сколько таких <i>v</i>?', check: () => vx.value > 0 && Math.abs(vx.value * 0.8 - vy.value * 0.6) < 1e-9 },
  { id: 'short', text: 'Сожми <i>v</i> до длины меньше 1: теперь <i>v̂</i> длиннее самого <i>v</i>.', check: () => Math.hypot(vx.value, vy.value) > 0 && Math.hypot(vx.value, vy.value) < 1 },
], computed(() => !!dragging.value))
</script>

<style scoped>
.unit-circle {
  fill: none;
  stroke: var(--vp-c-green-1);
  stroke-width: 1.5;
  stroke-dasharray: 6 5;
  opacity: 0.7;
}

.vector {
  stroke: var(--vp-c-brand-1);
  stroke-width: 2.5;
  stroke-linecap: round;
  opacity: 0.55;
}

.vector-head {
  fill: var(--vp-c-brand-1);
  opacity: 0.55;
}

.hat-vector {
  stroke: var(--vp-c-green-1);
  stroke-width: 5;
  stroke-linecap: round;
}

.hat-head {
  fill: var(--vp-c-green-1);
}

.handle {
  fill: var(--vp-c-brand-1);
}

.coord-label,
.hat-label {
  font-size: 13px;
  font-weight: 600;
  paint-order: stroke fill;
  stroke: var(--vp-c-bg);
  stroke-width: 5px;
  stroke-linejoin: round;
}

.coord-label {
  fill: var(--vp-c-text-1);
}

.hat-label {
  fill: var(--vp-c-green-1);
  font-size: 15px;
}

.hat-row span,
.hat-row strong {
  color: var(--vp-c-green-1);
}
</style>
