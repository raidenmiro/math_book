<template>
  <figure class="unit-circle">
    <figcaption v-if="label" class="unit-circle-label">{{ label }}</figcaption>

    <div class="unit-circle-layout">
      <svg
        ref="svgEl"
        class="unit-circle-svg"
        viewBox="0 0 360 360"
        :aria-label="`Единичная окружность для угла ${displayAngle} градусов`"
        style="touch-action: none"
        :style="interactive ? { cursor: 'crosshair' } : {}"
        @pointerdown="interactive ? startDrag($event) : null"
        @pointermove="interactive ? onDrag($event) : null"
        @pointerup="stopDrag"
        @pointercancel="stopDrag"
      >
        <line class="grid-line" x1="30" y1="180" x2="330" y2="180" />
        <line class="grid-line" x1="180" y1="30" x2="180" y2="330" />

        <circle class="circle" cx="180" cy="180" r="130" />
        <path class="angle-arc" :d="arcPath" />

        <line class="vector" x1="180" y1="180" :x2="point.x" :y2="point.y" />
        <line class="sin-line" :x1="point.x" :y1="point.y" :x2="point.x" y2="180" />
        <line class="cos-line" x1="180" y1="180" :x2="point.x" y2="180" />

        <circle class="origin" cx="180" cy="180" r="4" />
        <circle :class="['point', { draggable: interactive }]" :cx="point.x" :cy="point.y" r="8" />

        <text class="axis-label" x="334" y="174">x</text>
        <text class="axis-label" x="188" y="34">y</text>
        <text class="tick-label" x="308" y="198">1</text>
        <text class="tick-label" x="45" y="198">-1</text>
        <text class="tick-label" x="188" y="56">1</text>
        <text class="tick-label" x="188" y="319">-1</text>

        <text class="formula-label" :x="formulaLabelPos.x" :y="formulaLabelPos.y" :text-anchor="formulaLabelPos.anchor">
          (cos α, sin α)
        </text>
        <text class="cos-label" :x="cosLabelX" y="196" text-anchor="middle">cos α</text>
        <text class="sin-label" :x="sinLabelPos.x" :y="sinLabelY" :text-anchor="sinLabelPos.anchor">sin α</text>
        <text class="angle-label" :x="angleLabelPos.x" :y="angleLabelPos.y" text-anchor="middle">{{ displayAngle }}°</text>
      </svg>

      <div class="unit-circle-values">
        <div class="value-row">
          <span>Угол</span>
          <strong v-html="angleHtml" />
        </div>
        <div class="value-row">
          <span>Точка</span>
          <strong v-html="pointHtml" />
        </div>
        <div class="value-row cos-row">
          <span>cos α</span>
          <strong v-html="cosHtml" />
        </div>
        <div class="value-row sin-row">
          <span>sin α</span>
          <strong v-html="sinHtml" />
        </div>
      </div>
    </div>

    <div v-if="interactive" class="unit-circle-controls">
      <input
        v-model.number="angle"
        class="angle-slider"
        type="range"
        min="0"
        max="360"
        step="1"
        aria-label="Угол в градусах"
      />
      <div class="angle-buttons">
        <button v-for="preset in presets" :key="preset" type="button" @click="angle = preset">
          {{ preset }}°
        </button>
      </div>
    </div>
  </figure>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const props = withDefaults(defineProps<{
  angleDeg?: number
  label?: string
  interactive?: boolean
}>(), {
  angleDeg: 45,
  interactive: false,
})

const svgEl = ref<SVGSVGElement | null>(null)
const dragging = ref(false)
const angle = ref(props.angleDeg)
const presets = [0, 30, 45, 60, 90, 180, 270, 360]
const cx = 180
const cy = 180
const r = 130

watch(() => props.angleDeg, (next) => {
  angle.value = next
})

function startDrag(e: PointerEvent) {
  dragging.value = true
  ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
  updateAngle(e)
}
function onDrag(e: PointerEvent) {
  if (!dragging.value) return
  updateAngle(e)
}
function stopDrag() {
  dragging.value = false
}
function updateAngle(e: PointerEvent) {
  const el = svgEl.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const sx = (e.clientX - rect.left) / rect.width * 360
  const sy = (e.clientY - rect.top) / rect.height * 360
  let deg = Math.atan2(cy - sy, sx - cx) * 180 / Math.PI
  if (deg < 0) deg += 360
  angle.value = deg
}

