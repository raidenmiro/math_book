<template>
  <figure class="ig-figure ig-explore secant-tangent">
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
        <PlotAxes :s="s" :x-name="spec.xName" :y-name="spec.yName" />
        <g :clip-path="`url(#${clipId})`">
          <path class="ig-curve" :d="curve" />
          <line v-if="showTangent" class="st-tangent" :x1="s.px(s.x0)" :y1="s.py(tangentAt(s.x0))" :x2="s.px(s.x1)" :y2="s.py(tangentAt(s.x1))" />
          <line class="st-secant" :x1="s.px(s.x0)" :y1="s.py(secantAt(s.x0))" :x2="s.px(s.x1)" :y2="s.py(secantAt(s.x1))" />
        </g>
        <!-- приращения -->
        <line class="st-dx" :x1="s.px(x0)" :y1="s.py(fa)" :x2="s.px(x0 + h)" :y2="s.py(fa)" />
        <line class="st-df" :x1="s.px(x0 + h)" :y1="s.py(fa)" :x2="s.px(x0 + h)" :y2="s.py(fb)" />
        <text v-if="legsVisible" class="st-leg ig-halo" :x="(s.px(x0) + s.px(x0 + h)) / 2" :y="s.py(fa) + 13" text-anchor="middle">Δx</text>
        <text v-if="legsVisible" class="st-leg st-leg--df ig-halo" :x="s.px(x0 + h) + 5" :y="(s.py(fa) + s.py(fb)) / 2 + 4">Δf</text>
        <circle class="ig-dot" :cx="s.px(x0 + h)" :cy="s.py(fb)" r="4.5" />
        <circle class="ig-knob" :cx="s.px(x0)" :cy="s.py(fa)" r="7" />
      </svg>

      <div class="ig-readout">
        <p class="ig-eq">
          <span class="ig-col-warning">Δf / Δx</span> = <span class="ig-res ig-col-warning">{{ f3(slope) }}</span>
        </p>
        <p class="ig-eq">
          <span class="ig-col-brand"><i>f</i> ′(<i>x</i>₀)</span> = <span class="ig-res ig-col-brand">{{ f3(spec.df(x0)) }}</span>
        </p>
        <div class="ig-stat">
          <span><i>f</i>(<i>x</i>) = {{ spec.name }}</span><strong><i>x</i>₀ = {{ f3(x0) }}</strong>
        </div>
        <div class="ig-stat">
          <span>шаг <i>h</i> = Δx</span><strong>{{ f3(h) }}</strong>
        </div>
        <div class="ig-stat">
          <span>Δf = <i>f</i>(<i>x</i>₀ + <i>h</i>) − <i>f</i>(<i>x</i>₀)</span><strong>{{ f3(fb - fa) }}</strong>
        </div>
        <div class="ig-verdict" :class="close ? 'ig-verdict--pos' : 'ig-verdict--zero'">
          {{ close
            ? `Секущая почти слилась с касательной: разница наклонов ${f3(Math.abs(slope - spec.df(x0)))}`
            : 'Секущая — средняя скорость на отрезке. Уменьшай h, чтобы получить скорость в точке' }}
        </div>
        <p class="ig-eq-note">
          Жёлтая прямая — секущая через две точки графика. Синий пунктир — касательная
          в точке <i>x</i>₀, её наклон и есть производная.
        </p>
      </div>
    </div>

    <div class="ig-controls st-controls">
      <div class="ig-sliderline">
        <span class="ig-slider-name ig-col-brand">x₀</span>
        <input v-model.number="x0" class="ig-slider" type="range" :min="xMin" :max="xMax" :step="xStep" aria-label="Точка x₀" @input="stop" />
        <span class="ig-slider-value">{{ f3(x0) }}</span>
      </div>
      <div class="ig-sliderline">
        <span class="ig-slider-name ig-col-warning">h</span>
        <input v-model.number="h" class="ig-slider" type="range" :min="hMin" :max="hMax" :step="hMin" aria-label="Шаг h" @input="stop" />
        <span class="ig-slider-value">{{ f3(h) }}</span>
      </div>
      <div class="ig-row">
        <button type="button" class="ig-btn" :disabled="playing || h <= hMin" @click="shrink">
          ▶ h → 0
        </button>
        <label class="ig-toggle">
          <input v-model="showTangent" type="checkbox" />
          касательная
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
import { computed, ref, useId, watch } from 'vue'
import PlotAxes from '../interactive/PlotAxes.vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { FUNCS, clamp, fnPath, makeScale, svgPoint } from '../interactive/calc'
import { ease, lerp, useTimeline } from '../interactive/timeline'

