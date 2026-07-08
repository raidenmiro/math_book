<template>
  <figure class="norm-explorer">
    <figcaption v-if="label" class="ne-label">{{ label }}</figcaption>

    <div class="ne-layout">
      <svg
        ref="svgEl"
        class="ne-svg"
        viewBox="0 0 360 360"
        :aria-label="`Вектор (${fmt(vx)}, ${fmt(vy)}) и его нормы L1, L2, L∞`"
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

        <!-- «окружность» выбранной нормы через конец вектора -->
        <polygon v-if="mode === 'l1' && r1 > 0" class="iso iso-l1" :points="diamondPoints" />
        <circle v-if="mode === 'l2' && r2 > 0" class="iso iso-l2" :cx="cx" :cy="cy" :r="r2 * unit" />
        <rect
          v-if="mode === 'linf' && rInf > 0" class="iso iso-linf"
          :x="cx - rInf * unit" :y="cy - rInf * unit"
          :width="2 * rInf * unit" :height="2 * rInf * unit"
        />

        <line class="vector" x1="180" y1="180" :x2="shaft.x" :y2="shaft.y" />
        <polygon class="vector-head" :points="arrowHead" />

        <!-- маршрут путника выбранной нормы -->
        <polyline v-if="pathStr" class="walk-path" :class="'walk-' + mode" :points="pathStr" />
        <circle
          v-for="(p, i) in stopDots" :key="'stop' + i"
          class="stop-dot" :class="'walk-' + mode" :cx="p.x" :cy="p.y" r="3"
        />

        <circle class="origin" cx="180" cy="180" r="4" />
        <circle class="handle" :cx="tip.x" :cy="tip.y" r="9" />

        <text v-if="walker" class="walker" :x="walker.x" :y="walker.y - 7" text-anchor="middle">
          {{ activeMode.emoji }}
        </text>

        <text class="axis-label" x="334" y="174">x</text>
        <text class="axis-label" x="188" y="34">y</text>
        <text class="coord-label" :x="coordLabelPos.x" :y="coordLabelPos.y" :text-anchor="coordLabelPos.anchor">
          ({{ fmt(vx) }}, {{ fmt(vy) }})
        </text>
      </svg>

      <div class="ne-side">
        <div class="ne-values">
          <div class="value-row l1-row" :class="{ active: mode === 'l1' }">
            <span>‖v‖₁ = |x| + |y|</span>
            <strong>{{ fmt(r1) }}</strong>
          </div>
          <div class="value-row l2-row" :class="{ active: mode === 'l2' }">
            <span>‖v‖₂ = √(x² + y²)</span>
            <strong>{{ fmt(r2) }}</strong>
          </div>
          <div class="value-row linf-row" :class="{ active: mode === 'linf' }">
            <span>‖v‖∞ = max(|x|, |y|)</span>
            <strong>{{ fmt(rInf) }}</strong>
          </div>
        </div>

        <div class="ne-controls">
          <button
            v-for="m in modes" :key="m.id"
            type="button" :class="['mode-' + m.id, { active: mode === m.id }]"
            @click="mode = m.id"
          >
            {{ m.title }}
          </button>
        </div>

        <p class="ne-hint">{{ activeMode.hint }}</p>
      </div>
    </div>
  </figure>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(defineProps<{
  x?: number
  y?: number
  label?: string
}>(), {
  x: 3,
  y: 2,
})

type Mode = 'l1' | 'l2' | 'linf'
type Pt = { x: number; y: number }

const svgEl = ref<SVGSVGElement | null>(null)
const dragging = ref(false)
const grab = ref({ x: 0, y: 0 })
const vx = ref(props.x)
const vy = ref(props.y)
const mode = ref<Mode>('l1')

const cx = 180
const cy = 180
const unit = 30
const ticks = [-4, -3, -2, -1, 1, 2, 3, 4]
const eps = 1e-9

const modes: { id: Mode; title: string; emoji: string; hint: string }[] = [
  { id: 'l1', title: 'L1 · таксист', emoji: '🚕', hint: 'Такси едет только по улицам-линиям сетки и платит за каждый квартал: |x| + |y|. «Окружность» таксиста — ромб.' },
  { id: 'l2', title: 'L2 · птица', emoji: '🕊️', hint: 'Птица летит по прямой — теорема Пифагора: √(x² + y²). «Окружность» птицы — привычный круг.' },
  { id: 'linf', title: 'L∞ · король', emoji: '♚', hint: 'Король шагает по клеткам, диагональный ход продвигает сразу по обеим осям — короткая координата достаётся «бесплатно». Ходов нужно max(|x|, |y|); его «окружность» — квадрат.' },
]