const displayAngle = computed(() => Math.round(angle.value))
const normalizedAngle = computed(() => {
  const value = displayAngle.value % 360
  return value < 0 ? value + 360 : value
})

const radians = computed(() => normalizedAngle.value * Math.PI / 180)
const cosRaw = computed(() => roundTrig(Math.cos(radians.value)))
const sinRaw = computed(() => roundTrig(Math.sin(radians.value)))

const point = computed(() => ({
  x: cx + r * cosRaw.value,
  y: cy - r * sinRaw.value,
}))

const arcPath = computed(() => {
  const arcRadius = 42
  const startX = cx + arcRadius
  const startY = cy
  const endX = cx + arcRadius * Math.cos(radians.value)
  const endY = cy - arcRadius * Math.sin(radians.value)
  const largeArc = normalizedAngle.value > 180 ? 1 : 0
  return `M ${startX} ${startY} A ${arcRadius} ${arcRadius} 0 ${largeArc} 0 ${endX} ${endY}`
})

const cosLabelX = computed(() => {
  const middle = (cx + point.value.x) / 2
  return Math.min(Math.max(middle, 50), 310)
})

const sinLabelY = computed(() => {
  const middle = (cy + point.value.y) / 2
  return Math.min(Math.max(middle, 48), 315)
})

const formulaLabelPos = computed(() => {
  const { x, y } = point.value
  const toTop = y <= cy
  const yPos = y + (toTop ? -18 : 26)
  const textW = 130
  // prefer right, fall back to left, then clamp-centered
  if (x + 14 + textW < 350) return { x: x + 14, y: yPos, anchor: 'start' }
  if (x - 14 - textW > 10) return { x: x - 14, y: yPos, anchor: 'end' }
  return { x: Math.min(Math.max(x, 75), 285), y: yPos, anchor: 'middle' }
})

const sinLabelPos = computed(() => {
  const { x } = point.value
  const toRight = x >= cx
  return {
    x: x + (toRight ? 10 : -10),
    anchor: toRight ? 'start' : 'end',
  }
})

const angleLabelPos = computed(() => {
  const a = normalizedAngle.value
  if (a < 5 || a > 355) return { x: 222, y: 168 }
  const halfRad = radians.value / 2
  const labelR = 62
  return {
    x: Math.round(cx + labelR * Math.cos(halfRad)),
    y: Math.round(cy - labelR * Math.sin(halfRad)),
  }
})

const cosValue = computed(() => formatNumber(cosRaw.value))
const sinValue = computed(() => formatNumber(sinRaw.value))
const exactCos = computed(() => exactValues[normalizedAngle.value]?.cos ?? cosValue.value)
const exactSin = computed(() => exactValues[normalizedAngle.value]?.sin ?? sinValue.value)
const radianLabel = computed(() => exactValues[normalizedAngle.value]?.rad ?? `${formatNumber(radians.value)} rad`)

const exactValues: Record<number, { cos: string; sin: string; rad: string }> = {
  0:   { cos: '1',       sin: '0',       rad: '0' },
  30:  { cos: '√3/2',   sin: '1/2',     rad: 'π/6' },
  45:  { cos: '√2/2',   sin: '√2/2',   rad: 'π/4' },
  60:  { cos: '1/2',    sin: '√3/2',   rad: 'π/3' },
  90:  { cos: '0',       sin: '1',       rad: 'π/2' },
  120: { cos: '-1/2',   sin: '√3/2',   rad: '2π/3' },
  135: { cos: '-√2/2',  sin: '√2/2',   rad: '3π/4' },
  150: { cos: '-√3/2',  sin: '1/2',     rad: '5π/6' },
  180: { cos: '-1',      sin: '0',       rad: 'π' },
  210: { cos: '-√3/2',  sin: '-1/2',    rad: '7π/6' },
  225: { cos: '-√2/2',  sin: '-√2/2',  rad: '5π/4' },
  240: { cos: '-1/2',   sin: '-√3/2',  rad: '4π/3' },
  270: { cos: '0',       sin: '-1',      rad: '3π/2' },
  300: { cos: '1/2',    sin: '-√3/2',  rad: '5π/3' },
  315: { cos: '√2/2',   sin: '-√2/2',  rad: '7π/4' },
  330: { cos: '√3/2',   sin: '-1/2',    rad: '11π/6' },
}

function roundTrig(value: number) {
  return Math.abs(value) < 1e-10 ? 0 : value
}

function formatNumber(value: number) {
  return Number(value.toFixed(3)).toString()
}

