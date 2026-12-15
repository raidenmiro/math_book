<template>
  <figure class="ig-figure ig-explore gradient-map">
    <div class="ig-explore-grid">
      <svg
        ref="svgEl"
        class="ig-canvas ig-plot ig-plot--drag"
        :class="{ 'is-dragging': dragging }"
        :viewBox="`0 0 ${W} ${H}`"
        role="img"
        :aria-label="ariaLabel"
        @pointerdown="onDown"
        @pointermove="onMove"
        @pointerup="dragging = false"
        @pointercancel="dragging = false"
      >
        <defs>
          <clipPath :id="clipId">
            <rect :x="s.left" :y="s.top" :width="W - s.left - s.right" :height="H - s.top - s.bottom" />
          </clipPath>
        </defs>
        <PlotAxes :s="s" x-name="соцсети, тыс. ₽" y-name="поиск, тыс. ₽" />
        <g :clip-path="`url(#${clipId})`">
          <path v-for="l in levels" :key="l.v" class="ig-level" :class="{ 'ig-level--hi': l.hi }" :d="l.d" />
          <text v-for="l in levels" :key="'t' + l.v" class="gm-level-num ig-halo" :x="l.at[0]" :y="l.at[1]" text-anchor="middle">{{ l.v }}</text>
          <!-- линия уровня через текущую точку -->
          <path class="gm-here" :d="hereLevel" />
          <circle class="gm-peak" :cx="s.px(PEAK[0])" :cy="s.py(PEAK[1])" r="3" />
          <g v-if="parts && gLen > 0.5">
            <line class="gm-part" :x1="s.px(x)" :y1="s.py(y)" :x2="s.px(x + gx * k)" :y2="s.py(y)" />
            <line class="gm-part" :x1="s.px(x + gx * k)" :y1="s.py(y)" :x2="s.px(x + gx * k)" :y2="s.py(y + gy * k)" />
          </g>
          <g class="gm-dir">
            <line :x1="s.px(x)" :y1="s.py(y)" :x2="s.px(x + ux * 3)" :y2="s.py(y + uy * 3)" />
            <polygon :points="headPoints(s.px(x), s.py(y), s.px(x + ux * 3), s.py(y + uy * 3))" />
          </g>
          <g v-if="gLen > 0.5" class="gm-grad">
            <line :x1="s.px(x)" :y1="s.py(y)" :x2="s.px(x + gx * k)" :y2="s.py(y + gy * k)" />
            <polygon :points="headPoints(s.px(x), s.py(y), s.px(x + gx * k), s.py(y + gy * k), 11, 5)" />
          </g>
        </g>
        <circle class="ig-knob" :cx="s.px(x)" :cy="s.py(y)" r="7" />
      </svg>

      <div class="ig-readout">
        <p class="ig-eq">
          <i>P</i>({{ f2(x) }}, {{ f2(y) }}) = <span class="ig-res">{{ f2(P(x, y)) }}</span>
        </p>
        <div class="ig-stat">
          <span>∂<i>P</i>/∂<i>x</i> = 60 − 4<i>x</i> − <i>y</i></span><strong class="ig-col-brand">{{ f2(gx) }}</strong>
        </div>
        <div class="ig-stat">
          <span>∂<i>P</i>/∂<i>y</i> = 50 − <i>x</i> − 2<i>y</i></span><strong class="ig-col-brand">{{ f2(gy) }}</strong>
        </div>
        <div class="ig-stat">
          <span>длина градиента |∇<i>P</i>|</span><strong class="ig-col-brand">{{ f2(gLen) }}</strong>
        </div>
        <div class="ig-stat">
          <span>рост вдоль <i>u</i>: ∇<i>P</i> · <i>u</i></span><strong class="ig-col-warning">{{ f2(du) }}</strong>
        </div>
        <div class="ig-verdict" :class="verdict.cls">
          {{ verdict.text }}
        </div>
        <p class="ig-eq-note">
          Тонкие линии — линии уровня: вдоль каждой прибыль одинакова. Синяя стрелка — градиент,
          жёлтая — выбранное направление <i>u</i>. Точку можно тянуть.
        </p>
      </div>
    </div>

    <div class="ig-controls gm-controls">
      <div class="ig-sliderline">
        <span class="ig-slider-name ig-col-warning">u, °</span>
        <input v-model.number="angle" class="ig-slider" type="range" min="0" max="355" step="5" aria-label="Направление u в градусах" />
        <span class="ig-slider-value">{{ angle }}°</span>
      </div>
      <div class="ig-row">
        <button type="button" class="ig-btn" :disabled="gLen < 0.5" @click="alignToGrad">
          u по градиенту
        </button>
        <label class="ig-toggle">
          <input v-model="parts" type="checkbox" />
          частные производные
        </label>
      </div>
    </div>
    <TryList v-if="tries" :tries="tt" />
    <figcaption v-if="label" class="ig-caption ig-caption-below">
      {{ label }}
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import PlotAxes from '../interactive/PlotAxes.vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { clamp, contourPath, headPoints, makeScale, svgPoint } from '../interactive/calc'

const props = withDefaults(defineProps<{
  x?: number
  y?: number
  label?: string
  tries?: boolean
}>(), {
  x: 5,
  y: 10,
  tries: true,
})

