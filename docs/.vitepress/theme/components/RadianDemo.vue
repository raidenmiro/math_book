<template>
  <figure class="ig-figure radian-demo">
    <figcaption v-if="label" class="ig-caption">
      {{ label }}
    </figcaption>

    <div class="ig-layout rd-layout">
      <!-- Circle -->
      <svg
        ref="svgEl"
        class="ig-canvas ig-canvas--aim"
        viewBox="0 0 320 320"
        aria-label="Единичная окружность, разбитая на дуги по одному радиану"
        @pointerdown="startDrag"
        @pointermove="onDrag"
        @pointerup="stopDrag"
        @pointercancel="stopDrag"
      >
        <!-- Axes -->
        <line class="axis" x1="20" y1="160" x2="300" y2="160" />
        <line class="axis" x1="160" y1="20" x2="160" y2="300" />
        <text class="ax-lbl" x="304" y="164">x</text>
        <text class="ax-lbl" x="167" y="22">y</text>
        <text class="tk-lbl" x="276" y="176">1</text>
        <text class="tk-lbl" x="30" y="176">-1</text>
        <text class="tk-lbl" x="167" y="44">1</text>
        <text class="tk-lbl" x="167" y="286">-1</text>

        <!-- Unit circle (background) -->
        <circle class="bg-circle" cx="160" cy="160" r="120" />

        <!-- Arc segments: one color per radian -->
        <path
          v-for="(seg, i) in arcSegments"
          :key="i"
          :d="seg.d"
          :class="`arc-seg c${i % 6}`"
        />

        <!-- Dashed reference radius (always at 0°) -->
        <line class="rad-ref" x1="160" y1="160" x2="280" y2="160" />

        <!-- Current radius vector -->
        <line class="rad-vec" x1="160" y1="160" :x2="ptX" :y2="ptY" />

        <!-- Small angle arc near origin -->
        <path class="ang-arc" :d="smallArc" />

        <!-- Origin dot -->
        <circle class="origin" cx="160" cy="160" r="4" />

        <!-- Draggable endpoint -->
        <circle class="drag-pt" :cx="ptX" :cy="ptY" r="6.5" />

        <!-- Angle display -->
        <text class="ang-text" x="197" y="151">{{ degStr }}</text>

        <!-- Labels at each radian boundary -->
        <text
          v-for="k in fullRadians"
          :key="k"
          class="rad-lbl"
          :x="tickX(k) - 4"
          :y="tickY(k) + 5"
        >{{ k }}</text>
      </svg>

      <!-- Info panel -->
      <div class="ig-panel ig-panel--frac">
        <div class="ig-stat">
          <span>Угол</span><strong>{{ degStr }}</strong>
        </div>
        <div class="ig-stat">
          <span>Радианы</span><strong v-html="radHtml" />
        </div>
        <div class="ig-stat">
          <span>Дуга / радиус</span><strong>= <span v-html="radHtml" /></strong>
        </div>

        <div class="legend">
          <div class="leg-title">
            Отрезки дуги, в радианах (1 рад ≈ 57.3°):
          </div>
          <div class="leg-rows">
            <div v-for="item in legendItems" :key="item.idx" class="leg-row">
              <span class="swatch" :class="`c${item.idx % 6}-fill`" />
              <span>{{ item.label }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Straightened arc bar -->
    <div class="bar-section">
      <div class="bar-title">
        Та же дуга, «распрямлённая» — по одному радиусу:
      </div>
      <svg class="bar-svg" viewBox="0 0 570 74">
        <!-- Radius reference bar -->
        <rect x="10" y="6" width="84" height="14" rx="3" class="radius-bar" />
        <text x="10" y="34" class="bar-lbl">радиус = 1</text>

        <!-- Arc segments (same colors as circle) -->
        <rect
          v-for="(seg, i) in barSegments"
          :key="i"
          :x="seg.x"
          y="42"
          :width="seg.w"
          height="14"
          rx="3"
          :class="`bar-seg c${i % 6}-fill`"
        />
        <text x="10" y="70" class="bar-lbl">дуга = {{ radStr }}</text>

        <!-- Tick marks at every full radian -->
        <g v-for="k in fullRadians" :key="k">
          <line :x1="10 + k * 84" y1="39" :x2="10 + k * 84" y2="59" class="tick" />
          <text :x="10 + k * 84" y="37" class="tick-n" text-anchor="middle">{{ k }}</text>
        </g>
      </svg>
    </div>

    <!-- Controls -->
    <div class="ig-controls">
      <div class="ig-sliderline">
        <span class="ig-slider-name">Угол</span>
        <input
          v-model.number="angleDeg"
          type="range" min="0" max="360" step="0.5"
          class="ig-slider"
          aria-label="Угол в градусах"
        />
        <span class="ig-slider-value">{{ degStr }}</span>
      </div>
      <button type="button" class="ig-btn" @click="setRad(0)">
        0
      </button>
      <button type="button" class="ig-btn" @click="setRad(1)">
        1 рад
      </button>
      <button type="button" class="ig-btn" @click="setRad(2)">
        2 рад
      </button>
      <button type="button" class="ig-btn" @click="setRad(3)">
        3 рад
      </button>
      <button type="button" class="ig-btn" @click="setRad(Math.PI)">
        π рад
      </button>
      <button type="button" class="ig-btn" @click="setRad(2 * Math.PI)">
        2π рад
      </button>
    </div>
    <TryList :tries="tries" />
    <p class="ig-hint">
      Точку на окружности можно двигать прямо на графике.
    </p>
  </figure>
</template>

<script setup lang="ts">
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { computed, ref } from 'vue'

defineProps<{ label?: string }>()

const CX = 160
const CY = 160
const R = 120
const BAR_UNIT = 84 // px per 1 radian in the bar

const svgEl = ref<SVGSVGElement | null>(null)
const dragging = ref(false)
const angleDeg = ref(57.3) // ≈ 1 radian on load

const rad = computed(() => angleDeg.value * Math.PI / 180)

const ptX = computed(() => CX + R * Math.cos(rad.value))
const ptY = computed(() => CY - R * Math.sin(rad.value))

const fullRadians = computed(() => Math.floor(rad.value))
const partialRad = computed(() => rad.value - fullRadians.value)

// Arc segments on the circle
const arcSegments = computed(() => {
  const segs: { d: string }[] = []
  for (let i = 0; i < fullRadians.value; i++) {
    segs.push({ d: arcPath(i, i + 1) })
  }
  if (partialRad.value > 0.005) {
    segs.push({ d: arcPath(fullRadians.value, rad.value) })
  }
  return segs
})

function arcPath(a1: number, a2: number): string {
  const sx = CX + R * Math.cos(a1)
  const sy = CY - R * Math.sin(a1)
  const ex = CX + R * Math.cos(a2)
  const ey = CY - R * Math.sin(a2)
  const la = (a2 - a1) > Math.PI ? 1 : 0
  return `M ${sx} ${sy} A ${R} ${R} 0 ${la} 0 ${ex} ${ey}`
}

// Small angle arc near origin
const smallArc = computed(() => {
  const r = 36
  const ex = CX + r * Math.cos(rad.value)
  const ey = CY - r * Math.sin(rad.value)
  const la = angleDeg.value > 180 ? 1 : 0
  return `M ${CX + r} ${CY} A ${r} ${r} 0 ${la} 0 ${ex} ${ey}`
})

// Radian boundary tick label positions (just outside the circle)
function tickX(k: number): number {
  return CX + (R + 18) * Math.cos(k)
}
function tickY(k: number): number {
  return CY - (R + 18) * Math.sin(k)
}

// Display strings
const degStr = computed(() => `${Math.round(angleDeg.value)}°`)
const radStr = computed(() => {
  const r = rad.value
  if (r < 0.01) return '0'
  if (Math.abs(r - Math.PI * 2) < 0.02) return '2π'
  if (Math.abs(r - Math.PI) < 0.01) return 'π'
  if (Math.abs(r - Math.PI / 2) < 0.01) return 'π/2'
  if (Math.abs(r - 3 * Math.PI / 2) < 0.01) return '3π/2'
  return r.toFixed(2)
})

function toFracHtml(s: string): string {
  let prefix = ''
  let rest = s
  if (s.startsWith('-')) { prefix = '−'; rest = s.slice(1) }
  const idx = rest.indexOf('/')
  if (idx === -1) return prefix + rest
  const num = rest.slice(0, idx)
  const den = rest.slice(idx + 1)
  return `${prefix}<span class="frac"><span class="frac-num">${num}</span><span class="frac-den">${den}</span></span>`
}

const radHtml = computed(() => toFracHtml(radStr.value))

// Legend items
const legendItems = computed(() => {
  const items: { idx: number; label: string }[] = []
  for (let i = 0; i < fullRadians.value; i++) {
    items.push({ idx: i, label: '1' })
  }
  if (partialRad.value > 0.01) {
    const n = fullRadians.value
    items.push({ idx: n, label: partialRad.value.toFixed(2) })
  }
  return items
})

// Straightened bar segments
const barSegments = computed(() => {
  const segs: { x: number; w: number }[] = []
  for (let i = 0; i < fullRadians.value; i++) {
    segs.push({ x: 10 + i * BAR_UNIT, w: BAR_UNIT })
  }
  if (partialRad.value > 0.005) {
    segs.push({ x: 10 + fullRadians.value * BAR_UNIT, w: partialRad.value * BAR_UNIT })
  }
  return segs
})

function setRad(r: number) {
  angleDeg.value = r * 180 / Math.PI
}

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
  const sx = (e.clientX - rect.left) / rect.width * 320
  const sy = (e.clientY - rect.top) / rect.height * 320
  let deg = Math.atan2(CY - sy, sx - CX) * 180 / Math.PI
  if (deg < 0) deg += 360
  angleDeg.value = deg
}

