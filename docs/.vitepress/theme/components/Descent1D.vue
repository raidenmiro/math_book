<template>
  <figure class="ig-figure ig-explore descent-1d">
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
        <PlotAxes :s="s" x-name="w" y-name="L(w)" />
        <g :clip-path="`url(#${clipId})`">
          <path class="ig-curve" :d="curve" />
          <line class="d1-min" :x1="s.px(wBest)" :y1="s.py(s.y0)" :x2="s.px(wBest)" :y2="s.py(L(wBest))" />
          <polyline class="d1-path" :points="path.map((w) => `${s.px(w)},${s.py(L(w))}`).join(' ')" />
          <circle v-for="(w, i) in path" :key="i" class="d1-step" :class="{ 'is-last': i === path.length - 1 }" :cx="s.px(w)" :cy="s.py(L(w))" :r="i === path.length - 1 ? 5.5 : 3.5" />
          <line class="d1-tangent" :x1="s.px(cur - tl)" :y1="s.py(L(cur) - dL(cur) * tl)" :x2="s.px(cur + tl)" :y2="s.py(L(cur) + dL(cur) * tl)" />
        </g>
        <circle v-if="steps === 0" class="ig-knob" :cx="s.px(w0)" :cy="s.py(L(w0))" r="7" />
      </svg>

      <div class="ig-readout">
        <p class="ig-eq">
          <i>w</i> ← <i>w</i> − <span class="ig-col-warning">η</span> · <span class="ig-col-brand"><i>L</i> ′(<i>w</i>)</span>
        </p>
        <div class="ig-stat">
          <span>шаг</span><strong>{{ steps }}</strong>
        </div>
        <div class="ig-stat">
          <span><i>w</i></span><strong>{{ f3(cur) }}</strong>
        </div>
        <div class="ig-stat">
          <span><i>L</i>(<i>w</i>)</span><strong>{{ f3(L(cur)) }}</strong>
        </div>
        <div class="ig-stat">
          <span><i>L</i> ′(<i>w</i>) = {{ a2 }}<i>w</i> − {{ b1 }}</span><strong class="ig-col-brand">{{ f3(dL(cur)) }}</strong>
        </div>
        <div class="ig-stat">
          <span>следующий шаг −η·<i>L</i> ′</span><strong class="ig-col-warning">{{ f3(-eta * dL(cur)) }}</strong>
        </div>
        <div class="ig-verdict" :class="verdict.cls">
          {{ verdict.text }}
        </div>
        <p class="ig-eq-note">
          Каждый шаг умножает расстояние до минимума на 1 − {{ a2 }}η = {{ f3(q) }}.
          Стартовую точку можно тянуть, пока шагов не было.
        </p>
      </div>
    </div>

    <div class="ig-controls d1-controls">
      <div class="ig-sliderline">
        <span class="ig-slider-name ig-col-warning">η</span>
        <input v-model.number="eta" class="ig-slider" type="range" min="0.002" max="0.08" step="0.001" aria-label="Скорость обучения η" @input="reset" />
        <span class="ig-slider-value">{{ eta.toFixed(3) }}</span>
      </div>
      <div class="ig-row">
        <button type="button" class="ig-btn" :disabled="playing || diverged" @click="stepOnce">
          шаг
        </button>
        <button type="button" class="ig-btn" :disabled="playing || diverged" @click="run">
          ▶ 20 шагов
        </button>
        <button type="button" class="ig-btn" :disabled="playing || steps === 0" @click="reset">
          сначала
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
import { computed, ref, useId, watch } from 'vue'
import PlotAxes from '../interactive/PlotAxes.vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { clamp, fnPath, makeScale, svgPoint } from '../interactive/calc'
import { useTimeline } from '../interactive/timeline'

const props = withDefaults(defineProps<{
  x?: number[]
  y?: number[]
  start?: number
  eta?: number
  label?: string
  tries?: boolean
}>(), {
  x: () => [1, 2, 3],
  y: () => [3, 4, 8],
  start: 0,
  eta: 0.01,
  tries: true,
})

// L(w) = Σ (w·xᵢ − yᵢ)² = A·w² − B·w + C
const A = props.x.reduce((s, v) => s + v * v, 0)
const B = 2 * props.x.reduce((s, v, i) => s + v * props.y[i], 0)
const C = props.y.reduce((s, v) => s + v * v, 0)
const L = (w: number) => A * w * w - B * w + C
const dL = (w: number) => 2 * A * w - B
const wBest = B / (2 * A)
const a2 = 2 * A
const b1 = B