const activeMode = computed(() => modes.find((m) => m.id === mode.value)!)

function toPx(x: number) { return cx + x * unit }
function toPy(y: number) { return cy - y * unit }

const tip = computed(() => ({ x: toPx(vx.value), y: toPy(vy.value) }))

const r1 = computed(() => Math.abs(vx.value) + Math.abs(vy.value))
const r2 = computed(() => Math.hypot(vx.value, vy.value))
const rInf = computed(() => Math.max(Math.abs(vx.value), Math.abs(vy.value)))

const diamondPoints = computed(() => {
  const r = r1.value * unit
  return `${cx + r},${cy} ${cx},${cy - r} ${cx - r},${cy} ${cx},${cy + r}`
})

// --- маршруты путников (в математических координатах) ---

// такси: лесенка из кварталов — чередуем шаги ≤1 по x и по y
function taxiPath(): Pt[] {
  const pts: Pt[] = [{ x: 0, y: 0 }]
  let rx = vx.value
  let ry = vy.value
  let px = 0
  let py = 0
  while (Math.abs(rx) > eps || Math.abs(ry) > eps) {
    if (Math.abs(rx) > eps) {
      const s = Math.sign(rx) * Math.min(1, Math.abs(rx))
      px += s
      rx -= s
      pts.push({ x: px, y: py })
    }
    if (Math.abs(ry) > eps) {
      const s = Math.sign(ry) * Math.min(1, Math.abs(ry))
      py += s
      ry -= s
      pts.push({ x: px, y: py })
    }
  }
  return pts
}

// король: диагональные ходы, пока живы обе координаты, затем прямые
function kingPath(): Pt[] {
  const pts: Pt[] = [{ x: 0, y: 0 }]
  let rx = vx.value
  let ry = vy.value
  let px = 0
  let py = 0
  while (Math.abs(rx) > eps && Math.abs(ry) > eps) {
    const step = Math.min(1, Math.abs(rx), Math.abs(ry))
    px += Math.sign(rx) * step
    py += Math.sign(ry) * step
    rx -= Math.sign(rx) * step
    ry -= Math.sign(ry) * step
    pts.push({ x: px, y: py })
  }
  while (Math.abs(rx) > eps) {
    const s = Math.sign(rx) * Math.min(1, Math.abs(rx))
    px += s
    rx -= s
    pts.push({ x: px, y: py })
  }
  while (Math.abs(ry) > eps) {
    const s = Math.sign(ry) * Math.min(1, Math.abs(ry))
    py += s
    ry -= s
    pts.push({ x: px, y: py })
  }
  return pts
}

const pathPts = computed<Pt[]>(() => {
  let pts: Pt[]
  if (mode.value === 'l1') pts = taxiPath()
  else if (mode.value === 'linf') pts = kingPath()
  else pts = [{ x: 0, y: 0 }, { x: vx.value, y: vy.value }]
  return pts.map((p) => ({ x: toPx(p.x), y: toPy(p.y) }))
})

const pathStr = computed(() => {
  if (pathPts.value.length < 2) return ''
  return pathPts.value.map((p) => `${p.x},${p.y}`).join(' ')
})

// остановки дискретных путников: перекрёстки такси и клетки короля
const stopDots = computed(() => {
  if (mode.value === 'l2') return []
  return pathPts.value.slice(1, -1)
})

// --- анимация путника вдоль маршрута ---

const progress = ref(0) // пройдено, px
const walkerVisible = ref(true)
let raf = 0
let lastTs = 0
let reducedMotion = false

const segLens = computed(() => {
  const lens: number[] = []
  for (let i = 1; i < pathPts.value.length; i++) {
    lens.push(Math.hypot(pathPts.value[i].x - pathPts.value[i - 1].x, pathPts.value[i].y - pathPts.value[i - 1].y))
  }
  return lens
})

const totalLen = computed(() => segLens.value.reduce((a, b) => a + b, 0))

const walker = computed(() => {
  const pts = pathPts.value
  if (pts.length < 2 || totalLen.value < 1) return null
  if (!walkerVisible.value) return null
  let d = Math.min(progress.value, totalLen.value)
  for (let i = 0; i < segLens.value.length; i++) {
    const len = segLens.value[i]
    if (d <= len || i === segLens.value.length - 1) {
      const k = len > 0 ? Math.min(d / len, 1) : 1
      return {
        x: pts[i].x + (pts[i + 1].x - pts[i].x) * k,
        y: pts[i].y + (pts[i + 1].y - pts[i].y) * k,
      }
    }
    d -= len
  }
  return pts[pts.length - 1]
})

const SPEED = 110 // px в секунду
const PAUSE = 0.9 // пауза на финише, сек

