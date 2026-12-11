<template>
  <figure class="ig-figure matrix-transformer">
    <figcaption v-if="label" class="ig-caption">
      {{ label }}
    </figcaption>

    <div class="ig-layout">
      <svg
        ref="svgEl"
        class="ig-canvas ig-canvas--drag"
        viewBox="0 0 360 360"
        :aria-label="ariaLabel"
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

        <!-- сетка после преобразования: та же сетка, к которой применена матрица A -->
        <g v-if="showGrid" class="mt-grid" :class="{ 'mt-grid--frozen': isDragging }" :style="gridStyle">
          <line
            v-for="t in gridRange" :key="'mv' + t"
            class="mt-grid-line" :x1="cx + t * unit" y1="-420" :x2="cx + t * unit" y2="780"
          />
          <line
            v-for="t in gridRange" :key="'mh' + t"
            class="mt-grid-line" x1="-420" :y1="cy + t * unit" x2="780" :y2="cy + t * unit"
          />
        </g>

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

        <!-- клетка сетки: во что превратился единичный квадрат -->
        <polygon class="mt-cell" :points="cellPoints" />

        <!-- призраки стандартного базиса -->
        <line class="mt-ghost" x1="180" y1="180" :x2="toPx(1)" :y2="toPy(0)" />
        <line class="mt-ghost" x1="180" y1="180" :x2="toPx(0)" :y2="toPy(1)" />

        <!-- вектор x и его образ Ax -->
        <g v-if="showVector">
          <line class="mt-ax" x1="180" y1="180" :x2="shaftAx.x" :y2="shaftAx.y" />
          <polygon class="mt-ax-head" :points="headAx" />
          <line class="mt-x" x1="180" y1="180" :x2="shaftX.x" :y2="shaftX.y" />
          <polygon class="mt-x-head" :points="headX" />
        </g>

        <!-- столбцы матрицы: новые места e₁ и e₂ -->
        <line class="mt-col1" x1="180" y1="180" :x2="shaft1.x" :y2="shaft1.y" />
        <polygon class="mt-col1-head" :points="head1" />
        <line class="mt-col2" x1="180" y1="180" :x2="shaft2.x" :y2="shaft2.y" />
        <polygon class="mt-col2-head" :points="head2" />

        <circle class="origin" cx="180" cy="180" r="4" />
        <circle class="handle mt-handle-1" :cx="tip1.x" :cy="tip1.y" r="6.5" />
        <circle class="handle mt-handle-2" :cx="tip2.x" :cy="tip2.y" r="6.5" />
        <circle v-if="showVector" class="handle mt-handle-x" :cx="tipX.x" :cy="tipX.y" r="6" />

        <text class="axis-label" x="334" y="174">x</text>
        <text class="axis-label" x="188" y="34">y</text>
        <text class="mt-col1-label" :x="label1.x" :y="label1.y" text-anchor="middle">a₁</text>
        <text class="mt-col2-label" :x="label2.x" :y="label2.y" text-anchor="middle">a₂</text>
        <g v-if="showVector">
          <text class="mt-x-label" :x="labelX.x" :y="labelX.y" text-anchor="middle">x</text>
          <text class="mt-ax-label" :x="labelAx.x" :y="labelAx.y" text-anchor="middle">Ax</text>
        </g>
      </svg>

      <div class="ig-panel">
        <div class="mt-matrix">
          <span class="mt-matrix-name">A =</span>
          <span class="mt-mat">
            <span class="mt-c1">{{ fmt(M.m11) }}</span><span class="mt-c2">{{ fmt(M.m12) }}</span>
            <span class="mt-c1">{{ fmt(M.m21) }}</span><span class="mt-c2">{{ fmt(M.m22) }}</span>
          </span>
        </div>
        <div class="ig-stat mt-row-1">
          <span>a₁ = Ae₁</span>
          <strong>({{ fmt(M.m11) }}, {{ fmt(M.m21) }})</strong>
        </div>
        <div class="ig-stat mt-row-2">
          <span>a₂ = Ae₂</span>
          <strong>({{ fmt(M.m12) }}, {{ fmt(M.m22) }})</strong>
        </div>
        <div v-if="showVector" class="ig-stat mt-row-x">
          <span>x</span>
          <strong>({{ fmt(x.x) }}, {{ fmt(x.y) }})</strong>
        </div>
        <div v-if="showVector" class="ig-stat mt-row-ax">
          <span>Ax</span>
          <strong>({{ fmt(ax.x) }}, {{ fmt(ax.y) }})</strong>
        </div>
        <div class="ig-verdict" :class="verdict.cls">
          {{ verdict.text }}
        </div>
        <p class="ig-note">
          Столбцы матрицы — новые места базисных векторов, а Ax собирается из них:
          Ax&nbsp;=&nbsp;x₁·a₁&nbsp;+&nbsp;x₂·a₂.
        </p>
      </div>
    </div>

    <div class="ig-controls">
      <button
        v-for="p in presets" :key="p.label" type="button" class="ig-btn"
        :class="{ active: isActive(p) }" @click="applyPreset(p)"
      >
        {{ p.label }}
      </button>
      <label class="ig-toggle">
        <input v-model="showGrid" type="checkbox" />
        сетка после преобразования
      </label>
      <label class="ig-toggle">
        <input v-model="showVector" type="checkbox" />
        вектор x и его образ Ax
      </label>
    </div>
    <TryList :tries="tries" />
    <p class="ig-hint">
      Зелёная и фиолетовая стрелки — столбцы матрицы, их можно тянуть; вектор x тоже двигается.
    </p>
  </figure>
