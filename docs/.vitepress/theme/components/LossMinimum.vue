<template>
  <figure class="ig-figure ig-explore loss-minimum">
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
        <!-- полоса с данными -->
        <line class="ig-plot-axis" :x1="s.left" :y1="STRIP" :x2="W - s.right" :y2="STRIP" />
        <text class="lm-strip-name" :x="s.left" :y="16">данные и прогноз c</text>
        <line
          v-for="(y, i) in pts" :key="'r' + i" class="lm-res" :class="y > c ? 'is-up' : 'is-down'"
          :x1="s.px(c)" :y1="STRIP - 10 - i * 5" :x2="s.px(y)" :y2="STRIP - 10 - i * 5"
        />
        <circle v-for="(y, i) in pts" :key="'p' + i" class="lm-pt" :cx="s.px(y)" :cy="STRIP" r="6" />
        <line class="lm-c" :x1="s.px(c)" :y1="STRIP - 42" :x2="s.px(c)" :y2="s.py(s.y0)" />
        <text class="lm-c-label ig-halo" :x="s.px(c) + 4" :y="STRIP - 33">c</text>

        <!-- график потерь -->
        <PlotAxes :s="s" x-name="c" :y-name="mode === 'sq' ? 'средний квадрат ошибки' : 'средний модуль ошибки'" />
        <g :clip-path="`url(#${clipId})`">
          <path class="ig-curve" :d="curve" />
          <line class="lm-tangent" :x1="s.px(c - tl)" :y1="s.py(loss - slope * tl)" :x2="s.px(c + tl)" :y2="s.py(loss + slope * tl)" />
        </g>
        <circle class="ig-knob" :cx="s.px(c)" :cy="s.py(Math.min(loss, s.y1))" r="6.5" />
      </svg>

      <div class="ig-readout">
        <p class="ig-eq">
          <span v-if="mode === 'sq'"><i>L</i>(<i>c</i>) = ¹⁄ₙ Σ (<i>yᵢ</i> − <i>c</i>)²</span>
          <span v-else><i>L</i>(<i>c</i>) = ¹⁄ₙ Σ |<i>yᵢ</i> − <i>c</i>|</span>
        </p>
        <div class="ig-stat">
          <span>прогноз <i>c</i></span><strong>{{ f2(c) }}</strong>
        </div>
        <div class="ig-stat">
          <span><i>L</i>(<i>c</i>)</span><strong>{{ f2(loss) }}</strong>
        </div>
        <div class="ig-stat">
          <span><i>L</i> ′(<i>c</i>) {{ mode === 'sq' ? '= 2(c − ȳ)' : '= (слева − справа) / n' }}</span><strong class="ig-col-brand">{{ f2(slope) }}</strong>
        </div>
        <div class="ig-stat">
          <span>среднее ȳ / медиана</span><strong>{{ f2(mean) }} / {{ f2(median) }}</strong>
        </div>
        <div class="ig-verdict" :class="atMin ? 'ig-verdict--pos' : 'ig-verdict--zero'">
          {{ atMin
            ? (mode === 'sq' ? 'Минимум: производная 0, c совпало со средним' : 'Минимум: слева и справа поровну точек, c — медиана')
            : slope > 0 ? 'Производная больше нуля: уменьши c' : 'Производная меньше нуля: увеличь c' }}
        </div>
        <p class="ig-eq-note">
          Наверху — данные и отклонения от прогноза <i>c</i>. Точки можно перетаскивать.
          Внизу — средняя ошибка как функция от <i>c</i> и касательная к ней.
        </p>
      </div>
    </div>

    <div class="ig-controls lm-controls">
      <div class="ig-sliderline">
        <span class="ig-slider-name">c</span>
        <input v-model.number="c" class="ig-slider" type="range" :min="s.x0" :max="s.x1" step="0.5" aria-label="Прогноз c" @input="onSlide" />
        <span class="ig-slider-value">{{ f2(c) }}</span>
      </div>
      <div class="ig-row">
        <button type="button" class="ig-btn" :class="{ active: mode === 'sq' }" @click="setMode('sq')">
          квадраты
        </button>
        <button type="button" class="ig-btn" :class="{ active: mode === 'abs' }" @click="setMode('abs')">
          модули
        </button>
        <button type="button" class="ig-btn" :disabled="playing || atMin" @click="toMin">
          ▶ к минимуму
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
import { ease, lerp, useTimeline } from '../interactive/timeline'

const props = withDefaults(defineProps<{
  points?: number[]
  start?: number
  label?: string
  tries?: boolean
}>(), {
  points: () => [12, 15, 16, 18, 39],
  start: 30,
  tries: true,
})

const W = 360
const H = 380
const STRIP = 70
const X: [number, number] = [0, 50]
const clipId = `lm-${useId()}`

const pts = ref([...props.points])
const c = ref(props.start)
const mode = ref<'sq' | 'abs'>('sq')
const s = computed(() => makeScale(X, mode.value === 'sq' ? [0, 300] : [0, 30], W, H, { left: 34, top: STRIP + 30 }))

