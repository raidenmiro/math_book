<template>
  <figure class="ig-figure ig-explore density-area">
    <div class="ig-explore-grid">
      <svg
        ref="svgEl"
        class="ig-canvas ig-plot ig-plot--drag"
        :class="{ 'is-dragging': drag !== null }"
        :viewBox="`0 0 ${W} ${H}`"
        role="img"
        :aria-label="ariaLabel"
        @pointerdown="onDown"
        @pointermove="onMove"
        @pointerup="drag = null"
        @pointercancel="drag = null"
      >
        <defs>
          <clipPath :id="clipId">
            <rect :x="s.left" :y="s.top" :width="W - s.left - s.right" :height="H - s.top - s.bottom" />
          </clipPath>
        </defs>
        <PlotAxes :s="s" :x-name="xName" y-name="плотность f(x)" :y-count="4" />
        <g :clip-path="`url(#${clipId})`">
          <path class="da-area" :d="area" />
          <path class="ig-curve" :d="curve" />
        </g>
        <line class="da-edge" :x1="s.px(a)" :y1="s.py(0)" :x2="s.px(a)" :y2="s.top" />
        <line class="da-edge" :x1="s.px(b)" :y1="s.py(0)" :x2="s.px(b)" :y2="s.top" />
        <circle class="ig-knob" :cx="s.px(a)" :cy="s.py(0)" r="6.5" />
        <circle class="ig-knob" :cx="s.px(b)" :cy="s.py(0)" r="6.5" />
        <text class="da-prob ig-halo" :x="s.px((a + b) / 2)" :y="s.top + 14" text-anchor="middle">{{ pct(prob) }}</text>
      </svg>

      <div class="ig-readout">
        <p class="ig-eq">
          <i>P</i>({{ aLabel }} &lt; X &lt; {{ bLabel }}) = площадь
        </p>
        <div class="ig-stat">
          <span>граница a</span><strong>{{ aLabel }}</strong>
        </div>
        <div class="ig-stat">
          <span>граница b</span><strong>{{ bLabel }}</strong>
        </div>
        <div class="ig-stat">
          <span>площадь между ними</span><strong class="ig-col-brand">{{ fmt(prob, 4) }}</strong>
        </div>
        <div v-if="kind === 'normal'" class="ig-stat">
          <span>z для a и b: (x − μ) / σ</span><strong>{{ aOpen ? '−∞' : fmt((a - mu) / sigma, 2) }} / {{ bOpen ? '∞' : fmt((b - mu) / sigma, 2) }}</strong>
        </div>
        <div class="ig-stat">
          <span>среднее / σ</span><strong>{{ fmt(stats.mean, 2) }} / {{ fmt(stats.sd, 2) }}</strong>
        </div>
        <p class="ig-eq-note">
          Вероятность попасть в отрезок — площадь под кривой над ним. Вся площадь равна 1.
          Тяни границы по оси. Граница на краю графика означает «без ограничения».
        </p>
      </div>
    </div>

    <div class="ig-controls da-controls">
      <div class="ig-row">
        <button type="button" class="ig-btn" :class="{ active: kind === 'normal' }" @click="setKind('normal')">
          нормальное
        </button>
        <button type="button" class="ig-btn" :class="{ active: kind === 'exp' }" @click="setKind('exp')">
          экспоненциальное
        </button>
        <button type="button" class="ig-btn" :class="{ active: kind === 'uniform' }" @click="setKind('uniform')">
          равномерное
        </button>
      </div>
      <template v-if="kind === 'normal'">
        <div class="ig-sliderline">
          <span class="ig-slider-name">μ</span>
          <input v-model.number="mu" class="ig-slider" type="range" min="10" max="70" step="1" aria-label="Среднее μ" />
          <span class="ig-slider-value">{{ mu }}</span>
        </div>
        <div class="ig-sliderline">
          <span class="ig-slider-name">σ</span>
          <input v-model.number="sigma" class="ig-slider" type="range" min="2" max="15" step="0.5" aria-label="Стандартное отклонение σ" />
          <span class="ig-slider-value">{{ sigma }}</span>
        </div>
        <div class="ig-row">
          <button v-for="kk in [1, 2, 3]" :key="kk" type="button" class="ig-btn" @click="around(kk)">
            μ ± {{ kk === 1 ? '' : kk }}σ
          </button>
        </div>
      </template>
      <div v-else-if="kind === 'exp'" class="ig-sliderline">
        <span class="ig-slider-name">среднее</span>
        <input v-model.number="m" class="ig-slider" type="range" min="2" max="30" step="1" aria-label="Среднее значение" />
        <span class="ig-slider-value">{{ m }}</span>
      </div>
      <div v-else class="ig-sliderline">
        <span class="ig-slider-name">длина</span>
        <input v-model.number="len" class="ig-slider" type="range" min="5" max="60" step="1" aria-label="Длина отрезка" />
        <span class="ig-slider-value">{{ len }}</span>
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
import { clamp, fnPath, makeScale, svgPoint } from '../interactive/calc'
import { fmt, normCdf, normPdf, pct } from '../interactive/prob'

type Kind = 'normal' | 'exp' | 'uniform'

const props = withDefaults(defineProps<{
  start?: Kind
  mu?: number
  sigma?: number
  a?: number
  b?: number
  xName?: string
  label?: string
  tries?: boolean
}>(), {
  start: 'normal',
  mu: 40,
  sigma: 8,
  a: 30,
  b: 50,
  xName: 'минуты',
  tries: true,
})

const W = 360
const H = 280
const X: [number, number] = [0, 80]
const clipId = `da-${useId()}`