const props = withDefaults(defineProps<{
  fn?: string
  x0?: number
  h?: number
  label?: string
  tries?: boolean
}>(), {
  fn: 'budget',
  x0: 25,
  h: 9,
  tries: true,
})

const spec = FUNCS[props.fn] ?? FUNCS.budget
const W = 360
const H = 280
const s = makeScale(spec.x, spec.y, W, H, { left: 34 })
const span = spec.x[1] - spec.x[0]
const xStep = span > 10 ? 0.5 : 0.05
const xMin = spec.x[0] + (spec.x[0] === 0 ? 1 : 0.2 * span / 6)
const hMin = 0.01
const hMax = Math.round(span * 0.4 * 100) / 100
const xMax = spec.x[1] - hMax / 2
const clipId = `st-${useId()}`

const x0 = ref(props.x0)
const h = ref(props.h)
const showTangent = ref(true)

const fa = computed(() => spec.f(x0.value))
const fb = computed(() => spec.f(x0.value + h.value))
const slope = computed(() => (fb.value - fa.value) / h.value)
const close = computed(() => Math.abs(slope.value - spec.df(x0.value)) < 0.02 * Math.max(1, Math.abs(spec.df(x0.value))))
const curve = fnPath(spec.f, s)
const secantAt = (x: number) => fa.value + slope.value * (x - x0.value)
const tangentAt = (x: number) => fa.value + spec.df(x0.value) * (x - x0.value)
const legsVisible = computed(() => Math.abs(s.px(x0.value + h.value) - s.px(x0.value)) > 22)

const f3 = (v: number) => Number(v.toFixed(Math.abs(v) < 10 ? 3 : 2)).toString().replace('-', '−')

const { t: time, playing, play, stop } = useTimeline(0, 1600)
let hFrom = 1
watch(time, (v) => {
  if (!playing.value && v < 1) return
  const k = v >= 1 ? 1 : ease(v)
  // по логарифмической шкале: последние сотые идут так же заметно, как первые единицы
  h.value = Math.round(Math.exp(lerp(Math.log(hFrom), Math.log(hMin), k)) * 1000) / 1000
}, { flush: 'sync' })
function shrink() {
  hFrom = h.value
  time.value = 0
  play(0, 1)
}

const svgEl = ref<SVGSVGElement | null>(null)
const dragging = ref(false)
function moveTo(e: PointerEvent) {
  if (!svgEl.value) return
  const p = svgPoint(e, svgEl.value, W, H)
  x0.value = clamp(Math.round(s.ix(p.x) / xStep) * xStep, xMin, xMax)
}
function onDown(e: PointerEvent) {
  stop()
  dragging.value = true
  ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
  moveTo(e)
}
function onMove(e: PointerEvent) {
  if (dragging.value) moveTo(e)
}

const ariaLabel = computed(() =>
  `График f(x) = ${spec.name}. Секущая через x₀ = ${f3(x0.value)} и x₀ + h, h = ${f3(h.value)}, наклон ${f3(slope.value)}. Производная в точке ${f3(spec.df(x0.value))}.`,
)

const tt = useTries(`secant-${props.fn}`, [
  {
    id: 'shrink',
    text: 'Уменьши <i>h</i> до 0.1 и меньше. Наклон секущей перестаёт меняться и совпадает с <i>f</i> ′(<i>x</i>₀).',
    check: () => h.value <= 0.1,
  },
  {
    id: 'far',
    text: `Поставь большой шаг, <i>h</i> ≥ ${Math.round(hMax * 0.6)}. Секущая заметно отходит от касательной: средняя скорость на длинном отрезке другая.`,
    check: () => h.value >= Math.round(hMax * 0.6),
  },
  {
    id: 'steep',
    text: 'Найди точку, где наклон касательной больше 3.',
    check: () => spec.df(x0.value) > 3,
  },
], playing)
</script>

<style scoped>
.st-secant { stroke: var(--vp-c-warning-1); stroke-width: 2; }
.st-tangent { stroke: var(--vp-c-brand-1); stroke-width: 1.5; stroke-dasharray: 5 4; }
.st-dx, .st-df { stroke: var(--vp-c-text-2); stroke-width: 1.25; stroke-dasharray: 2 3; }
.st-leg { fill: var(--vp-c-text-2); font-size: 11px; font-style: italic; }
.st-controls { flex-direction: column; align-items: stretch; }
.secant-tangent .ig-verdict { min-height: 3.2em; }
</style>
