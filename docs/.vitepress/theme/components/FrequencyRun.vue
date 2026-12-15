<template>
  <figure class="ig-figure ig-explore frequency-run">
    <div class="ig-explore-grid">
      <svg class="ig-canvas ig-plot" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="ariaLabel">
        <!-- оси: по x логарифмическая шкала числа испытаний -->
        <g class="ig-plot-axes">
          <line v-for="d in decades" :key="'gx' + d" class="ig-plot-grid" :x1="s.px(d)" :y1="s.py(0)" :x2="s.px(d)" :y2="s.py(1)" />
          <line v-for="v in yt" :key="'gy' + v" class="ig-plot-grid" :x1="s.px(0)" :y1="s.py(v)" :x2="s.px(4)" :y2="s.py(v)" />
          <line class="ig-plot-axis" :x1="s.px(0)" :y1="s.py(0)" :x2="s.px(4)" :y2="s.py(0)" />
          <line class="ig-plot-axis" :x1="s.px(0)" :y1="s.py(0)" :x2="s.px(0)" :y2="s.py(1)" />
          <text v-for="d in decades" :key="'tx' + d" class="ig-plot-tick" :x="s.px(d)" :y="s.py(0) + 13" text-anchor="middle">{{ (10 ** d).toLocaleString('ru-RU') }}</text>
          <text v-for="v in yt" :key="'ty' + v" class="ig-plot-tick" :x="s.px(0) - 5" :y="s.py(v) + 3" text-anchor="end">{{ fmt(v, 2) }}</text>
          <text class="ig-plot-name" :x="s.px(4)" :y="s.py(0) + 25" text-anchor="end">число испытаний n</text>
          <text class="ig-plot-name ig-halo" :x="s.px(0) + 5" :y="s.py(1) + 11">доля успехов</text>
        </g>
        <path class="fr-funnel" :d="funnel" />
        <line class="fr-p" :x1="s.px(0)" :y1="s.py(p)" :x2="s.px(4)" :y2="s.py(p)" />
        <text class="fr-p-label ig-halo" :x="s.px(4) - 2" :y="s.py(p) - 5" text-anchor="end">p = {{ fmt(p, 2) }}</text>
        <path class="ig-curve" :d="path" />
        <circle v-if="shown > 0" class="ig-knob" :cx="s.px(Math.log10(shown))" :cy="s.py(freq)" r="5.5" />
      </svg>

      <div class="ig-readout">
        <p class="ig-eq">
          доля = <span class="ig-col-brand">успехи</span> / <i>n</i>
        </p>
        <div class="ig-stat">
          <span>испытаний <i>n</i></span><strong>{{ shown.toLocaleString('ru-RU') }}</strong>
        </div>
        <div class="ig-stat">
          <span>успехов</span><strong>{{ hits.toLocaleString('ru-RU') }}</strong>
        </div>
        <div class="ig-stat">
          <span>доля успехов</span><strong class="ig-col-brand">{{ shown ? fmt(freq, 3) : '—' }}</strong>
        </div>
        <div class="ig-stat">
          <span>отклонение от <i>p</i></span><strong>{{ shown ? fmt(Math.abs(freq - p), 3) : '—' }}</strong>
        </div>
        <div class="ig-verdict" :class="verdictClass">
          {{ verdict }}
        </div>
        <p class="ig-eq-note">
          Каждое испытание — успех с вероятностью <i>p</i>. Линия — доля успехов после
          <i>n</i> испытаний. Серая воронка — где эта доля оказывается примерно в 95 случаях из 100.
        </p>
      </div>
    </div>

    <div class="ig-controls fr-controls">
      <div class="ig-sliderline">
        <span class="ig-slider-name">p</span>
        <input v-model.number="p" class="ig-slider" type="range" min="0.05" max="0.95" step="0.05" aria-label="Вероятность успеха p" @input="reset(false)" />
        <span class="ig-slider-value">{{ fmt(p, 2) }}</span>
      </div>
      <div class="ig-row">
        <button v-for="k in [10, 100, 1000]" :key="k" type="button" class="ig-btn" :disabled="playing || target >= MAX" @click="add(k)">
          +{{ k.toLocaleString('ru-RU') }}
        </button>
        <button type="button" class="ig-btn" :disabled="playing || target >= MAX" @click="add(MAX - target)">
          до 10 000
        </button>
        <button type="button" class="ig-btn" @click="reset(true)">
          заново
        </button>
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
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { makeScale } from '../interactive/calc'
import { fmt, mulberry32 } from '../interactive/prob'
import { lerp, useTimeline } from '../interactive/timeline'

const props = withDefaults(defineProps<{
  p?: number
  seed?: number
  label?: string
  tries?: boolean
}>(), {
  p: 0.3,
  seed: 7,
  tries: true,
})

const W = 360
const H = 270
const MAX = 10000
const s = makeScale([0, 4], [0, 1], W, H, { left: 34, right: 14 })
const decades = [0, 1, 2, 3, 4]
const yt = [0, 0.25, 0.5, 0.75, 1]