</template>

<script setup lang="ts">
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { computed, reactive, ref } from 'vue'

const props = withDefaults(defineProps<{
  m11?: number
  m12?: number
  m21?: number
  m22?: number
  x1?: number
  x2?: number
  label?: string
  vector?: boolean
}>(), {
  m11: 1,
  m12: 0,
  m21: 0,
  m22: 1,
  x1: 2,
  x2: 1,
  vector: true,
})

const svgEl = ref<SVGSVGElement | null>(null)
const draggingTarget = ref<'a1' | 'a2' | 'x' | null>(null)
const grab = ref({ x: 0, y: 0 })
const showGrid = ref(true)
const showVector = ref(props.vector)

const M = reactive({ m11: props.m11, m12: props.m12, m21: props.m21, m22: props.m22 })
const x = reactive({ x: props.x1, y: props.x2 })

const cx = 180
const cy = 180
const unit = 30
const ticks = [-4, -3, -2, -1, 1, 2, 3, 4]
const gridRange = Array.from({ length: 17 }, (_, i) => i - 8)
const origin = { x: cx, y: cy }

const presets = [
  { label: 'единичная', m11: 1, m12: 0, m21: 0, m22: 1 },
  { label: 'поворот 30°', m11: 0.87, m12: -0.5, m21: 0.5, m22: 0.87 },
  { label: 'растяжение', m11: 2, m12: 0, m21: 0, m22: 0.5 },
  { label: 'сдвиг', m11: 1, m12: 1, m21: 0, m22: 1 },
  { label: 'сплющивание', m11: 1, m12: 2, m21: 0.5, m22: 1 },
]

function toPx(v: number) { return cx + v * unit }
function toPy(v: number) { return cy - v * unit }

const tip1 = computed(() => ({ x: toPx(M.m11), y: toPy(M.m21) }))
const tip2 = computed(() => ({ x: toPx(M.m12), y: toPy(M.m22) }))
const tipX = computed(() => ({ x: toPx(x.x), y: toPy(x.y) }))

const ax = computed(() => ({
  x: M.m11 * x.x + M.m12 * x.y,
  y: M.m21 * x.x + M.m22 * x.y,
}))
const tipAx = computed(() => ({ x: toPx(ax.value.x), y: toPy(ax.value.y) }))

const isDragging = computed(() => draggingTarget.value !== null)

// перевод математической матрицы в CSS-transform пиксельного полотна (ось y перевёрнута);
// сингулярный transform браузер не рендерит вовсе, поэтому вырожденную матрицу чуть возмущаем
const gridStyle = computed(() => {
  let { m11, m12, m21, m22 } = M
  if (Math.abs(m11 * m22 - m12 * m21) < 1e-3) {
    m11 += 2e-3
    m22 += 2e-3
    m12 -= 1e-3
  }
  return {
    transform: `matrix(${m11}, ${-m21}, ${-m12}, ${m22}, 0, 0)`,
    transformOrigin: `${cx}px ${cy}px`,
    transformBox: 'view-box' as const,
  }
})

const cellPoints = computed(() => {
  const sum = { x: toPx(M.m11 + M.m12), y: toPy(M.m21 + M.m22) }
  return `${cx},${cy} ${tip1.value.x},${tip1.value.y} ${sum.x},${sum.y} ${tip2.value.x},${tip2.value.y}`
})

const det = computed(() => M.m11 * M.m22 - M.m12 * M.m21)
const norm1 = computed(() => Math.hypot(M.m11, M.m21))
const norm2 = computed(() => Math.hypot(M.m12, M.m22))