const kind = ref<Kind>(props.start)
const mu = ref(props.mu)
const sigma = ref(props.sigma)
const m = ref(10)
const len = ref(15)
const a = ref(props.a)
const b = ref(props.b)

const pdf = computed<(x: number) => number>(() => {
  if (kind.value === 'normal') return (x) => normPdf(x, mu.value, sigma.value)
  if (kind.value === 'exp') return (x) => (x < 0 ? 0 : Math.exp(-x / m.value) / m.value)
  return (x) => (x >= 0 && x <= len.value ? 1 / len.value : 0)
})
const cdf = (x: number) => {
  if (kind.value === 'normal') return normCdf((x - mu.value) / sigma.value)
  if (kind.value === 'exp') return x <= 0 ? 0 : 1 - Math.exp(-x / m.value)
  return clamp(x / len.value, 0, 1)
}
const stats = computed(() => {
  if (kind.value === 'normal') return { mean: mu.value, sd: sigma.value }
  if (kind.value === 'exp') return { mean: m.value, sd: m.value }
  return { mean: len.value / 2, sd: len.value / Math.sqrt(12) }
})

// граница на краю графика — «без ограничения»
const aOpen = computed(() => a.value <= X[0] && kind.value === 'normal')
const bOpen = computed(() => b.value >= X[1])
const prob = computed(() => (bOpen.value ? 1 : cdf(b.value)) - (aOpen.value ? 0 : cdf(a.value)))
const aLabel = computed(() => (aOpen.value ? '−∞' : fmt(a.value, 1)))
const bLabel = computed(() => (bOpen.value ? '∞' : fmt(b.value, 1)))

const yTop = computed(() => {
  const peak = kind.value === 'normal' ? normPdf(0, 0, sigma.value) : kind.value === 'exp' ? 1 / m.value : 1 / len.value
  return Math.ceil(peak * 1.2 * 100) / 100
})
const s = computed(() => makeScale(X, [0, yTop.value], W, H, { left: 40, top: 14 }))
const curve = computed(() => fnPath(pdf.value, s.value, X[0], X[1], 400))
const area = computed(() => {
  const n = 160
  const pts: string[] = []
  for (let i = 0; i <= n; i++) {
    const x = a.value + (b.value - a.value) * i / n
    pts.push(`${s.value.px(x).toFixed(1)},${s.value.py(Math.min(pdf.value(x), yTop.value)).toFixed(1)}`)
  }
  return `M${s.value.px(a.value).toFixed(1)},${s.value.py(0).toFixed(1)}L${pts.join('L')}L${s.value.px(b.value).toFixed(1)},${s.value.py(0).toFixed(1)}Z`
})

function setKind(k: Kind) {
  kind.value = k
  if (k === 'exp') { a.value = m.value; b.value = X[1] }
  else if (k === 'uniform') { a.value = 12; b.value = X[1] }
  else { a.value = props.a; b.value = props.b }
}
function around(k: number) {
  a.value = clamp(mu.value - k * sigma.value, X[0], X[1])
  b.value = clamp(mu.value + k * sigma.value, X[0], X[1])
}

const svgEl = ref<SVGSVGElement | null>(null)
const drag = ref<'a' | 'b' | null>(null)
function pointer(e: PointerEvent) {
  return svgEl.value ? svgPoint(e, svgEl.value, W, H) : null
}
function onDown(e: PointerEvent) {
  const p = pointer(e)
  if (!p) return
  const x = s.value.ix(p.x)
  drag.value = Math.abs(x - a.value) <= Math.abs(x - b.value) ? 'a' : 'b'
  ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
  onMove(e)
}
function onMove(e: PointerEvent) {
  const p = pointer(e)
  if (!p || drag.value === null) return
  const x = Math.round(clamp(s.value.ix(p.x), X[0], X[1]) * 2) / 2
  if (drag.value === 'a') a.value = Math.min(x, b.value)
  else b.value = Math.max(x, a.value)
}

const ariaLabel = computed(() =>
  `Плотность распределения. Вероятность попасть между ${aLabel.value} и ${bLabel.value} равна ${fmt(prob.value, 4)}.`,
)

const near = (u: number, v: number) => Math.abs(u - v) < 0.6
const tt = useTries('density-area', [
  {
    id: 'sigma',
    text: 'Поставь границы в μ − σ и μ + σ при любых μ и σ. Меняется ли площадь между ними?',
    check: () => drag.value === null && kind.value === 'normal' && near(a.value, mu.value - sigma.value) && near(b.value, mu.value + sigma.value) && (mu.value !== props.mu || sigma.value !== props.sigma),
  },
  {
    id: 'late',
    text: 'При μ = 40 и σ = 8 найди долю значений больше 60.',
    check: () => drag.value === null && kind.value === 'normal' && mu.value === 40 && sigma.value === 8 && near(a.value, 60) && bOpen.value,
  },
  {
    id: 'exp',
    text: 'Переключись на экспоненциальное и меняй среднее. Какая доля значений всегда больше среднего?',
    check: () => kind.value === 'exp' && m.value !== 10 && near(a.value, m.value) && bOpen.value,
  },
])
</script>

<style scoped>
.da-area { fill: var(--vp-c-brand-1); fill-opacity: 0.28; }
.da-edge { stroke: var(--vp-c-brand-1); stroke-width: 1.25; stroke-dasharray: 3 3; }
.da-prob { fill: var(--vp-c-brand-1); font-size: 13px; font-weight: 600; }
.da-controls { flex-direction: column; align-items: stretch; }
.da-controls .ig-slider-name { min-width: 4.5em; }
</style>
