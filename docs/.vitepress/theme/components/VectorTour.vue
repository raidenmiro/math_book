<template>
  <figure class="ig-figure vector-tour">
    <figcaption v-if="label" class="ig-caption">
      {{ label }}
    </figcaption>

    <div class="ig-layout">
      <svg
        ref="svgEl"
        class="ig-canvas ig-canvas--drag"
        viewBox="0 0 360 360"
        :aria-label="`Шаг ${step + 1}: ${steps[step].title}`"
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

        <!-- треугольник (шаг «Длина») -->
        <polygon v-if="showLength" class="triangle" :points="`180,180 ${tip.x},180 ${tip.x},${tip.y}`" />

        <!-- катеты-шаги (с шага «Координаты») -->
        <template v-if="showCoords">
          <line class="x-step" x1="180" y1="180" :x2="tip.x" y2="180" />
          <line class="y-step" :x1="tip.x" y1="180" :x2="tip.x" :y2="tip.y" />
        </template>

        <line class="vector" x1="180" y1="180" :x2="shaft.x" :y2="shaft.y" />
        <polygon class="vector-head" :points="arrowHead" />

        <circle class="origin" cx="180" cy="180" r="4" />
        <circle class="handle" :cx="tip.x" :cy="tip.y" r="6.5" />

        <text class="axis-label" x="334" y="174">x</text>
        <text class="axis-label" x="188" y="34">y</text>
        <text class="origin-label" x="168" y="196">O</text>

        <text v-if="showCoords" class="coord-label" :x="coordLabelPos.x" :y="coordLabelPos.y" :text-anchor="coordLabelPos.anchor">
          ({{ fmt(vx) }}, {{ fmt(vy) }})
        </text>
        <text v-if="showCoords && vx !== 0" class="x-step-label" :x="(180 + tip.x) / 2" :y="vy >= 0 ? 198 : 166" text-anchor="middle">
          {{ fmt(vx) }} вправо
        </text>
        <text v-if="showCoords && vy !== 0" class="y-step-label" :x="vx >= 0 ? tip.x + 8 : tip.x - 8" :y="(180 + tip.y) / 2" :text-anchor="vx >= 0 ? 'start' : 'end'">
          {{ fmt(vy) }} вверх
        </text>
        <text v-if="showLength" class="len-label" :x="lenLabelPos.x" :y="lenLabelPos.y" text-anchor="middle">
          ‖v‖ ≈ {{ fmt(norm) }}
        </text>
      </svg>

      <div class="vt-side">
        <div class="vt-step-head">
          <span class="vt-step-num">Шаг {{ step + 1 }} из {{ steps.length }}</span>
          <strong class="vt-step-title">{{ steps[step].title }}</strong>
        </div>
        <p class="vt-hint">
          {{ steps[step].hint }}
        </p>

        <div class="ig-panel">
          <div class="ig-stat">
            <span>Вектор v</span>
            <strong>({{ fmt(vx) }}, {{ fmt(vy) }})</strong>
          </div>
          <div v-if="showCoords" class="ig-stat x-row">
            <span>шаг по x</span>
            <strong>{{ fmt(vx) }}</strong>
          </div>
          <div v-if="showCoords" class="ig-stat y-row">
            <span>шаг по y</span>
            <strong>{{ fmt(vy) }}</strong>
          </div>
          <div v-if="showLength" class="ig-stat">
            <span>длина ‖v‖</span>
            <strong>√{{ fmt(normSq) }} ≈ {{ fmt(norm) }}</strong>
          </div>
        </div>
        <p class="ig-hint">
          Стрелку можно двигать — тяните за любую её часть.
        </p>
      </div>
    </div>

    <div class="vt-controls">
      <button type="button" class="ig-btn" :disabled="step === 0" @click="prev">
        ← Назад
      </button>
      <div class="vt-dots">
        <button
          v-for="(s, i) in steps" :key="i"
          type="button"
          :class="['vt-dot', { active: i === step }]"
          :aria-label="`Шаг ${i + 1}: ${s.title}`"
          @click="step = i"
        />
      </div>
      <button type="button" class="ig-btn vt-next" :disabled="step === steps.length - 1" @click="next">
        Далее →
      </button>
    </div>
    <TryList :tries="tries" />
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
  x: 3,
  y: 2,
})