const p = ref(props.p)
let seed = props.seed
let rand = mulberry32(seed)
// cum[i] — число успехов среди первых i испытаний
const cum = ref<number[]>([0])
const target = ref(0)
const shown = ref(0)
const resets = ref(0)
const pVisited = ref(new Set<number>([props.p]))

const hits = computed(() => cum.value[shown.value] ?? 0)
const freq = computed(() => (shown.value ? hits.value / shown.value : 0))

const { t, playing, play, stop } = useTimeline(0, 900)
let from = 0
watch(t, (v) => {
  shown.value = Math.round(lerp(from, target.value, Math.min(v, 1)))
}, { flush: 'sync' })

function add(k: number) {
  stop()
  const arr = cum.value.slice()
  const pp = p.value
  for (let i = 0; i < k && arr.length <= MAX; i++) arr.push(arr[arr.length - 1] + (rand() < pp ? 1 : 0))
  cum.value = arr
  from = shown.value
  target.value = arr.length - 1
  t.value = 0
  play(0, 1)
}

function reset(newSeed: boolean) {
  stop()
  if (newSeed) {
    seed += 1
    resets.value += 1
  }
  pVisited.value = new Set([...pVisited.value, p.value])
  rand = mulberry32(seed)
  cum.value = [0]
  target.value = 0
  shown.value = 0
}

// ломаная по логарифмической сетке: на 10 000 испытаний хватает ~400 точек
const path = computed(() => {
  const n = shown.value
  if (!n) return ''
  const idx = new Set<number>()
  for (let i = 1; i <= Math.min(n, 30); i++) idx.add(i)
  for (let j = 0; j <= 400; j++) {
    const i = Math.round(10 ** (Math.log10(n) * j / 400))
    if (i >= 1 && i <= n) idx.add(i)
  }
  return [...idx].sort((a, b) => a - b)
    .map((i, j) => `${j ? 'L' : 'M'}${s.px(Math.log10(i)).toFixed(1)},${s.py(cum.value[i] / i).toFixed(1)}`)
    .join('')
})

// воронка p ± 2·√(p(1 − p)/n)
const funnel = computed(() => {
  const pp = p.value
  const sd = (n: number) => 2 * Math.sqrt(pp * (1 - pp) / n)
  const xs = Array.from({ length: 81 }, (_, j) => j / 20)
  const up = xs.map((x) => `${s.px(x).toFixed(1)},${s.py(Math.min(1, pp + sd(10 ** x))).toFixed(1)}`)
  const dn = xs.slice().reverse().map((x) => `${s.px(x).toFixed(1)},${s.py(Math.max(0, pp - sd(10 ** x))).toFixed(1)}`)
  return `M${up.join('L')}L${dn.join('L')}Z`
})

const verdict = computed(() => {
  const n = shown.value
  if (!n) return 'Добавь испытания кнопками ниже'
  const dev = Math.abs(freq.value - p.value)
  if (n < 100) return `После ${n} испытаний доля ещё сильно зависит от везения`
  if (dev < 0.01) return `Доля отличается от p меньше чем на 0.01`
  return `Отклонение ${fmt(dev, 3)}: продолжай, воронка сужается`
})
const verdictClass = computed(() => (shown.value >= 100 && Math.abs(freq.value - p.value) < 0.01 ? 'ig-verdict--pos' : 'ig-verdict--zero'))

const ariaLabel = computed(() =>
  `Вероятность успеха ${fmt(p.value, 2)}. После ${shown.value} испытаний успехов ${hits.value}, доля ${fmt(freq.value, 3)}.`,
)

const tt = useTries('frequency-run', [
  {
    id: 'small',
    text: 'Сделай 10 испытаний, нажми «заново» и повтори несколько раз. Насколько разные доли получаются?',
    check: () => resets.value >= 3 && shown.value >= 10,
  },
  {
    id: 'big',
    text: 'Дойди до 10 000 испытаний. На сколько доля отличается от <i>p</i>?',
    check: () => shown.value >= MAX,
  },
  {
    id: 'width',
    text: 'Сравни ширину воронки при <i>p</i> = 0.5 и при <i>p</i> = 0.05. Где разброс больше?',
    check: () => [...pVisited.value, p.value].some((v) => Math.abs(v - 0.5) < 1e-9) && [...pVisited.value, p.value].some((v) => v <= 0.05 + 1e-9),
  },
], playing)
</script>

<style scoped>
.fr-funnel { fill: var(--vp-c-text-3); fill-opacity: 0.12; stroke: none; }
.fr-p { stroke: var(--vp-c-text-2); stroke-width: 1.25; stroke-dasharray: 4 4; }
.fr-p-label { fill: var(--vp-c-text-2); font-size: 11px; }
.fr-controls { flex-direction: column; align-items: stretch; }
.frequency-run .ig-verdict { min-height: 3.2em; }
</style>
