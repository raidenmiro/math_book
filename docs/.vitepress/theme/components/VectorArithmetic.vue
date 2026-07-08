<template>
  <figure class="vector-arithmetic">
    <figcaption v-if="label" class="va-label">{{ label }}</figcaption>

    <div class="va-layout">
      <svg
        ref="svgEl"
        class="va-svg"
        viewBox="0 0 360 360"
        :aria-label="`Сумма и разность векторов a = (${a.x}, ${a.y}) и b = (${b.x}, ${b.y})`"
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

        <!-- ghost: b, перенесённый в конец a (сложение) -->
        <g v-if="mode === 'add'">
          <line class="ghost-b" :x1="tipA.x" :y1="tipA.y" :x2="tipR.x" :y2="tipR.y" />
          <line class="ghost-a" :x1="tipB.x" :y1="tipB.y" :x2="tipR.x" :y2="tipR.y" />
        </g>
        <!-- разность: стрелка из конца b в конец a -->
        <g v-else>
          <line class="result" :x1="tipB.x" :y1="tipB.y" :x2="diffShaft.x" :y2="diffShaft.y" />
          <polygon class="result-head" :points="diffHead" />
        </g>

        <line class="vec-a" x1="180" y1="180" :x2="shaftA.x" :y2="shaftA.y" />
        <polygon class="vec-a-head" :points="headA" />
        <line class="vec-b" x1="180" y1="180" :x2="shaftB.x" :y2="shaftB.y" />
        <polygon class="vec-b-head" :points="headB" />

        <g v-if="mode === 'add'">
          <line class="result" x1="180" y1="180" :x2="shaftR.x" :y2="shaftR.y" />
          <polygon class="result-head" :points="headR" />
        </g>

        <circle class="origin" cx="180" cy="180" r="4" />
        <circle class="handle handle-a" :cx="tipA.x" :cy="tipA.y" r="9" />
        <circle class="handle handle-b" :cx="tipB.x" :cy="tipB.y" r="9" />

        <text class="axis-label" x="334" y="174">x</text>
        <text class="axis-label" x="188" y="34">y</text>
        <text class="vec-a-label" :x="labelA.x" :y="labelA.y" text-anchor="middle">a</text>
        <text class="vec-b-label" :x="labelB.x" :y="labelB.y" text-anchor="middle">b</text>
        <text v-if="mode === 'add'" class="result-label" :x="labelR.x" :y="labelR.y" text-anchor="middle">a + b</text>
        <text v-else class="result-label" :x="labelD.x" :y="labelD.y" text-anchor="middle">a − b</text>
      </svg>

      <div class="va-values">
        <div class="value-row a-row">
          <span>a</span>
          <strong>({{ fmt(a.x) }}, {{ fmt(a.y) }})</strong>
        </div>
        <div class="value-row b-row">
          <span>b</span>
          <strong>({{ fmt(b.x) }}, {{ fmt(b.y) }})</strong>
        </div>
        <div class="value-row result-row">
          <span>{{ mode === 'add' ? 'a + b' : 'a − b' }}</span>
          <strong>({{ fmt(result.x) }}, {{ fmt(result.y) }})</strong>
        </div>
        <p class="va-hint">
          {{ mode === 'add'
            ? 'Пунктир — те же векторы, перенесённые параллельно: два пути в одну точку.'
            : 'a − b — стрелка из конца b в конец a: то, что нужно прибавить к b, чтобы получить a.' }}
        </p>
      </div>
    </div>

    <div class="va-controls">
      <button type="button" :class="{ active: mode === 'add' }" @click="mode = 'add'">a + b</button>
      <button type="button" :class="{ active: mode === 'sub' }" @click="mode = 'sub'">a − b</button>
    </div>
  </figure>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'

const props = withDefaults(defineProps<{
  ax?: number
  ay?: number
  bx?: number
  by?: number
  label?: string
}>(), {
  ax: 3,
  ay: 1,
  bx: 1,
  by: 2,
})

