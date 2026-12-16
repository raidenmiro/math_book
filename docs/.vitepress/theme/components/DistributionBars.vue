<template>
  <figure class="ig-figure ig-explore distribution-bars">
    <div class="ig-explore-grid">
      <svg
        ref="svgEl"
        class="ig-canvas ig-plot ig-plot--drag"
        :viewBox="`0 0 ${W} ${H}`"
        role="img"
        :aria-label="ariaLabel"
        @pointerdown="onDown"
        @pointermove="onMove"
        @pointerup="dragging = false"
        @pointercancel="dragging = false"
      >
        <PlotAxes :s="s" x-name="k" y-name="P(X = k)" :x-count="8" />
        <rect
          v-for="b in bars" :key="b.k"
          class="db-bar" :class="b.k <= k ? 'is-left' : 'is-right'"
          :x="s.px(b.k) - bw / 2" :y="s.py(b.p)" :width="bw" :height="Math.max(0, s.py(0) - s.py(b.p))"
        />
        <g v-if="overlay && mode === 'binom'">
          <circle v-for="b in ghost" :key="'g' + b.k" class="db-ghost" :cx="s.px(b.k)" :cy="s.py(b.p)" r="3" />
        </g>
        <line class="db-cut" :x1="s.px(k + 0.5)" :y1="s.py(0)" :x2="s.px(k + 0.5)" :y2="s.top + 18" />
        <circle class="ig-knob" :cx="s.px(k + 0.5)" :cy="s.py(0)" r="6.5" />
      </svg>

      <div class="ig-readout">
        <p class="ig-eq">
          <span v-if="mode === 'binom'"><i>P</i>(X = k) = C(<i>n</i>, k) · <i>p</i><sup>k</sup> · (1 − <i>p</i>)<sup><i>n</i> − k</sup></span>
          <span v-else><i>P</i>(X = k) = λ<sup>k</sup> e<sup>−λ</sup> / k!</span>
        </p>
        <div class="ig-stat">
          <span><i>P</i>(X = {{ k }})</span><strong>{{ fmt(pmf(k), 4) }}</strong>
        </div>
        <div class="ig-stat">
          <span><i>P</i>(X ≤ {{ k }})</span><strong class="ig-col-brand">{{ fmt(left, 4) }}</strong>
        </div>
        <div class="ig-stat">
          <span><i>P</i>(X ≥ {{ k + 1 }})</span><strong class="ig-col-indigo">{{ fmt(1 - left, 4) }}</strong>
        </div>
        <div class="ig-stat">
          <span>самое вероятное k</span><strong>{{ mode_k }}</strong>
        </div>
        <div class="ig-stat">
          <span>среднее {{ mode === 'binom' ? 'np' : 'λ' }}</span><strong>{{ fmt(mean, 2) }}</strong>
        </div>
        <p class="ig-eq-note">
          Высота столбика — вероятность значения. Сумма всех высот равна 1.
          Граница делит значения на «не больше k» и «больше k»: двигай её мышью или пальцем.
        </p>
      </div>
    </div>

    <div class="ig-controls db-controls">
      <div class="ig-row">
        <button type="button" class="ig-btn" :class="{ active: mode === 'binom' }" @click="setMode('binom')">
          биномиальное
        </button>
        <button type="button" class="ig-btn" :class="{ active: mode === 'poisson' }" @click="setMode('poisson')">
          Пуассона
        </button>
        <button v-if="mode === 'binom'" type="button" class="ig-btn" :class="{ active: overlay }" @click="overlay = !overlay">
          сравнить с Пуассоном
        </button>
      </div>
      <template v-if="mode === 'binom'">
        <div class="ig-sliderline">
          <span class="ig-slider-name">n</span>
          <input v-model.number="n" class="ig-slider" type="range" min="1" max="40" step="1" aria-label="Число испытаний n" />
          <span class="ig-slider-value">{{ n }}</span>
        </div>
        <div class="ig-sliderline">
          <span class="ig-slider-name">p</span>
          <input v-model.number="p" class="ig-slider" type="range" min="0.01" max="0.99" step="0.01" aria-label="Вероятность успеха p" />
          <span class="ig-slider-value">{{ fmt(p, 2) }}</span>
        </div>
      </template>
      <div v-else class="ig-sliderline">
        <span class="ig-slider-name">λ</span>
        <input v-model.number="lambda" class="ig-slider" type="range" min="0.2" max="15" step="0.1" aria-label="Среднее число событий λ" />
        <span class="ig-slider-value">{{ fmt(lambda, 1) }}</span>
      </div>
      <div class="ig-sliderline">
        <span class="ig-slider-name">k</span>
        <input v-model.number="k" class="ig-slider" type="range" min="0" :max="kMax" step="1" aria-label="Граница k" />
        <span class="ig-slider-value">{{ k }}</span>
      </div>
    </div>
    <TryList v-if="tries" :tries="tt" />
    <figcaption v-if="label" class="ig-caption ig-caption-below">
      {{ label }}
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import PlotAxes from '../interactive/PlotAxes.vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { clamp, makeScale, svgPoint } from '../interactive/calc'
import { binomPmf, fmt, poissonPmf } from '../interactive/prob'