const verdict = computed(() => {
  if (norm1.value < 0.01 && norm2.value < 0.01) {
    return { text: 'Нулевая матрица — вся плоскость схлопывается в точку (ранг 0)', cls: 'ig-verdict--zero' }
  }
  if (Math.abs(det.value) < 0.01) {
    return { text: 'Столбцы зависимы — плоскость сплющивается в прямую (ранг 1)', cls: 'ig-verdict--neg' }
  }
  return { text: 'Столбцы независимы — образы Ax покрывают всю плоскость (ранг 2)', cls: 'ig-verdict--pos' }
})

const ariaLabel = computed(() =>
  `Матрица A со столбцами (${fmt(M.m11)}, ${fmt(M.m21)}) и (${fmt(M.m12)}, ${fmt(M.m22)}); ` +
  `вектор x = (${fmt(x.x)}, ${fmt(x.y)}) переходит в Ax = (${fmt(ax.value.x)}, ${fmt(ax.value.y)})`
)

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

const shaft1 = computed(() => shaftEnd(tip1.value))
const head1 = computed(() => head(tip1.value))
const shaft2 = computed(() => shaftEnd(tip2.value))
const head2 = computed(() => head(tip2.value))
const shaftX = computed(() => shaftEnd(tipX.value))
const headX = computed(() => head(tipX.value))
const shaftAx = computed(() => shaftEnd(tipAx.value))
const headAx = computed(() => head(tipAx.value))

function offsetLabel(tip: { x: number; y: number }, offset: number) {
  const dx = tip.x - cx
  const dy = tip.y - cy
  const len = Math.hypot(dx, dy) || 1
  return { x: tip.x - dy / len * offset, y: tip.y + dx / len * offset + 4 }
}

const label1 = computed(() => offsetLabel(tip1.value, 16))
const label2 = computed(() => offsetLabel(tip2.value, 16))
const labelX = computed(() => offsetLabel(tipX.value, -14))
const labelAx = computed(() => offsetLabel(tipAx.value, 16))

function isActive(p: typeof presets[number]) {
  return Math.abs(M.m11 - p.m11) < 0.01 && Math.abs(M.m12 - p.m12) < 0.01
    && Math.abs(M.m21 - p.m21) < 0.01 && Math.abs(M.m22 - p.m22) < 0.01
}

function applyPreset(p: typeof presets[number]) {
  M.m11 = p.m11
  M.m12 = p.m12
  M.m21 = p.m21
  M.m22 = p.m22
}

function startDrag(e: PointerEvent) {
  const p = eventPoint(e)
  if (!p) return
  const targets: Array<['a1' | 'a2' | 'x', { x: number; y: number }]> = [
    ['a1', tip1.value],
    ['a2', tip2.value],
  ]
  if (showVector.value) targets.push(['x', tipX.value])
  let best = targets[0]
  let bestDist = Infinity
  for (const t of targets) {
    const d = distToSegment(p, origin, t[1])
    if (d < bestDist) {
      bestDist = d
      best = t
    }
  }
  draggingTarget.value = best[0]
  // если ухватились за стрелку — запоминаем смещение, чтобы она не прыгала
  const cur = currentVec()
  const pd = { x: (p.sx - cx) / unit, y: (cy - p.sy) / unit }
  grab.value = bestDist < 24 ? { x: cur.x - pd.x, y: cur.y - pd.y } : { x: 0, y: 0 }
  ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
  updateTarget(e)
}

function onDrag(e: PointerEvent) {
  if (!draggingTarget.value) return
  updateTarget(e)
}

function stopDrag() {
  draggingTarget.value = null
}

function currentVec() {
  if (draggingTarget.value === 'a1') return { x: M.m11, y: M.m21 }
  if (draggingTarget.value === 'a2') return { x: M.m12, y: M.m22 }
  return { x: x.x, y: x.y }
}