const svgEl = ref<SVGSVGElement | null>(null)
const draggingVec = ref<'a' | 'b' | null>(null)
const grab = ref({ x: 0, y: 0 })
const mode = ref<'add' | 'sub'>('add')

const a = reactive({ x: props.ax, y: props.ay })
const b = reactive({ x: props.bx, y: props.by })

const cx = 180
const cy = 180
const unit = 30
const ticks = [-4, -3, -2, -1, 1, 2, 3, 4]

function toPx(x: number) { return cx + x * unit }
function toPy(y: number) { return cy - y * unit }

const tipA = computed(() => ({ x: toPx(a.x), y: toPy(a.y) }))
const tipB = computed(() => ({ x: toPx(b.x), y: toPy(b.y) }))
const result = computed(() => mode.value === 'add'
  ? { x: a.x + b.x, y: a.y + b.y }
  : { x: a.x - b.x, y: a.y - b.y })
const tipR = computed(() => ({ x: toPx(a.x + b.x), y: toPy(a.y + b.y) }))

function shaftEnd(from: { x: number; y: number }, to: { x: number; y: number }) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy)
  if (len < 1) return { ...from }
  const k = Math.max(len - 10, 0) / len
  return { x: from.x + dx * k, y: from.y + dy * k }
}

function head(from: { x: number; y: number }, to: { x: number; y: number }) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy)
  if (len < 1) return ''
  const ux = dx / len
  const uy = dy / len
  const bx2 = to.x - ux * 14
  const by2 = to.y - uy * 14
  return `${to.x},${to.y} ${bx2 - uy * 5.5},${by2 + ux * 5.5} ${bx2 + uy * 5.5},${by2 - ux * 5.5}`
}

const origin = { x: cx, y: cy }
const shaftA = computed(() => shaftEnd(origin, tipA.value))
const headA = computed(() => head(origin, tipA.value))
const shaftB = computed(() => shaftEnd(origin, tipB.value))
const headB = computed(() => head(origin, tipB.value))
const shaftR = computed(() => shaftEnd(origin, tipR.value))
const headR = computed(() => head(origin, tipR.value))
const diffShaft = computed(() => shaftEnd(tipB.value, tipA.value))
const diffHead = computed(() => head(tipB.value, tipA.value))

function midLabel(from: { x: number; y: number }, to: { x: number; y: number }, offset = 14) {
  const mx = (from.x + to.x) / 2
  const my = (from.y + to.y) / 2
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy) || 1
  // сдвиг перпендикулярно вектору, чтобы подпись не лежала на линии
  return { x: mx - dy / len * offset, y: my + dx / len * offset + 4 }
}

const labelA = computed(() => midLabel(origin, tipA.value))
const labelB = computed(() => midLabel(origin, tipB.value))
const labelR = computed(() => midLabel(origin, tipR.value, -16))
const labelD = computed(() => midLabel(tipB.value, tipA.value, -16))

function startDrag(e: PointerEvent) {
  const p = eventPoint(e)
  if (!p) return
  // выбираем вектор по близости к самому древку, а не только к кончику
  const dA = distToSegment(p, origin, tipA.value)
  const dB = distToSegment(p, origin, tipB.value)
  draggingVec.value = dA <= dB ? 'a' : 'b'
  const target = draggingVec.value === 'a' ? a : b
  // если ухватились за стрелку — запоминаем смещение, чтобы она не прыгала
  const near = Math.min(dA, dB) < 24
  const pd = { x: (p.sx - cx) / unit, y: (cy - p.sy) / unit }
  grab.value = near ? { x: target.x - pd.x, y: target.y - pd.y } : { x: 0, y: 0 }
  ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
  updateVector(e)
}
function onDrag(e: PointerEvent) {
  if (!draggingVec.value) return
  updateVector(e)
}
function stopDrag() {
  draggingVec.value = null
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
  if (!p || !draggingVec.value) return
  const target = draggingVec.value === 'a' ? a : b
  target.x = clamp(Math.round(((p.sx - cx) / unit + grab.value.x) * 2) / 2, -4.5, 4.5)
  target.y = clamp(Math.round(((cy - p.sy) / unit + grab.value.y) * 2) / 2, -4.5, 4.5)
}

