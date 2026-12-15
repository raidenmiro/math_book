<template>
  <figure class="ig-figure ig-explore slope-tracer">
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
          <clipPath :id="clipTop">
            <rect :x="top.left" :y="top.top" :width="W - top.left - top.right" :height="TOP_H - top.top - top.bottom" />
          </clipPath>
          <clipPath :id="clipBot">
            <rect :x="bot.left" :y="bot.top" :width="W - bot.left - bot.right" :height="H - bot.top - bot.bottom" />
          </clipPath>
        </defs>
        <PlotAxes :s="top" y-name="f(x)" />
        <PlotAxes :s="bot" y-name="f ′(x)" x-name="x" />
        <line class="sl-guide" :x1="top.px(x)" :y1="top.py(top.y1)" :x2="top.px(x)" :y2="bot.py(bot.y0)" />
        <g :clip-path="`url(#${clipTop})`">
          <path class="ig-curve" :d="curveTop" />
          <line class="sl-tangent" :x1="top.px(x - tl)" :y1="top.py(fx - dfx * tl)" :x2="top.px(x + tl)" :y2="top.py(fx + dfx * tl)" />
        </g>
        <g :clip-path="`url(#${clipBot})`">
          <path v-if="showDeriv" class="sl-deriv" :d="curveBot" />
          <circle v-for="(p, i) in traceShown" :key="i" class="sl-trace" :cx="bot.px(p)" :cy="bot.py(spec.df(p))" r="2" />
          <circle class="sl-dpoint" :cx="bot.px(x)" :cy="bot.py(clamp(dfx, bot.y0 - 1, bot.y1 + 1))" r="5" />
        </g>
        <circle class="ig-knob" :cx="top.px(x)" :cy="top.py(fx)" r="7" />
      </svg>

      <div class="ig-readout">
        <p class="ig-eq">
          <i>f</i>(<i>x</i>) = {{ spec.name }}
        </p>
        <p class="ig-eq">
          <span class="ig-col-brand"><i>f</i> ′(<i>x</i>) = {{ spec.dName }}</span>
        </p>
        <div class="ig-stat">
          <span><i>x</i></span><strong>{{ f2(x) }}</strong>
        </div>
        <div class="ig-stat">
          <span><i>f</i>(<i>x</i>)</span><strong>{{ f2(fx) }}</strong>
        </div>
        <div class="ig-stat">
          <span>наклон касательной <i>f</i> ′(<i>x</i>)</span><strong class="ig-col-brand">{{ f2(dfx) }}</strong>
        </div>
        <div class="ig-verdict" :class="Math.abs(dfx) < 0.05 ? 'ig-verdict--zero' : dfx > 0 ? 'ig-verdict--pos' : 'ig-verdict--neg'">
          {{ Math.abs(dfx) < 0.05
            ? 'Касательная горизонтальна: f ′(x) = 0'
            : dfx > 0 ? 'Функция растёт: f ′(x) > 0' : 'Функция убывает: f ′(x) < 0' }}
        </div>
        <p class="ig-eq-note">
          Внизу — график производной. Каждая его точка — наклон касательной сверху
          при том же <i>x</i>. Точки остаются там, где ты уже прошёл.
        </p>
      </div>
    </div>

    <div class="ig-controls sl-controls">
      <div class="ig-row">
        <button
          v-for="k in fns" :key="k" type="button" class="ig-btn"
          :class="{ active: k === fnKey }" @click="choose(k)"
        >
          {{ FUNCS[k].name }}
        </button>
      </div>
      <div class="ig-sliderline">
        <span class="ig-slider-name">x</span>
        <input v-model.number="x" class="ig-slider" type="range" :min="xMin" :max="xMax" step="0.01" aria-label="Точка x" @input="stop" />
        <span class="ig-slider-value">{{ f2(x) }}</span>
      </div>
      <div class="ig-row">
        <button type="button" class="ig-btn" :disabled="playing" @click="sweep">
          ▶ пройти по графику
        </button>
        <label class="ig-toggle">
          <input v-model="showDeriv" type="checkbox" />
          весь график <i>f</i> ′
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
import { computed, reactive, ref, useId, watch } from 'vue'
import PlotAxes from '../interactive/PlotAxes.vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { FUNCS, clamp, fnPath, makeScale, svgPoint } from '../interactive/calc'
import { useTimeline } from '../interactive/timeline'

const props = withDefaults(defineProps<{
  fns?: string[]
  start?: string
  label?: string
  tries?: boolean
}>(), {
  fns: () => ['square', 'cubic', 'exp', 'ln'],
  start: 'square',
  tries: true,
})