const n = computed(() => pts.value.length)
const mean = computed(() => pts.value.reduce((a, b) => a + b, 0) / n.value)
const median = computed(() => {
  const v = [...pts.value].sort((a, b) => a - b)
  const m = Math.floor(v.length / 2)
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
})
const L = (cc: number) => pts.value.reduce((a, y) => a + (mode.value === 'sq' ? (y - cc) ** 2 : Math.abs(y - cc)), 0) / n.value
const loss = computed(() => L(c.value))
const slope = computed(() => mode.value === 'sq'
  ? 2 * (c.value - mean.value)
  : pts.value.reduce((a, y) => a + Math.sign(c.value - y), 0) / n.value)
const best = computed(() => (mode.value === 'sq' ? mean.value : median.value))
const atMin = computed(() => Math.abs(L(c.value) - L(best.value)) < 0.02)
const curve = computed(() => fnPath(L, s.value, X[0], X[1], 400))
// касательная одной и той же длины на экране
const tl = computed(() => {
  const sx = (X[1] - X[0]) / (W - 46)
  const sy = (s.value.y1 - s.value.y0) / (H - STRIP - 58)
  return 45 * sx / Math.hypot(1, slope.value * sx / sy)
})

const f2 = (v: number) => Number(v.toFixed(2)).toString().replace('-', '−')

const { t: time, playing, play, stop } = useTimeline(0, 1200)
let from = 0
const byButton = ref(false)
watch(time, (v) => {
  if (!playing.value && v < 1) return
  c.value = Math.round(lerp(from, best.value, v >= 1 ? 1 : ease(v)) * 100) / 100
}, { flush: 'sync' })
function toMin() {
  byButton.value = true
  from = c.value
  time.value = 0
  play(0, 1)
}
function onSlide() {
  stop()
  byButton.value = false
}
function setMode(m: 'sq' | 'abs') {
  stop()
  mode.value = m
}

// перетаскивание: точки данных на полосе, прогноз c — на графике
const svgEl = ref<SVGSVGElement | null>(null)
const drag = ref<number | 'c' | null>(null)
function pointer(e: PointerEvent) {
  return svgEl.value ? svgPoint(e, svgEl.value, W, H) : null
}
function onDown(e: PointerEvent) {
  const p = pointer(e)
  if (!p) return
  stop()
  if (p.y < STRIP + 22) {
    let bestI = 0
    pts.value.forEach((y, i) => { if (Math.abs(s.value.px(y) - p.x) < Math.abs(s.value.px(pts.value[bestI]) - p.x)) bestI = i })
    drag.value = bestI
  } else {
    drag.value = 'c'
    byButton.value = false
  }
  ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
  onMove(e)
}
function onMove(e: PointerEvent) {
  const p = pointer(e)
  if (!p || drag.value === null) return
  const v = clamp(Math.round(s.value.ix(p.x) * 2) / 2, X[0], X[1])
  if (drag.value === 'c') c.value = v
  else pts.value[drag.value] = v
}

const ariaLabel = computed(() =>
  `Данные ${pts.value.map(f2).join(', ')}. Прогноз c = ${f2(c.value)}, средняя ошибка ${f2(loss.value)}, производная ${f2(slope.value)}.`,
)

const maxStart = Math.max(...props.points)
const tt = useTries('loss-minimum', [
  {
    id: 'hand',
    text: 'Найди минимум квадратов ползунком, без кнопки. Чему равно <i>c</i>?',
    check: () => mode.value === 'sq' && !byButton.value && !playing.value && Math.abs(c.value - mean.value) < 0.3,
  },
  {
    id: 'outlier',
    text: 'Утащи самую правую точку ещё дальше вправо. Как сдвигаются среднее и медиана?',
    check: () => drag.value === null && Math.max(...pts.value) >= maxStart + 6,
  },
  {
    id: 'abs',
    text: 'Переключись на модули и найди минимум. Где он оказался?',
    check: () => mode.value === 'abs' && !playing.value && Math.abs(c.value - median.value) < 0.3,
  },
], playing)
</script>

<style scoped>
.lm-strip-name { fill: var(--vp-c-text-3); font-size: 11px; }
.lm-pt { fill: var(--vp-c-text-1); stroke: var(--vp-c-bg); stroke-width: 1.5; cursor: grab; }
.lm-res { stroke-width: 2; stroke-opacity: 0.75; }
.lm-res.is-up { stroke: var(--vp-c-green-1); }
.lm-res.is-down { stroke: var(--vp-c-red-1); }
.lm-c { stroke: var(--vp-c-brand-1); stroke-width: 1.25; stroke-dasharray: 3 3; }
.lm-c-label { fill: var(--vp-c-brand-1); font-size: 12px; font-style: italic; }
.lm-tangent { stroke: var(--vp-c-brand-1); stroke-width: 2.25; stroke-linecap: round; }
.lm-controls { flex-direction: column; align-items: stretch; }
.loss-minimum .ig-verdict { min-height: 3.2em; }
</style>
