<template>
  <figure class="ig-figure ig-explore descent-2d">
    <div class="ig-explore-grid">
      <PlaneCanvas
        :handles="handles"
        :aria-label="ariaLabel"
        :step="0.25"
        @move="onMove"
      >
        <path v-for="l in levels" :key="l" class="ig-level" :d="contourPath(f, l, s, 70)" />
        <g :clip-path="`url(#${clipId})`">
          <polyline class="d2-path" :points="path.map((p) => `${toPx(p[0])},${toPy(p[1])}`).join(' ')" />
          <circle v-if="steps > 0" class="d2-start" :cx="toPx(start.x)" :cy="toPy(start.y)" r="4" />
          <circle v-for="(p, i) in path.slice(1)" :key="i" class="d2-step" :cx="toPx(p[0])" :cy="toPy(p[1])" r="3" />
          <g v-if="!diverged && gLen > 0.05" class="d2-anti">
            <line :x1="toPx(cur[0])" :y1="toPy(cur[1])" :x2="toPx(cur[0] - aG[0])" :y2="toPy(cur[1] - aG[1])" />
            <polygon :points="headPoints(toPx(cur[0]), toPy(cur[1]), toPx(cur[0] - aG[0]), toPy(cur[1] - aG[1]))" />
          </g>
          <circle v-if="steps > 0" class="d2-cur" :cx="toPx(cur[0])" :cy="toPy(cur[1])" r="5" />
        </g>
        <defs>
          <clipPath :id="clipId">
            <rect x="30" y="30" width="300" height="300" />
          </clipPath>
        </defs>
      </PlaneCanvas>

      <div class="ig-readout">
        <p class="ig-eq">
          <i>f</i>(<i>x</i>, <i>y</i>) = {{ bowl.name }}
        </p>
        <p class="ig-eq">
          ∇<i>f</i> = ({{ bowl.gName }})
        </p>
        <div class="ig-stat">
          <span>шаг</span><strong>{{ steps }}</strong>
        </div>
        <div class="ig-stat">
          <span>точка</span><strong>({{ f2(cur[0]) }}, {{ f2(cur[1]) }})</strong>
        </div>
        <div class="ig-stat">
          <span><i>f</i></span><strong>{{ f2(f(cur[0], cur[1])) }}</strong>
        </div>
        <div class="ig-stat">
          <span>множители <i>x</i> / <i>y</i></span><strong>{{ f2(qx) }} / {{ f2(qy) }}</strong>
        </div>
        <div class="ig-verdict" :class="verdict.cls">
          {{ verdict.text }}
        </div>
        <p class="ig-eq-note">
          Жёлтая стрелка — антиградиент −∇<i>f</i>, куда пойдёт следующий шаг (в масштабе η).
          За шаг координата <i>x</i> умножается на 1 − {{ k(bowl.a) }}η, координата <i>y</i> — на 1 − {{ k(bowl.b) }}η.
        </p>
      </div>
    </div>

    <div class="ig-controls d2-controls">
      <div class="ig-sliderline">
        <span class="ig-slider-name ig-col-warning">η</span>
        <input v-model.number="eta" class="ig-slider" type="range" min="0.01" max="0.4" step="0.01" aria-label="Скорость обучения η" @input="reset" />
        <span class="ig-slider-value">{{ eta.toFixed(2) }}</span>
      </div>
      <div class="ig-row">
        <button type="button" class="ig-btn" :disabled="playing || diverged" @click="stepOnce">
          шаг
        </button>
        <button type="button" class="ig-btn" :disabled="playing || diverged" @click="run">
          ▶ 15 шагов
        </button>
        <button type="button" class="ig-btn" :disabled="playing || steps === 0" @click="reset">
          сначала
        </button>
      </div>
      <div class="ig-row">
        <button
          v-for="(b, k) in BOWLS" :key="k" type="button" class="ig-btn"
          :class="{ active: k === bowlKey }" @click="setBowl(k)"
        >
          {{ b.title }}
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
import PlaneCanvas, { type Handle } from '../interactive/PlaneCanvas.vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { toPx, toPy, type Vec } from '../interactive/plane'
import { contourPath, headPoints, makeScale } from '../interactive/calc'
import { useTimeline } from '../interactive/timeline'

// f = (a·x² + b·y²) / 2, градиент (a·x, b·y)
const BOWLS = {
  long: { title: 'вытянутая чаша', a: 1, b: 6, name: 'x²/2 + 3y²', gName: 'x, 6y' },
  round: { title: 'круглая чаша', a: 3, b: 3, name: '1.5x² + 1.5y²', gName: '3x, 3y' },
} as const
type BowlKey = keyof typeof BOWLS

const props = withDefaults(defineProps<{
  eta?: number
  label?: string
  tries?: boolean
}>(), {
  eta: 0.1,
  tries: true,
})