const W = 360
const H = 430
const TOP_H = 240
const fnKey = ref(props.start)
const spec = computed(() => FUNCS[fnKey.value])
const top = computed(() => makeScale(spec.value.x, spec.value.y, W, TOP_H, { left: 34, bottom: 22 }))
const bot = computed(() => makeScale(spec.value.x, spec.value.dy, W, H, { left: 34, top: TOP_H + 14 }))
const xMin = computed(() => spec.value.x[0] + (spec.value.x[0] === 0 ? 0.15 : 0.1))
const xMax = computed(() => spec.value.x[1] - 0.1)
const clipTop = `sl-t-${useId()}`
const clipBot = `sl-b-${useId()}`

const x = ref(1)
const showDeriv = ref(false)
const fx = computed(() => spec.value.f(x.value))
const dfx = computed(() => spec.value.df(x.value))
const curveTop = computed(() => fnPath(spec.value.f, top.value))
const curveBot = computed(() => fnPath(spec.value.df, bot.value))
// длина отрезка касательной по x: примерно одинаковая на экране при любом наклоне
const tl = computed(() => {
  const sx = (spec.value.x[1] - spec.value.x[0]) / (W - 46)
  const sy = (spec.value.y[1] - spec.value.y[0]) / (TOP_H - 34)
  return 55 * sx / Math.hypot(1, dfx.value * sx / sy)
})

// след: где ученик уже побывал (по сетке 0.05)
const trace = reactive<Record<string, Set<number>>>({})
const traceShown = computed(() => [...(trace[fnKey.value] ?? [])])
function mark(v: number) {
  if (!trace[fnKey.value]) trace[fnKey.value] = new Set()
  trace[fnKey.value].add(Math.round(v * 20) / 20)
}
watch(x, mark, { immediate: true })

const f2 = (v: number) => Number(v.toFixed(2)).toString().replace('-', '−')

function choose(k: string) {
  stop()
  fnKey.value = k
  x.value = clamp(x.value, xMin.value, xMax.value)
}

const { t: time, playing, play, stop } = useTimeline(0, 4000)
watch(time, (v) => {
  if (!playing.value && v < 1) return
  x.value = xMin.value + (xMax.value - xMin.value) * Math.min(v, 1)
  // при reduced motion анимации нет: отмечаем весь путь сразу
  if (!playing.value) for (let p = xMin.value; p <= xMax.value; p += 0.05) mark(p)
}, { flush: 'sync' })
function sweep() {
  time.value = 0
  play(0, 1)
}

const svgEl = ref<SVGSVGElement | null>(null)
const dragging = ref(false)
function moveTo(e: PointerEvent) {
  if (!svgEl.value) return
  const p = svgPoint(e, svgEl.value, W, H)
  x.value = clamp(Math.round(top.value.ix(p.x) * 100) / 100, xMin.value, xMax.value)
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

const visited = (k: string, at: number) => [...(trace[k] ?? [])].some((p) => Math.abs(p - at) < 0.051)
const ariaLabel = computed(() =>
  `График f(x) = ${spec.value.name} и его производной. В точке x = ${f2(x.value)} значение ${f2(fx.value)}, наклон касательной ${f2(dfx.value)}.`,
)

const tt = useTries('slope-tracer', [
  {
    id: 'flat',
    text: 'У <i>x</i>³ − 3<i>x</i> найди обе точки, где касательная горизонтальна. Что в них у графика <i>f</i> ′?',
    check: () => visited('cubic', -1) && visited('cubic', 1),
  },
  {
    id: 'line',
    text: 'Пройди по <i>x</i>² целиком: точки внизу выстроятся в прямую 2<i>x</i>.',
    check: () => fnKey.value === 'square' && !playing.value && visited('square', -2.8) && visited('square', 2.8),
  },
  {
    id: 'exp',
    text: 'Выбери e<sup><i>x</i></sup> и сравни <i>f</i>(<i>x</i>) и <i>f</i> ′(<i>x</i>) в нескольких точках.',
    check: () => fnKey.value === 'exp' && (trace.exp?.size ?? 0) > 20,
  },
], playing)
</script>

<style scoped>
.sl-guide { stroke: var(--vp-c-text-3); stroke-dasharray: 2 3; stroke-opacity: 0.7; }
.sl-tangent { stroke: var(--vp-c-brand-1); stroke-width: 2.25; stroke-linecap: round; }
.sl-deriv { fill: none; stroke: var(--vp-c-brand-1); stroke-opacity: 0.45; stroke-width: 1.5; }
.sl-trace { fill: var(--vp-c-brand-1); fill-opacity: 0.55; }
.sl-dpoint { fill: var(--vp-c-brand-1); stroke: var(--vp-c-bg); stroke-width: 1.5; }
.sl-controls { flex-direction: column; align-items: stretch; }
</style>