// «Попробуй»: короткие наблюдения, которые стоит сделать руками
const tries = useTries('radian-demo', [
  { id: 'two', text: 'Поставь угол в 2 радиана. Сколько это градусов?', check: () => Math.abs(angleDeg.value - 114.59) < 0.6 },
  { id: 'pi', text: 'Найди угол, при котором радиус укладывается в дугу ровно π раз.', check: () => Math.abs(angleDeg.value - 180) < 1e-9 },
], computed(() => !!dragging.value))
</script>

<style scoped>
/* панель с легендой меняет высоту — выравниваем по верху, чтобы не прыгала */
.rd-layout {
  align-items: start;
}

/* SVG elements: оси здесь — тонкие линии цвета сетки */
.axis { stroke: var(--vp-c-divider); stroke-width: 1.5; }
.ax-lbl { fill: var(--vp-c-text-3); font-size: 12px; }
.tk-lbl { fill: var(--vp-c-text-3); font-size: 11px; }
.bg-circle { fill: none; stroke: var(--vp-c-divider); stroke-width: 1.5; }
.rad-ref { stroke: var(--vp-c-text-3); stroke-width: 2; stroke-dasharray: 5 4; }
.rad-vec { stroke: var(--vp-c-brand-1); stroke-width: 2.25; stroke-linecap: round; }
.ang-arc { fill: none; stroke: var(--vp-c-warning-1); stroke-width: 2.25; stroke-linecap: round; }
.origin { fill: var(--vp-c-text-2); }
.drag-pt { fill: var(--vp-c-brand-1); stroke: var(--vp-c-bg); stroke-width: 2; cursor: grab; }
.drag-pt:active { cursor: grabbing; }
.ang-text { fill: var(--vp-c-warning-1); font-size: 12px; font-weight: 600; }
.rad-lbl { fill: var(--vp-c-text-1); font-size: 12px; font-weight: 700; }