const steps = [
  {
    title: 'Вектор — это стрелка',
    hint: 'Направленный отрезок: у него есть направление (куда смотрит остриё) и длина. Начало — в точке отсчёта O, конец — на острие.',
  },
  {
    title: 'Координаты',
    hint: 'Чтобы записать стрелку числами, смотрим, насколько она уходит вправо и насколько вверх. Эти два шага и есть координаты вектора.',
  },
  {
    title: 'Длина',
    hint: 'Шаги по осям — катеты прямоугольного треугольника, сама стрелка — гипотенуза. Длину даёт теорема Пифагора: ‖v‖ = √(x² + y²).',
  },
]

const svgEl = ref<SVGSVGElement | null>(null)
const dragging = ref(false)
const grab = ref({ x: 0, y: 0 })
const step = ref(0)
const vx = ref(props.x)
const vy = ref(props.y)

const cx = 180
const cy = 180
const unit = 30
const ticks = [-4, -3, -2, -1, 1, 2, 3, 4]

const showCoords = computed(() => step.value >= 1)
const showLength = computed(() => step.value >= 2)

function toPx(x: number) { return cx + x * unit }
function toPy(y: number) { return cy - y * unit }

const tip = computed(() => ({ x: toPx(vx.value), y: toPy(vy.value) }))
const normSq = computed(() => vx.value * vx.value + vy.value * vy.value)
const norm = computed(() => Math.sqrt(normSq.value))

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

const lenLabelPos = computed(() => {
  const mx = (cx + tip.value.x) / 2
  const my = (cy + tip.value.y) / 2
  const dx = tip.value.x - cx
  const dy = tip.value.y - cy
  const len = Math.hypot(dx, dy) || 1
  return { x: mx - dy / len * 20, y: my + dx / len * 20 }
})

function next() {
  if (step.value < steps.length - 1) step.value++
}
function prev() {
  if (step.value > 0) step.value--
}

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
const tries = useTries('vector-tour', [
  { id: 'axis', text: 'Положи стрелку на ось <i>x</i>. Какая координата стала нулём?', check: () => vy.value === 0 && vx.value !== 0 },
  { id: 'back', text: 'Разверни стрелку в обратную сторону: из (3, 2) в (−3, −2). Что стало с числами?', check: () => vx.value === -3 && vy.value === -2 },
  { id: 'five', text: 'На шаге «длина» найди стрелку длины ровно 5, не лежащую на оси.', check: () => step.value >= 2 && vx.value !== 0 && vy.value !== 0 && Math.abs(Math.hypot(vx.value, vy.value) - 5) < 1e-9 },
], computed(() => !!dragging.value))
</script>

<style scoped>
.triangle {
  fill: var(--vp-c-brand-soft);
  stroke: none;
}

.vector {
  stroke: var(--vp-c-brand-1);
  stroke-width: 2.5;
  stroke-linecap: round;
}

.vector-head {
  fill: var(--vp-c-brand-1);
}

.x-step {
  stroke: var(--vp-c-green-1);
  stroke-dasharray: 6 5;
  stroke-width: 2.5;
}

.y-step {
  stroke: var(--vp-c-indigo-1);
  stroke-dasharray: 6 5;
  stroke-width: 2.5;
}

.handle {
  fill: var(--vp-c-brand-1);
}

.origin-label {
  fill: var(--vp-c-text-2);
  font-size: 13px;
}

.coord-label,
.x-step-label,
.y-step-label,
.len-label {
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

.x-step-label {
  fill: var(--vp-c-green-1);
}

.y-step-label {
  fill: var(--vp-c-indigo-1);
}

.len-label {
  fill: var(--vp-c-brand-1);
}

.vt-side {
  align-self: stretch;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.vt-step-head {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.vt-step-num {
  color: var(--vp-c-brand-1);
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.vt-step-title {
  color: var(--vp-c-text-1);
  font-size: 1.05rem;
}

.vt-hint {
  color: var(--vp-c-text-2);
  font-size: 0.85rem;
  line-height: 1.5;
  margin: 0.5rem 0 0.9rem;
}

.x-row span,
.x-row strong {
  color: var(--vp-c-green-1);
}

.y-row span,
.y-row strong {
  color: var(--vp-c-indigo-1);
}

.vt-controls {
  align-items: center;
  display: flex;
  gap: 1rem;
  justify-content: space-between;
  margin-top: 0.85rem;
}

.vt-next:not(:disabled) {
  background: var(--vp-c-brand-soft);
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.vt-dots {
  display: flex;
  gap: 0.5rem;
}

.vt-dot {
  background: var(--vp-c-divider);
  border: 0;
  border-radius: 50%;
  cursor: pointer;
  height: 10px;
  padding: 0;
  width: 10px;
}

.vt-dot.active {
  background: var(--vp-c-brand-1);
}

.vt-dot:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 1px;
}
</style>
