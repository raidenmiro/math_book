<template>
  <figure class="ig-figure dot-explorer">
    <figcaption v-if="label" class="ig-caption">{{ label }}</figcaption>

    <div class="ig-layout">
      <svg
        ref="svgEl"
        class="ig-canvas ig-canvas--drag"
        viewBox="0 0 360 360"
        :aria-label="`Скалярное произведение векторов a = (${a.x}, ${a.y}) и b = (${b.x}, ${b.y})`"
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

        <path class="angle-arc" :d="arcPath" />

        <!-- проекция a на направление b -->
        <g v-if="showProjection && normB > 0.01">
          <line class="proj-drop" :x1="tipA.x" :y1="tipA.y" :x2="projPoint.x" :y2="projPoint.y" />
          <line class="proj-segment" x1="180" y1="180" :x2="projPoint.x" :y2="projPoint.y" />
        </g>

        <line class="vec-b" x1="180" y1="180" :x2="shaftB.x" :y2="shaftB.y" />
        <polygon class="vec-b-head" :points="headB" />
        <line class="vec-a" x1="180" y1="180" :x2="shaftA.x" :y2="shaftA.y" />
        <polygon class="vec-a-head" :points="headA" />

        <circle class="origin" cx="180" cy="180" r="4" />
        <circle class="handle handle-a" :cx="tipA.x" :cy="tipA.y" r="9" />
        <circle class="handle handle-b" :cx="tipB.x" :cy="tipB.y" r="9" />

        <text class="axis-label" x="334" y="174">x</text>
        <text class="axis-label" x="188" y="34">y</text>
        <text class="vec-a-label" :x="labelA.x" :y="labelA.y" text-anchor="middle">a</text>
        <text class="vec-b-label" :x="labelB.x" :y="labelB.y" text-anchor="middle">b</text>
        <text class="angle-label" :x="angleLabelPos.x" :y="angleLabelPos.y" text-anchor="middle">
          {{ thetaDeg }}°
        </text>
      </svg>

      <div class="ig-panel">
        <div class="ig-stat a-row">
          <span>a</span>
          <strong>({{ fmt(a.x) }}, {{ fmt(a.y) }})</strong>
        </div>
        <div class="ig-stat b-row">
          <span>b</span>
          <strong>({{ fmt(b.x) }}, {{ fmt(b.y) }})</strong>
        </div>
        <div class="ig-stat">
          <span>a·b</span>
          <strong>{{ dotFormula }} = {{ fmt(dot) }}</strong>
        </div>
        <div class="ig-stat">
          <span>θ</span>
          <strong>{{ thetaDeg }}°</strong>
        </div>
        <div class="ig-stat">
          <span>cos θ</span>
          <strong>{{ fmt(cosTheta) }}</strong>
        </div>
        <div class="ig-verdict" :class="verdict.cls">{{ verdict.text }}</div>
      </div>
    </div>

    <div class="ig-controls">
      <button v-for="p in presets" :key="p.label" type="button" class="ig-btn" @click="applyPreset(p)">
        {{ p.label }}
      </button>
      <label class="ig-toggle proj-toggle">
        <input v-model="showProjection" type="checkbox" />
        показать проекцию a на b
      </label>
    </div>
    <p class="ig-hint">Обе стрелки можно двигать — тяните их прямо на графике.</p>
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
  projection?: boolean
}>(), {
  ax: 3,
  ay: 2,
  bx: 3,
  by: -1,
  projection: false,
})

const svgEl = ref<SVGSVGElement | null>(null)
const draggingVec = ref<'a' | 'b' | null>(null)
const grab = ref({ x: 0, y: 0 })
const showProjection = ref(props.projection)

const a = reactive({ x: props.ax, y: props.ay })
const b = reactive({ x: props.bx, y: props.by })

const cx = 180
const cy = 180
const unit = 30
const ticks = [-4, -3, -2, -1, 1, 2, 3, 4]
const origin = { x: cx, y: cy }

const presets = [
  { label: 'сонаправлены', ax: 3, ay: 1.5, bx: 2, by: 1 },
  { label: 'острый угол', ax: 3, ay: 2, bx: 3, by: -1 },
  { label: 'перпендикулярны', ax: 2, ay: 3, bx: 3, by: -2 },
  { label: 'противоположны', ax: 3, ay: 1, bx: -3, by: -1 },
]

function toPx(x: number) { return cx + x * unit }
function toPy(y: number) { return cy - y * unit }

const tipA = computed(() => ({ x: toPx(a.x), y: toPy(a.y) }))
const tipB = computed(() => ({ x: toPx(b.x), y: toPy(b.y) }))

const dot = computed(() => a.x * b.x + a.y * b.y)
const normA = computed(() => Math.hypot(a.x, a.y))
const normB = computed(() => Math.hypot(b.x, b.y))
const cosTheta = computed(() => {
  const d = normA.value * normB.value
  return d < 1e-9 ? 0 : dot.value / d
})
const thetaDeg = computed(() => {
  const c = Math.min(Math.max(cosTheta.value, -1), 1)
  return Math.round(Math.acos(c) * 180 / Math.PI)
})