const props = withDefaults(defineProps<{
  n?: number
  p?: number
  lambda?: number
  start?: 'binom' | 'poisson'
  label?: string
  tries?: boolean
}>(), {
  n: 8,
  p: 0.1,
  lambda: 2,
  start: 'binom',
  tries: true,
})

const W = 360
const H = 280

const mode = ref(props.start)
const n = ref(props.n)
const p = ref(props.p)
const lambda = ref(props.lambda)
const k = ref(0)
const overlay = ref(false)
const lambdaMoved = ref(false)
watch(lambda, () => { lambdaMoved.value = true })

const kMax = computed(() => (mode.value === 'binom'
  ? n.value
  : Math.min(40, Math.ceil(lambda.value + 4 * Math.sqrt(lambda.value) + 4))))
watch(kMax, (m) => { if (k.value > m) k.value = m })

const pmf = (j: number) => (mode.value === 'binom' ? binomPmf(n.value, p.value, j) : poissonPmf(lambda.value, j))
const mean = computed(() => (mode.value === 'binom' ? n.value * p.value : lambda.value))
const bars = computed(() => Array.from({ length: kMax.value + 1 }, (_, j) => ({ k: j, p: pmf(j) })))
const ghost = computed(() => bars.value.map((b) => ({ k: b.k, p: poissonPmf(n.value * p.value, b.k) })))
const left = computed(() => bars.value.filter((b) => b.k <= k.value).reduce((a, b) => a + b.p, 0))
const mode_k = computed(() => bars.value.reduce((best, b) => (b.p > best.p + 1e-12 ? b : best), bars.value[0]).k)

const yTop = computed(() => {
  const m = Math.max(...bars.value.map((b) => b.p), ...(overlay.value && mode.value === 'binom' ? ghost.value.map((b) => b.p) : [0]))
  return Math.min(1, Math.ceil(m * 1.15 * 20) / 20)
})
const s = computed(() => makeScale([-0.6, kMax.value + 0.6], [0, yTop.value], W, H, { left: 40, top: 14 }))
const bw = computed(() => Math.max(2, Math.min(28, (s.value.px(1) - s.value.px(0)) * 0.72)))

function setMode(m: 'binom' | 'poisson') {
  mode.value = m
  k.value = 0
}

const svgEl = ref<SVGSVGElement | null>(null)
const dragging = ref(false)
function onDown(e: PointerEvent) {
  dragging.value = true
  ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
  onMove(e)
}
function onMove(e: PointerEvent) {
  if (!dragging.value || !svgEl.value) return
  const pt = svgPoint(e, svgEl.value, W, H)
  k.value = clamp(Math.round(s.value.ix(pt.x) - 0.5), 0, kMax.value)
}

const ariaLabel = computed(() =>
  `${mode.value === 'binom' ? `Биномиальное распределение, n = ${n.value}, p = ${fmt(p.value, 2)}` : `Распределение Пуассона, λ = ${fmt(lambda.value, 1)}`}. P(X ≤ ${k.value}) = ${fmt(left.value, 4)}.`,
)

const tt = useTries('distribution-bars', [
  {
    id: 'tail',
    text: 'При <i>n</i> = 8 и <i>p</i> = 0.1 найди вероятность двух и больше успехов.',
    check: () => !dragging.value && mode.value === 'binom' && n.value === 8 && Math.abs(p.value - 0.1) < 1e-9 && k.value === 1,
  },
  {
    id: 'rare',
    text: 'Поставь <i>n</i> = 40, <i>p</i> = 0.05 и включи сравнение с Пуассоном. Насколько точки совпадают со столбиками?',
    check: () => mode.value === 'binom' && n.value === 40 && p.value <= 0.05 + 1e-9 && overlay.value,
  },
  {
    id: 'lambda',
    text: 'Переключись на Пуассона и подвигай λ. Где оказывается самый высокий столбик?',
    check: () => mode.value === 'poisson' && lambdaMoved.value,
  },
])
</script>

<style scoped>
.db-bar.is-left { fill: var(--vp-c-brand-1); fill-opacity: 0.75; }
.db-bar.is-right { fill: var(--vp-c-indigo-1); fill-opacity: 0.35; }
.db-ghost { fill: var(--vp-c-warning-1); stroke: var(--vp-c-bg); stroke-width: 1; }
.db-cut { stroke: var(--vp-c-text-2); stroke-width: 1.25; stroke-dasharray: 3 3; }
.db-controls { flex-direction: column; align-items: stretch; }
</style>