/* Arc segment stroke colors */
.arc-seg { fill: none; stroke-width: 9; stroke-linecap: butt; }
.c0 { stroke: #f97316; }
.c1 { stroke: #22c55e; }
.c2 { stroke: #06b6d4; }
.c3 { stroke: #a855f7; }
.c4 { stroke: #f43f5e; }
.c5 { stroke: #eab308; }

/* Fill colors shared by legend swatches (HTML) and bar segments (SVG) */
.c0-fill { background: #f97316; fill: #f97316; }
.c1-fill { background: #22c55e; fill: #22c55e; }
.c2-fill { background: #06b6d4; fill: #06b6d4; }
.c3-fill { background: #a855f7; fill: #a855f7; }
.c4-fill { background: #f43f5e; fill: #f43f5e; }
.c5-fill { background: #eab308; fill: #eab308; }

.legend {
  border-top: 1px dashed var(--vp-c-divider);
  padding: 0.55rem 0 0.5rem;
  min-height: 2rem;
}
.leg-title { color: var(--vp-c-text-2); font-size: 0.8rem; margin-bottom: 0.4rem; }
/* Отрезков бывает до 7 — место под две строки зарезервировано заранее,
 * чтобы панель не меняла высоту при движении слайдера */
.leg-rows {
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: 0.25rem 0.7rem;
  min-height: 3.35rem;
}
.leg-row { display: flex; align-items: center; font-size: 0.85rem; font-variant-numeric: tabular-nums; }

.swatch {
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 2px;
  margin-right: 7px;
  flex-shrink: 0;
}

/* Straightened bar */
.bar-section { margin-top: 0.75rem; }
.bar-title { color: var(--vp-c-text-2); font-size: 0.85rem; margin-bottom: 0.4rem; }
.bar-svg { width: 100%; max-width: 600px; overflow: visible; }
.radius-bar { fill: var(--vp-c-brand-1); opacity: 0.55; }
.bar-seg { opacity: 0.85; }
.bar-lbl { fill: var(--vp-c-text-2); font-size: 11px; }
.tick { stroke: var(--vp-c-text-2); stroke-width: 1.5; }
.tick-n { fill: var(--vp-c-text-1); font-size: 11px; font-weight: 700; }

</style>