const W = 360
const H = 300
const s = makeScale([-1, 6], [0, Math.ceil(L(-1) / 20) * 20], W, H, { left: 36 })
const clipId = `d1-${useId()}`
const curve = fnPath(L, s)

const w0 = ref(props.start)
const eta = ref(props.eta)
const steps = ref(0)
const q = computed(() => 1 - 2 * A * eta.value)
const path = computed(() => {
  const out = [w0.value]
  for (let i = 0; i < steps.value; i++) {
    const w = out[out.length - 1]
    out.push(w - eta.value * dL(w))
  }
  return out
})
const cur = computed(() => path.value[path.value.length - 1])
const diverged = computed(() => Math.abs(cur.value - wBest) > 60)
const tl = computed(() => {
  const sx = 7 / (W - 48)
  const sy = (s.y1 - s.y0) / (H - 40)
  return 40 * sx / Math.hypot(1, dL(cur.value) * sx / sy)
})

const verdict = computed(() => {
  const v = q.value
  if (Math.abs(v) < 0.03) return { cls: 'ig-verdict--pos', text: 'η почти идеальна: минимум за один шаг' }
  if (v > 0) return { cls: 'ig-verdict--pos', text: v > 0.85 ? 'Сходится, но очень медленно: шаги крошечные' : 'Сходится плавно, не перепрыгивая минимум' }
  if (v > -1) return { cls: 'ig-verdict--zero', text: 'Сходится, но перепрыгивает минимум то влево, то вправо' }
  return { cls: 'ig-verdict--neg', text: 'Расходится: каждый шаг уносит дальше от минимума' }
})

const f3 = (v: number) => (Math.abs(v) > 9999 ? v.toExponential(1) : Number(v.toFixed(3)).toString()).replace('-', '−')

const { t: time, playing, play, stop } = useTimeline(0, 260)
watch(time, (v) => {
  steps.value = Math.floor(v + 1e-9)
})
function stepOnce() {
  stop()
  time.value = steps.value + 1
}
function run() {
  play(steps.value, steps.value + 20)
}
function reset() {
  stop()
  time.value = 0
  steps.value = 0
}

const svgEl = ref<SVGSVGElement | null>(null)
const dragging = ref(false)
function moveTo(e: PointerEvent) {
  if (!svgEl.value) return
  const p = svgPoint(e, svgEl.value, W, H)
  w0.value = clamp(Math.round(s.ix(p.x) * 10) / 10, -1, 6)
}
function onDown(e: PointerEvent) {
  if (steps.value > 0 || playing.value) return
  dragging.value = true
  ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
  moveTo(e)
}
function onMove(e: PointerEvent) {
  if (dragging.value) moveTo(e)
}

const ariaLabel = computed(() =>
  `Парабола L(w) с минимумом в w = ${f3(wBest)}. Скорость обучения ${eta.value}, шагов ${steps.value}, текущее w = ${f3(cur.value)}.`,
)

const tt = useTries('descent-1d', [
  {
    id: 'slow',
    text: 'Поставь η = 0.005 и сделай 20 шагов. Далеко ли ещё до минимума?',
    check: () => eta.value <= 0.005 && steps.value >= 20,
  },
  {
    id: 'one',
    text: 'Подбери η, при которой спуск попадает в минимум за один шаг.',
    check: () => Math.abs(q.value) < 0.03 && steps.value >= 1,
  },
  {
    id: 'diverge',
    text: 'Найди η, при которой спуск разбегается. Где граница?',
    check: () => q.value < -1 && steps.value >= 3,
  },
], playing)
</script>

<style scoped>
.d1-min { stroke: var(--vp-c-green-1); stroke-dasharray: 3 3; }
.d1-path { fill: none; stroke: var(--vp-c-warning-1); stroke-width: 1.5; stroke-opacity: 0.8; }
.d1-step { fill: var(--vp-c-warning-1); stroke: var(--vp-c-bg); stroke-width: 1; }
.d1-step.is-last { fill: var(--vp-c-brand-1); }
.d1-tangent { stroke: var(--vp-c-brand-1); stroke-width: 2; stroke-linecap: round; }
.d1-controls { flex-direction: column; align-items: stretch; }
.descent-1d .ig-verdict { min-height: 3.2em; }
</style>