function updateTarget(e: PointerEvent) {
  const p = eventPoint(e)
  if (!p || !draggingTarget.value) return
  const nx = clamp(Math.round(((p.sx - cx) / unit + grab.value.x) * 2) / 2, -4.5, 4.5)
  const ny = clamp(Math.round(((cy - p.sy) / unit + grab.value.y) * 2) / 2, -4.5, 4.5)
  if (draggingTarget.value === 'a1') {
    M.m11 = nx
    M.m21 = ny
  } else if (draggingTarget.value === 'a2') {
    M.m12 = nx
    M.m22 = ny
  } else {
    x.x = nx
    x.y = ny
  }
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

function clamp(v: number, min: number, max: number) {
  return Math.min(Math.max(v, min), max)
}

function fmt(v: number) {
  return Number(v.toFixed(2)).toString().replace('-', '−')
}

// «Попробуй»: короткие наблюдения, которые стоит сделать руками
const tries = useTries('matrix-transformer', [
  { id: 'rot', text: 'Поверни плоскость на 90° против часовой: <i>a</i>₁ должен смотреть вверх, <i>a</i>₂ — влево.', check: () => M.m11 === 0 && M.m21 === 1 && M.m12 === -1 && M.m22 === 0 },
  { id: 'flat', text: 'Сплющи плоскость в прямую: поставь <i>a</i>₂ на одну прямую с <i>a</i>₁.', check: () => det.value === 0 && (M.m11 !== 0 || M.m21 !== 0) && (M.m12 !== 0 || M.m22 !== 0) },
  { id: 'mirror', text: 'Отрази плоскость относительно оси <i>y</i>.', check: () => M.m11 === -1 && M.m21 === 0 && M.m12 === 0 && M.m22 === 1 },
], computed(() => !!draggingTarget.value))
</script>

<style scoped>
.mt-grid {
  transition: transform 0.45s cubic-bezier(0.22, 0.9, 0.35, 1);
}

.mt-grid--frozen {
  transition: none;
}

@media (prefers-reduced-motion: reduce) {
  .mt-grid {
    transition: none;
  }
}

.mt-grid-line {
  stroke: var(--vp-c-brand-1);
  stroke-opacity: 0.28;
  stroke-width: 1;
  vector-effect: non-scaling-stroke;
}

.mt-cell {
  fill: var(--vp-c-brand-soft);
}

.mt-ghost {
  stroke: var(--vp-c-text-3);
  stroke-dasharray: 4 4;
  stroke-width: 2;
}

.mt-col1 {
  stroke: var(--vp-c-green-1);
  stroke-width: 2.5;
  stroke-linecap: round;
}

.mt-col1-head,
.mt-handle-1 {
  fill: var(--vp-c-green-1);
}

.mt-col2 {
  stroke: var(--vp-c-indigo-1);
  stroke-width: 2.5;
  stroke-linecap: round;
}

.mt-col2-head,
.mt-handle-2 {
  fill: var(--vp-c-indigo-1);
}

.mt-x {
  stroke: var(--vp-c-brand-1);
  stroke-width: 2.5;
  stroke-dasharray: 6 5;
  stroke-linecap: round;
}

.mt-x-head,
.mt-handle-x {
  fill: var(--vp-c-brand-1);
}

.mt-ax {
  stroke: var(--vp-c-warning-1);
  stroke-width: 2.5;
  stroke-linecap: round;
}

.mt-ax-head {
  fill: var(--vp-c-warning-1);
}

.mt-col1-label,
.mt-col2-label,
.mt-x-label,
.mt-ax-label {
  font-size: 14px;
  font-weight: 600;
  paint-order: stroke fill;
  stroke: var(--vp-c-bg);
  stroke-width: 5px;
  stroke-linejoin: round;
}

.mt-col1-label { fill: var(--vp-c-green-1); }
.mt-col2-label { fill: var(--vp-c-indigo-1); }
.mt-x-label { fill: var(--vp-c-brand-1); font-style: italic; }
.mt-ax-label { fill: var(--vp-c-warning-1); font-style: italic; }

.mt-matrix {
  align-items: center;
  display: flex;
  gap: 0.6rem;
  justify-content: center;
  padding: 0.3rem 0 0.55rem;
}

.mt-matrix-name {
  color: var(--vp-c-text-1);
  font-size: 1rem;
  font-style: italic;
  font-weight: 600;
}

.mt-mat {
  border-left: 2px solid var(--vp-c-text-2);
  border-radius: 8px;
  border-right: 2px solid var(--vp-c-text-2);
  column-gap: 0.7rem;
  display: grid;
  grid-template-columns: repeat(2, minmax(2.2em, auto));
  padding: 0.3rem 0.55rem;
  row-gap: 0.15rem;
}

.mt-mat span {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  text-align: center;
}

.mt-c1 { color: var(--vp-c-green-1); }
.mt-c2 { color: var(--vp-c-indigo-1); }

.mt-row-1 span,
.mt-row-1 strong { color: var(--vp-c-green-1); }

.mt-row-2 span,
.mt-row-2 strong { color: var(--vp-c-indigo-1); }

.mt-row-ax span,
.mt-row-ax strong { color: var(--vp-c-warning-1); }
</style>
