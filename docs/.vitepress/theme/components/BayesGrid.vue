<template>
  <figure class="ig-figure ig-explore bayes-grid">
    <div class="ig-explore-grid">
      <svg class="ig-canvas ig-plot" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="ariaLabel">
        <path class="bg-cell bg-tn" :d="paths.tn" />
        <path class="bg-cell bg-fp" :d="paths.fp" />
        <path class="bg-cell bg-fn" :d="paths.fn" />
        <path class="bg-cell bg-tp" :d="paths.tp" />
        <g class="bg-legend">
          <rect class="bg-tp" x="10" :y="LY" width="9" height="9" />
          <text x="23" :y="LY + 8">поймано: {{ counts.tp }}</text>
          <rect class="bg-fn" x="190" :y="LY" width="9" height="9" />
          <text x="203" :y="LY + 8">пропущено: {{ counts.fn }}</text>
          <rect class="bg-fp" x="10" :y="LY + 16" width="9" height="9" />
          <text x="23" :y="LY + 24">ложная тревога: {{ counts.fp }}</text>
          <rect class="bg-tn" x="190" :y="LY + 16" width="9" height="9" />
          <text x="203" :y="LY + 24">остальные: {{ counts.tn }}</text>
        </g>
      </svg>

      <div class="ig-readout">
        <p class="ig-eq">
          <i>P</i>(+ | сработала) = <span class="ig-col-brand">{{ counts.tp }}</span> / ({{ counts.tp }} + <span class="ig-col-warning">{{ counts.fp }}</span>)
        </p>
        <div class="ig-stat">
          <span>доля «+» до проверки</span><strong>{{ pct(base) }}</strong>
        </div>
        <div class="ig-stat">
          <span>ловит «+»</span><strong>{{ pct(sens) }}</strong>
        </div>
        <div class="ig-stat">
          <span>ложные тревоги среди «−»</span><strong>{{ pct(fpr) }}</strong>
        </div>
        <div class="ig-stat">
          <span><i>P</i>(+ | сработала), формула</span><strong class="ig-col-brand">{{ fmt(post, 3) }}</strong>
        </div>
        <div class="ig-verdict" :class="post >= 0.5 ? 'ig-verdict--pos' : 'ig-verdict--neg'">
          {{ post >= 0.5
            ? `Из срабатываний верных больше половины: ${pct(post)}`
            : `Из срабатываний верных только ${pct(post)}: ложных тревог больше` }}
        </div>
        <p class="ig-eq-note">
          {{ N.toLocaleString('ru-RU') }} клеток — {{ N.toLocaleString('ru-RU') }} {{ unitName }}. «+» — {{ posName }}.
          В счёте клеток числа округлены, формула в панели считает точно.
        </p>
      </div>
    </div>

    <div class="ig-controls bg-controls">
      <div class="ig-sliderline">
        <span class="ig-slider-name">доля «+»</span>
        <input v-model.number="priorIdx" class="ig-slider" type="range" min="0" :max="PRIORS.length - 1" step="1" aria-label="Доля положительных до проверки" />
        <span class="ig-slider-value">{{ pct(base) }}</span>
      </div>
      <div class="ig-sliderline">
        <span class="ig-slider-name">ловит</span>
        <input v-model.number="sens" class="ig-slider" type="range" min="0.5" max="1" step="0.01" aria-label="Чувствительность" />
        <span class="ig-slider-value">{{ pct(sens) }}</span>
      </div>
      <div class="ig-sliderline">
        <span class="ig-slider-name">ложные</span>
        <input v-model.number="fpr" class="ig-slider" type="range" min="0" max="0.2" step="0.005" aria-label="Доля ложных тревог" />
        <span class="ig-slider-value">{{ pct(fpr) }}</span>
      </div>
    </div>
    <TryList v-if="tries" :tries="tt" />
    <figcaption v-if="label" class="ig-caption ig-caption-below">
      {{ label }}
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { fmt, pct } from '../interactive/prob'

const props = withDefaults(defineProps<{
  prior?: number
  sensitivity?: number
  falseRate?: number
  posName?: string
  unitName?: string
  label?: string
  tries?: boolean
}>(), {
  prior: 0.005,
  sensitivity: 0.95,
  falseRate: 0.02,
  posName: 'мошенничество',
  unitName: 'транзакций',
  tries: true,
})

const COLS = 50
const ROWS = 40
const N = COLS * ROWS
const CELL = 6.8
const W = 360
const LY = ROWS * CELL + 14
const H = LY + 30

const PRIORS = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.3, 0.5]
const start = PRIORS.reduce((best, v, i) => (Math.abs(v - props.prior) < Math.abs(PRIORS[best] - props.prior) ? i : best), 0)
const priorIdx = ref(start)
const base = computed(() => PRIORS[priorIdx.value])
const sens = ref(props.sensitivity)
const fpr = ref(props.falseRate)

const post = computed(() => {
  const tp = base.value * sens.value
  const fp = (1 - base.value) * fpr.value
  return tp + fp > 0 ? tp / (tp + fp) : 0
})

const counts = computed(() => {
  const pos = Math.round(N * base.value)
  const tp = Math.round(pos * sens.value)
  const fp = Math.round((N - pos) * fpr.value)
  return { tp, fn: pos - tp, fp, tn: N - pos - fp }
})

// клетки идут по столбцам: сначала «+», потом «−», внутри — сработавшие первыми
const paths = computed(() => {
  const c = counts.value
  const out = { tp: '', fn: '', fp: '', tn: '' }
  const order: Array<keyof typeof out> = ['tp', 'fn', 'fp', 'tn']
  let i = 0
  for (const k of order) {
    for (let j = 0; j < c[k]; j++, i++) {
      const col = Math.floor(i / ROWS)
      const row = i % ROWS
      const x = 10 + col * CELL
      const y = row * CELL
      out[k] += `M${x.toFixed(1)},${y.toFixed(1)}h${CELL - 1}v${CELL - 1}h${1 - CELL}z`
    }
  }
  return out
})

const ariaLabel = computed(() =>
  `Из ${N} ${props.unitName}: верных срабатываний ${counts.value.tp}, пропусков ${counts.value.fn}, ложных тревог ${counts.value.fp}. P(+ | сработала) = ${fmt(post.value, 3)}.`,
)

const tt = useTries('bayes-grid', [
  {
    id: 'rare',
    text: 'Уменьши долю «+» до 0.1%. Что стало с долей верных среди срабатываний?',
    check: () => base.value <= 0.001,
  },
  {
    id: 'perfect',
    text: 'Поставь «ловит» на 100%. Насколько это улучшило ответ?',
    check: () => sens.value >= 0.999,
  },
  {
    id: 'half',
    text: 'Верни долю «+» 0.5% и подбери долю ложных тревог, при которой верных срабатываний половина.',
    check: () => Math.abs(base.value - 0.005) < 1e-9 && Math.abs(post.value - 0.5) < 0.04,
  },
])
</script>

<style scoped>
.bg-cell { stroke: none; }
.bg-tp { fill: var(--vp-c-brand-1); }
.bg-fn { fill: var(--vp-c-brand-1); fill-opacity: 0.3; }
.bg-fp { fill: var(--vp-c-warning-1); }
.bg-tn { fill: var(--vp-c-text-3); fill-opacity: 0.16; }
.bg-legend text { fill: var(--vp-c-text-2); font-size: 10.5px; }
.bg-controls { flex-direction: column; align-items: stretch; }
.bg-controls .ig-slider-name { min-width: 4.5em; }
.bayes-grid .ig-verdict { min-height: 3.2em; }
</style>