function toFracHtml(s: string): string {
  let prefix = ''
  let rest = s
  if (s.startsWith('-')) {
    prefix = '−'
    rest = s.slice(1)
  }
  const idx = rest.indexOf('/')
  if (idx === -1) return prefix + rest
  const num = rest.slice(0, idx)
  const den = rest.slice(idx + 1)
  return `${prefix}<span class="frac"><span class="frac-num">${num}</span><span class="frac-den">${den}</span></span>`
}

const angleHtml = computed(() => `${displayAngle.value}° = ${toFracHtml(radianLabel.value)}`)
const pointHtml = computed(() => `(${toFracHtml(exactCos.value)}, ${toFracHtml(exactSin.value)})`)
const cosHtml = computed(() => toFracHtml(exactCos.value))
const sinHtml = computed(() => toFracHtml(exactSin.value))
</script>

<style scoped>
.unit-circle {
  margin: 1.75rem 0;
}

.unit-circle-label {
  color: var(--vp-c-text-2);
  font-size: 0.9rem;
  font-style: italic;
  margin-bottom: 0.5rem;
}

.unit-circle-layout {
  display: grid;
  grid-template-columns: minmax(260px, 1fr) minmax(180px, 240px);
  gap: 1rem;
  align-items: center;
}

.unit-circle-svg {
  width: 100%;
  max-width: 460px;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
}

.grid-line {
  stroke: var(--vp-c-divider);
  stroke-width: 1.5;
}

.circle {
  fill: none;
  stroke: var(--vp-c-text-3);
  stroke-width: 2;
}

.angle-arc {
  fill: none;
  stroke: var(--vp-c-warning-1);
  stroke-width: 5;
  stroke-linecap: round;
}

.vector {
  stroke: var(--vp-c-brand-1);
  stroke-width: 4;
  stroke-linecap: round;
}

.cos-line {
  stroke: var(--vp-c-green-1);
  stroke-dasharray: 6 5;
  stroke-width: 2.5;
}

.sin-line {
  stroke: var(--vp-c-indigo-1);
  stroke-dasharray: 6 5;
  stroke-width: 2.5;
}

.origin {
  fill: var(--vp-c-text-2);
}

.point {
  fill: var(--vp-c-brand-1);
  stroke: var(--vp-c-bg);
  stroke-width: 2;
}

.point.draggable {
  cursor: grab;
}

.point.draggable:active {
  cursor: grabbing;
}

.axis-label,
.tick-label,
.formula-label,
.angle-label,
.cos-label,
.sin-label {
  fill: var(--vp-c-text-2);
  font-size: 13px;
}

.formula-label,
.angle-label {
  fill: var(--vp-c-text-1);
  font-weight: 600;
}

.formula-label,
.angle-label,
.cos-label,
.sin-label {
  paint-order: stroke fill;
  stroke: var(--vp-c-bg-soft);
  stroke-width: 5px;
  stroke-linejoin: round;
}

.cos-label {
  fill: var(--vp-c-green-1);
  font-weight: 600;
}

.sin-label {
  fill: var(--vp-c-indigo-1);
  font-weight: 600;
}

.unit-circle-values {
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

.value-row:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.value-row span {
  color: var(--vp-c-text-2);
}

.value-row strong {
  color: var(--vp-c-text-1);
  font-weight: 600;
  text-align: right;
}

.cos-row span,
.cos-row strong {
  color: var(--vp-c-green-1);
}

.sin-row span,
.sin-row strong {
  color: var(--vp-c-indigo-1);
}

.unit-circle-values :deep(.frac) {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  vertical-align: middle;
  font-size: 0.9em;
  line-height: 1.2;
  margin: 0 1px;
}

.unit-circle-values :deep(.frac-num) {
  border-bottom: 1px solid currentColor;
  padding: 0 2px 1px;
  line-height: 1.25;
}

.unit-circle-values :deep(.frac-den) {
  padding: 1px 2px 0;
  line-height: 1.25;
}

.unit-circle-controls {
  margin-top: 0.75rem;
}

.angle-slider {
  width: 100%;
  accent-color: var(--vp-c-brand-1);
}

.angle-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-top: 0.5rem;
}

.angle-buttons button {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  color: var(--vp-c-text-1);
  cursor: pointer;
  font-size: 0.85rem;
  padding: 0.3rem 0.55rem;
}

.angle-buttons button:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

@media (max-width: 720px) {
  .unit-circle-layout {
    grid-template-columns: 1fr;
  }

  .unit-circle-svg {
    max-width: none;
  }
}
</style>