function clamp(v: number, min: number, max: number) {
  return Math.min(Math.max(v, min), max)
}

function fmt(v: number) {
  return Number(v.toFixed(2)).toString().replace('-', '−')
}
</script>

<style scoped>
.vector-arithmetic {
  margin: 1.75rem 0;
}

.va-label {
  color: var(--vp-c-text-2);
  font-size: 0.9rem;
  font-style: italic;
  margin-bottom: 0.5rem;
}

.va-layout {
  display: grid;
  grid-template-columns: minmax(260px, 1fr) minmax(180px, 240px);
  gap: 1rem;
  align-items: center;
}

.va-svg {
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

.vec-a {
  stroke: var(--vp-c-brand-1);
  stroke-width: 4;
  stroke-linecap: round;
}

.vec-a-head {
  fill: var(--vp-c-brand-1);
}

.vec-b {
  stroke: var(--vp-c-green-1);
  stroke-width: 4;
  stroke-linecap: round;
}

.vec-b-head {
  fill: var(--vp-c-green-1);
}

.ghost-b {
  stroke: var(--vp-c-green-1);
  stroke-width: 2.5;
  stroke-dasharray: 6 5;
  opacity: 0.7;
}

.ghost-a {
  stroke: var(--vp-c-brand-1);
  stroke-width: 2.5;
  stroke-dasharray: 6 5;
  opacity: 0.7;
}

.result {
  stroke: var(--vp-c-warning-1);
  stroke-width: 4;
  stroke-linecap: round;
}

.result-head {
  fill: var(--vp-c-warning-1);
}

.origin {
  fill: var(--vp-c-text-2);
}

.handle {
  stroke: var(--vp-c-bg);
  stroke-width: 2;
  cursor: grab;
}

.handle:active {
  cursor: grabbing;
}

.handle-a {
  fill: var(--vp-c-brand-1);
}

.handle-b {
  fill: var(--vp-c-green-1);
}

.axis-label {
  fill: var(--vp-c-text-2);
  font-size: 13px;
}

.vec-a-label,
.vec-b-label,
.result-label {
  font-size: 14px;
  font-weight: 600;
  font-style: italic;
  paint-order: stroke fill;
  stroke: var(--vp-c-bg-soft);
  stroke-width: 5px;
  stroke-linejoin: round;
}

.vec-a-label {
  fill: var(--vp-c-brand-1);
}

.vec-b-label {
  fill: var(--vp-c-green-1);
}

.result-label {
  fill: var(--vp-c-warning-1);
}

.va-values {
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

.a-row span,
.a-row strong {
  color: var(--vp-c-brand-1);
}

.b-row span,
.b-row strong {
  color: var(--vp-c-green-1);
}

.result-row span,
.result-row strong {
  color: var(--vp-c-warning-1);
}

.va-hint {
  color: var(--vp-c-text-2);
  font-size: 0.82rem;
  line-height: 1.4;
  margin: 0.6rem 0 0;
}

.va-controls {
  display: flex;
  gap: 0.4rem;
  margin-top: 0.75rem;
}

.va-controls button {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  color: var(--vp-c-text-1);
  cursor: pointer;
  font-size: 0.85rem;
  padding: 0.3rem 0.7rem;
}

.va-controls button:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.va-controls button.active {
  background: var(--vp-c-brand-soft);
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
  font-weight: 600;
}

@media (max-width: 720px) {
  .va-layout {
    grid-template-columns: 1fr;
  }

  .va-svg {
    max-width: none;
  }
}
</style>