// та же сетка, что у PlaneCanvas: x, y ∈ [−5, 5] на полотне 360 × 360
const s = makeScale([-5, 5], [-5, 5], 360, 360, { left: 30, right: 30, top: 30, bottom: 30 })
const clipId = `d2-${useId()}`
const levels = [0.25, 1, 2.25, 4, 6.25, 9, 12.25, 16, 20.25]

const bowlKey = ref<BowlKey>('long')
const bowl = computed(() => BOWLS[bowlKey.value])
const f = (x: number, y: number) => (bowl.value.a * x * x + bowl.value.b * y * y) / 2

const start = ref<Vec>({ x: -4, y: 1.5 })
const eta = ref(props.eta)
const steps = ref(0)
const qx = computed(() => 1 - bowl.value.a * eta.value)
const qy = computed(() => 1 - bowl.value.b * eta.value)
const path = computed(() => {
  const out: Array<[number, number]> = [[start.value.x, start.value.y]]
  for (let i = 0; i < steps.value; i++) {
    const [x, y] = out[out.length - 1]
    out.push([x * qx.value, y * qy.value])
  }
  return out
})
const cur = computed(() => path.value[path.value.length - 1])
const diverged = computed(() => Math.hypot(...cur.value) > 40)
const g = computed(() => [bowl.value.a * cur.value[0], bowl.value.b * cur.value[1]])
const gLen = computed(() => Math.hypot(g.value[0], g.value[1]))
// стрелка — ровно следующий шаг: η·∇f
const aG = computed(() => [eta.value * g.value[0], eta.value * g.value[1]])

const handles = computed<Handle[]>(() => [{ id: 'start', at: start.value, color: 'brand', locked: steps.value > 0 || playing.value }])
function onMove(_id: string, at: Vec) {
  start.value = at
}

const verdict = computed(() => {
  const m = Math.max(Math.abs(qx.value), Math.abs(qy.value))
  if (m > 1) return { cls: 'ig-verdict--neg', text: 'Расходится: по крутому направлению шаг слишком длинный' }
  if (qx.value < 0 || qy.value < 0) return { cls: 'ig-verdict--zero', text: 'Сходится зигзагом: по крутому направлению перескакивает дно' }
  if (m > 0.85) return { cls: 'ig-verdict--zero', text: 'Сходится, но медленно: по пологому направлению шаги крошечные' }
  return { cls: 'ig-verdict--pos', text: 'Сходится без зигзага' }
})

const k = (a: number) => (a === 1 ? '' : String(a))
const f2 = (v: number) => (Math.abs(v) > 999 ? v.toExponential(1) : Number(v.toFixed(2)).toString()).replace('-', '−')

const { t: time, playing, play, stop } = useTimeline(0, 300)
watch(time, (v) => {
  steps.value = Math.floor(v + 1e-9)
})
function stepOnce() {
  stop()
  time.value = steps.value + 1
}
function run() {
  play(steps.value, steps.value + 15)
}
function reset() {
  stop()
  time.value = 0
  steps.value = 0
}
function setBowl(k: BowlKey) {
  reset()
  bowlKey.value = k
}

const ariaLabel = computed(() =>
  `Линии уровня функции ${bowl.value.name}. Градиентный спуск со скоростью ${eta.value}: шагов ${steps.value}, точка (${f2(cur.value[0])}, ${f2(cur.value[1])}).`,
)

const tt = useTries('descent-2d', [
  {
    id: 'zigzag',
    text: 'На вытянутой чаше подбери η, при которой путь идёт зигзагом, но всё же сходится.',
    check: () => bowlKey.value === 'long' && qy.value < -0.2 && qy.value > -1 && steps.value >= 5,
  },
  {
    id: 'diverge',
    text: 'Найди η, при которой спуск разлетается. Какое направление ломается первым?',
    check: () => Math.max(Math.abs(qx.value), Math.abs(qy.value)) > 1 && steps.value >= 3,
  },
  {
    id: 'fast',
    text: 'На вытянутой чаше доведи <i>f</i> ниже 0.01 не больше чем за 15 шагов.',
    check: () => bowlKey.value === 'long' && steps.value <= 15 && steps.value > 0 && f(cur.value[0], cur.value[1]) < 0.01,
  },
], playing)
</script>

<style scoped>
.d2-path { fill: none; stroke: var(--vp-c-warning-1); stroke-width: 1.5; stroke-opacity: 0.85; }
.d2-step { fill: var(--vp-c-warning-1); }
.d2-start { fill: var(--vp-c-text-2); }
.d2-cur { fill: var(--vp-c-brand-1); stroke: var(--vp-c-bg); stroke-width: 1.5; }
.d2-anti line { stroke: var(--vp-c-warning-1); stroke-width: 2; stroke-linecap: round; }
.d2-anti polygon { fill: var(--vp-c-warning-1); }
.d2-controls { flex-direction: column; align-items: stretch; }
.descent-2d .ig-verdict { min-height: 3.2em; }
</style>