// прибыль от бюджетов на два канала; максимум 800 в точке (10, 20)
const P = (x: number, y: number) => 60 * x + 50 * y - 2 * x * x - y * y - x * y
const PEAK = [10, 20]
const W = 360
const H = 360
const s = makeScale([0, 24], [0, 24], W, H, { left: 34, right: 12, top: 12, bottom: 34 })
const clipId = `gm-${useId()}`
// стрелка градиента: 0.12 деления на единицу градиента, но не длиннее 8 делений
const K = 0.12

const levels = [100, 200, 300, 400, 500, 600, 700, 780].map((v) => {
  // подпись уровня — на луче из вершины вправо-вниз
  let r = 0
  for (let t = 0; t < 30; t += 0.05) if (P(PEAK[0] + t * 0.6, PEAK[1] - t * 0.8) >= v) r = t
  return {
    v, hi: v === 600 || v === 780,
    d: contourPath(P, v, s, 80),
    at: [s.px(PEAK[0] + r * 0.6), s.py(PEAK[1] - r * 0.8) + 4] as const,
  }
}).filter((l) => l.at[1] < H - s.bottom - 4 && l.at[0] < W - s.right - 12)

const x = ref(props.x)
const y = ref(props.y)
const angle = ref(0)
const parts = ref(false)

const gx = computed(() => 60 - 4 * x.value - y.value)
const gy = computed(() => 50 - x.value - 2 * y.value)
const gLen = computed(() => Math.hypot(gx.value, gy.value))
const k = computed(() => (gLen.value * K > 8 ? 8 / gLen.value : K))
const ux = computed(() => Math.cos(angle.value * Math.PI / 180))
const uy = computed(() => Math.sin(angle.value * Math.PI / 180))
const du = computed(() => gx.value * ux.value + gy.value * uy.value)
const hereLevel = computed(() => contourPath(P, P(x.value, y.value), s, 80))

const verdict = computed(() => {
  if (gLen.value < 0.5) return { cls: 'ig-verdict--pos', text: 'Вершина: градиент нулевой, расти некуда' }
  if (Math.abs(du.value) < 0.06 * gLen.value) return { cls: 'ig-verdict--zero', text: 'u идёт вдоль линии уровня: прибыль почти не меняется' }
  if (du.value > 0.98 * gLen.value) return { cls: 'ig-verdict--pos', text: 'u смотрит по градиенту: это самый быстрый рост' }
  return du.value > 0
    ? { cls: 'ig-verdict--pos', text: 'Вдоль u прибыль растёт, но не быстрее всего' }
    : { cls: 'ig-verdict--neg', text: 'Вдоль u прибыль падает' }
})

function alignToGrad() {
  const a = Math.atan2(gy.value, gx.value) * 180 / Math.PI
  angle.value = (Math.round(a / 5) * 5 + 360) % 360
}

const f2 = (v: number) => Number(v.toFixed(2)).toString().replace('-', '−')

const svgEl = ref<SVGSVGElement | null>(null)
const dragging = ref(false)
function moveTo(e: PointerEvent) {
  if (!svgEl.value) return
  const p = svgPoint(e, svgEl.value, W, H)
  x.value = clamp(Math.round(s.ix(p.x) * 2) / 2, 0, 24)
  y.value = clamp(Math.round(s.iy(p.y) * 2) / 2, 0, 24)
}
function onDown(e: PointerEvent) {
  dragging.value = true
  ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
  moveTo(e)
}
function onMove(e: PointerEvent) {
  if (dragging.value) moveTo(e)
}

const ariaLabel = computed(() =>
  `Карта прибыли с линиями уровня. Точка (${f2(x.value)}, ${f2(y.value)}), прибыль ${f2(P(x.value, y.value))}, градиент (${f2(gx.value)}, ${f2(gy.value)}).`,
)

const tt = useTries('gradient-map', [
  {
    id: 'level',
    text: 'Поверни <i>u</i> так, чтобы прибыль вдоль него не менялась. Куда смотрит <i>u</i> относительно линии уровня и градиента?',
    check: () => gLen.value > 5 && Math.abs(du.value) < 0.06 * gLen.value,
  },
  {
    id: 'steep',
    text: 'Поверни <i>u</i> по градиенту. Рост вдоль <i>u</i> сравняется с длиной градиента.',
    check: () => gLen.value > 5 && du.value > 0.99 * gLen.value,
  },
  {
    id: 'peak',
    text: 'Найди точку, где градиент нулевой.',
    check: () => !dragging.value && gLen.value < 0.5,
  },
])
</script>

<style scoped>
.gm-level-num { fill: var(--vp-c-text-3); font-size: 9px; }
.gm-here { fill: none; stroke: var(--vp-c-text-1); stroke-width: 1.25; stroke-dasharray: 4 3; }
.gm-peak { fill: var(--vp-c-text-3); }
.gm-grad line { stroke: var(--vp-c-brand-1); stroke-width: 2.5; stroke-linecap: round; }
.gm-grad polygon { fill: var(--vp-c-brand-1); }
.gm-dir line { stroke: var(--vp-c-warning-1); stroke-width: 2; stroke-linecap: round; }
.gm-dir polygon { fill: var(--vp-c-warning-1); }
.gm-part { stroke: var(--vp-c-brand-1); stroke-width: 1.25; stroke-dasharray: 3 3; }
.gm-controls { flex-direction: column; align-items: stretch; }
.gradient-map .ig-verdict { min-height: 3.2em; }
</style>