function tick(ts: number) {
  const dt = lastTs ? (ts - lastTs) / 1000 : 0
  lastTs = ts
  if (!dragging.value && totalLen.value > 1) {
    progress.value += SPEED * dt
    if (progress.value > totalLen.value + SPEED * PAUSE) progress.value = 0
  }
  raf = requestAnimationFrame(tick)
}

onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reducedMotion) {
    progress.value = Number.MAX_SAFE_INTEGER // путник стоит на финише
  } else {
    raf = requestAnimationFrame(tick)
  }
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
})

watch([vx, vy, mode], () => {
  if (!reducedMotion) progress.value = 0
})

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

const coordLabelPos = computed(() => {
  const { x, y } = tip.value
  const yPos = y <= cy ? y - 16 : y + 28
  if (x + 90 < 350) return { x: x + 12, y: yPos, anchor: 'start' }
  return { x: x - 12, y: yPos, anchor: 'end' }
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
function distToSegment(p: { sx: number; sy: number }, s: Pt, t: Pt) {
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
.norm-explorer {
  margin: 1.75rem 0;
}

.ne-label {
  color: var(--vp-c-text-2);
  font-size: 0.9rem;
  font-style: italic;
  margin-bottom: 0.5rem;
}

.ne-layout {
  display: grid;
  grid-template-columns: minmax(260px, 1fr) minmax(190px, 260px);
  gap: 1rem;
  align-items: center;
}

.ne-svg {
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

.iso {
  fill: none;
  stroke-width: 2;
  stroke-dasharray: 7 5;
  opacity: 0.85;
}

.iso-l1 { stroke: var(--vp-c-green-1); }
.iso-l2 { stroke: var(--vp-c-brand-1); }
.iso-linf { stroke: var(--vp-c-warning-1); }

.walk-path {
  fill: none;
  stroke-width: 4;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0.9;
}

.walk-path.walk-l2 {
  stroke-width: 7;
  opacity: 0.35;
}

polyline.walk-l1 { stroke: var(--vp-c-green-1); }
polyline.walk-l2 { stroke: var(--vp-c-brand-1); }
polyline.walk-linf { stroke: var(--vp-c-warning-1); }

.stop-dot {
  stroke: var(--vp-c-bg-soft);
  stroke-width: 1.5;
}

circle.walk-l1 { fill: var(--vp-c-green-1); }
circle.walk-linf { fill: var(--vp-c-warning-1); }

.walker {
  font-size: 17px;
  paint-order: stroke fill;
  stroke: var(--vp-c-bg-soft);
  stroke-width: 3px;
  pointer-events: none;
  user-select: none;
}

.vector {
  stroke: var(--vp-c-brand-1);
  stroke-width: 4;
  stroke-linecap: round;
}

.vector-head {
  fill: var(--vp-c-brand-1);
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

.coord-label {
  fill: var(--vp-c-text-1);
  font-size: 13px;
  font-weight: 600;
  paint-order: stroke fill;
  stroke: var(--vp-c-bg-soft);
  stroke-width: 5px;
  stroke-linejoin: round;
}

.ne-side {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.ne-values {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  padding: 0.75rem 0.9rem;
}

.value-row {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  border-bottom: 1px solid var(--vp-c-divider);
  padding: 0.45rem 0.35rem;
  border-radius: 4px;
}

.value-row:last-child {
  border-bottom: 0;
}

.value-row span {
  color: var(--vp-c-text-2);
}

.value-row strong {
  font-weight: 600;
}

.value-row.active {
  background: var(--vp-c-default-soft);
}

.l1-row.active span,
.l1-row strong { color: var(--vp-c-green-1); }
.l2-row.active span,
.l2-row strong { color: var(--vp-c-brand-1); }
.linf-row.active span,
.linf-row strong { color: var(--vp-c-warning-1); }

.ne-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.ne-controls button {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  color: var(--vp-c-text-1);
  cursor: pointer;
  font-size: 0.85rem;
  padding: 0.3rem 0.55rem;
}

.ne-controls button.mode-l1.active {
  border-color: var(--vp-c-green-1);
  color: var(--vp-c-green-1);
}

.ne-controls button.mode-l2.active {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.ne-controls button.mode-linf.active {
  border-color: var(--vp-c-warning-1);
  color: var(--vp-c-warning-1);
}

.ne-hint {
  color: var(--vp-c-text-2);
  font-size: 0.85rem;
  line-height: 1.45;
  margin: 0;
}

@media (max-width: 720px) {
  .ne-layout {
    grid-template-columns: 1fr;
  }

  .ne-svg {
    max-width: none;
  }
}
</style>