const dotFormula = computed(() =>
  `${fmt(a.x)}·${wrap(b.x)} + ${fmt(a.y)}·${wrap(b.y)}`
)

const verdict = computed(() => {
  if (normA.value < 0.01 || normB.value < 0.01) return { text: 'Нулевой вектор — направления нет', cls: 'ig-verdict--zero' }
  if (Math.abs(cosTheta.value) < 0.05) return { text: 'a·b ≈ 0 — перпендикулярны: направления не связаны', cls: 'ig-verdict--zero' }
  if (cosTheta.value > 0) return { text: 'a·b > 0 — угол острый: направления похожи', cls: 'ig-verdict--pos' }
  return { text: 'a·b < 0 — угол тупой: направления противоположны', cls: 'ig-verdict--neg' }
})

// проекция a на направление b
const projPoint = computed(() => {
  const nb2 = b.x * b.x + b.y * b.y
  if (nb2 < 1e-9) return { x: cx, y: cy }
  const k = dot.value / nb2
  return { x: toPx(k * b.x), y: toPy(k * b.y) }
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
  const bx2 = to.x - ux * 14
  const by2 = to.y - uy * 14
  return `${to.x},${to.y} ${bx2 - uy * 5.5},${by2 + ux * 5.5} ${bx2 + uy * 5.5},${by2 - ux * 5.5}`
}

const shaftA = computed(() => shaftEnd(tipA.value))
const headA = computed(() => head(tipA.value))
const shaftB = computed(() => shaftEnd(tipB.value))
const headB = computed(() => head(tipB.value))

const angleA = computed(() => Math.atan2(a.y, a.x))
const angleB = computed(() => Math.atan2(b.y, b.x))

const arcPath = computed(() => {
  if (normA.value < 0.01 || normB.value < 0.01) return ''
  const r = 34
  // короткая дуга от b к a
  let start = angleB.value
  let end = angleA.value
  let delta = end - start
  while (delta > Math.PI) delta -= 2 * Math.PI
  while (delta < -Math.PI) delta += 2 * Math.PI
  const sweep = delta > 0 ? 0 : 1
  const sx = cx + r * Math.cos(start)
  const sy = cy - r * Math.sin(start)
  const ex = cx + r * Math.cos(start + delta)
  const ey = cy - r * Math.sin(start + delta)
  return `M ${sx} ${sy} A ${r} ${r} 0 0 ${sweep} ${ex} ${ey}`
})

const angleLabelPos = computed(() => {
  let start = angleB.value
  let delta = angleA.value - start
  while (delta > Math.PI) delta -= 2 * Math.PI
  while (delta < -Math.PI) delta += 2 * Math.PI
  const mid = start + delta / 2
  const r = 56
  return { x: cx + r * Math.cos(mid), y: cy - r * Math.sin(mid) + 4 }
})

function offsetLabel(tip: { x: number; y: number }, offset: number) {
  const dx = tip.x - cx
  const dy = tip.y - cy
  const len = Math.hypot(dx, dy) || 1
  return { x: tip.x - dy / len * offset, y: tip.y + dx / len * offset + 4 }
}

const labelA = computed(() => offsetLabel(tipA.value, 16))
const labelB = computed(() => offsetLabel(tipB.value, 16))

function applyPreset(p: { ax: number; ay: number; bx: number; by: number }) {
  a.x = p.ax
  a.y = p.ay
  b.x = p.bx
  b.y = p.by
}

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

function wrap(v: number) {
  return v < 0 ? `(${fmt(v)})` : fmt(v)
}
</script>

<style scoped>
.angle-arc {
  fill: none;
  stroke: var(--vp-c-warning-1);
  stroke-width: 4;
  stroke-linecap: round;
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

.proj-drop {
  stroke: var(--vp-c-text-3);
  stroke-width: 2;
  stroke-dasharray: 5 5;
}

.proj-segment {
  stroke: var(--vp-c-indigo-1);
  stroke-width: 6;
  stroke-linecap: round;
  opacity: 0.75;
}

.handle-a {
  fill: var(--vp-c-brand-1);
}

.handle-b {
  fill: var(--vp-c-green-1);
}

.vec-a-label,
.vec-b-label,
.angle-label {
  font-size: 14px;
  font-weight: 600;
  paint-order: stroke fill;
  stroke: var(--vp-c-bg-soft);
  stroke-width: 5px;
  stroke-linejoin: round;
}

.vec-a-label {
  fill: var(--vp-c-brand-1);
  font-style: italic;
}

.vec-b-label {
  fill: var(--vp-c-green-1);
  font-style: italic;
}

.angle-label {
  fill: var(--vp-c-warning-1);
}

.a-row span,
.a-row strong {
  color: var(--vp-c-brand-1);
}

.b-row span,
.b-row strong {
  color: var(--vp-c-green-1);
}

.proj-toggle input {
  accent-color: var(--vp-c-indigo-1);
}
</style>
