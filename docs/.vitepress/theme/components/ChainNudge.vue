<template>
  <figure class="ig-figure ig-explore chain-nudge">
    <div class="ig-explore-grid">
      <svg class="ig-canvas ig-plot" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="ariaLabel">
        <!-- «воронки»: куда переходит отрезок на каждом этапе -->
        <polygon class="cn-funnel" :points="funnel(0)" />
        <polygon class="cn-funnel" :points="funnel(1)" />
        <g v-for="(ax, i) in axes" :key="ax.key">
          <line class="ig-plot-axis" :x1="L" :y1="ax.y" :x2="W - R" :y2="ax.y" />
          <line v-for="v in ax.ticks" :key="v" class="ig-plot-axis" :x1="ax.px(v)" :y1="ax.y - 3" :x2="ax.px(v)" :y2="ax.y + 3" />
          <text v-for="v in ax.ticks" :key="'t' + v" class="ig-plot-tick" :x="ax.px(v)" :y="ax.y + 15" text-anchor="middle">{{ num(v) }}</text>
          <text class="cn-name" :x="4" :y="ax.y + 4">{{ ax.name }}</text>
          <line class="cn-seg" :class="`cn-seg--${i}`" :x1="ax.px(vals[i][0])" :y1="ax.y" :x2="ax.px(vals[i][1])" :y2="ax.y" />
          <polygon
            v-if="Math.abs(ax.px(vals[i][1]) - ax.px(vals[i][0])) > 9" class="cn-head" :class="`cn-seg--${i}`"
            :points="headPoints(ax.px(vals[i][0]), ax.y, ax.px(vals[i][1]), ax.y, 7, 4.5)"
          />
          <circle class="ig-dot" :cx="ax.px(vals[i][0])" :cy="ax.y" r="4" />
        </g>
        <text class="cn-step ig-halo" :x="W - R" :y="(axes[0].y + axes[1].y) / 2 + 4" text-anchor="end">× {{ f3(dg) }}</text>
        <text class="cn-step ig-halo" :x="W - R" :y="(axes[1].y + axes[2].y) / 2 + 4" text-anchor="end">× {{ f3(df) }}</text>
      </svg>

      <div class="ig-readout">
        <p class="ig-eq">
          {{ p.uName }} = {{ p.gName }}
        </p>
        <p class="ig-eq">
          {{ p.yName }} = {{ p.fName }}
        </p>
        <div class="ig-stat">
          <span>d{{ p.uName }}/d<i>x</i> = {{ p.dgName }}</span><strong class="ig-col-green">{{ f3(dg) }}</strong>
        </div>
        <div class="ig-stat">
          <span>d{{ p.yName }}/d{{ p.uName }} = {{ p.dfName }}</span><strong class="ig-col-indigo">{{ f3(df) }}</strong>
        </div>
        <p class="ig-eq cn-product">
          d{{ p.yName }}/d<i>x</i> = <span class="ig-col-indigo">{{ f3(df) }}</span> · <span class="ig-col-green">{{ f3(dg) }}</span> = <span class="ig-res ig-col-warning">{{ f3(df * dg) }}</span>
        </p>
        <div class="ig-stat">
          <span>на деле Δ{{ p.yName }}/Δ<i>x</i></span><strong>{{ f3(real) }}</strong>
        </div>
        <div class="ig-verdict" :class="Math.abs(real - df * dg) < 0.01 * Math.max(1, Math.abs(df * dg)) + 1e-4 ? 'ig-verdict--pos' : 'ig-verdict--zero'">
          {{ Math.abs(real - df * dg) < 0.01 * Math.max(1, Math.abs(df * dg)) + 1e-4
            ? 'Малый сдвиг: произведение производных точно предсказывает отклик'
            : 'Сдвиг крупный: произведение производных даёт только приближение' }}
        </div>
        <p class="ig-eq-note">
          Отрезок длиной Δ<i>x</i> на каждом этапе растягивается или сжимается в своё число
          раз. Итоговый коэффициент — произведение коэффициентов.
        </p>
      </div>
    </div>

    <div class="ig-controls cn-controls">
      <div v-if="presets.length > 1" class="ig-row">
        <button
          v-for="k in presets" :key="k" type="button" class="ig-btn"
          :class="{ active: k === key }" @click="choose(k)"
        >
          {{ PRESETS[k].title }}
        </button>
      </div>
      <div class="ig-sliderline">
        <span class="ig-slider-name">x</span>
        <input v-model.number="x" class="ig-slider" type="range" :min="p.x[0]" :max="p.x[1] - 1" step="0.05" aria-label="Точка x" @input="stop" />
        <span class="ig-slider-value">{{ f3(x) }}</span>
      </div>
      <div class="ig-sliderline">
        <span class="ig-slider-name ig-col-warning">Δx</span>
        <input v-model.number="dx" class="ig-slider" type="range" min="0.01" max="1" step="0.01" aria-label="Сдвиг Δx" @input="stop" />
        <span class="ig-slider-value">{{ f3(dx) }}</span>
      </div>
      <div class="ig-row">
        <button type="button" class="ig-btn" :disabled="playing || dx <= 0.01" @click="shrink">
          ▶ Δx → 0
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
import { headPoints, sigmoid, ticks } from '../interactive/calc'
import { ease, lerp, useTimeline } from '../interactive/timeline'

interface Preset {
  title: string
  g: (x: number) => number
  dg: (x: number) => number
  f: (u: number) => number
  df: (u: number) => number
  gName: string
  dgName: string
  fName: string
  dfName: string
  uName: string
  yName: string
  x: [number, number]
  u: [number, number]
  y: [number, number]
  x0: number
}

const PRESETS: Record<string, Preset> = {
  neuron: {
    title: 'нейрон: σ(0.8x − 2)',
    g: (x) => 0.8 * x - 2, dg: () => 0.8, f: sigmoid, df: (u) => sigmoid(u) * (1 - sigmoid(u)),
    gName: '0.8x − 2', dgName: '0.8', fName: 'σ(z)', dfName: 'σ(1 − σ)', uName: 'z', yName: 'p',
    x: [-2, 8], u: [-4, 5], y: [0, 1], x0: 3,
  },
  gauss: {
    title: 'e^(−x²)',
    g: (x) => x * x, dg: (x) => 2 * x, f: (u) => Math.exp(-u), df: (u) => -Math.exp(-u),
    gName: 'x²', dgName: '2x', fName: 'e^(−u)', dfName: '−e^(−u)', uName: 'u', yName: 'y',
    x: [-2, 2], u: [0, 4], y: [0, 1], x0: 0.5,
  },
}

const props = withDefaults(defineProps<{
  presets?: string[]
  label?: string
  tries?: boolean
}>(), {
  presets: () => ['neuron', 'gauss'],
  tries: true,
})

const W = 360
const H = 250
const L = 26
const R = 12
const key = ref(props.presets[0])
const p = computed(() => PRESETS[key.value])
const x = ref(p.value.x0)
const dx = ref(0.8)

const axis = (k: string, name: string, y: number, [a, b]: [number, number]) => ({
  key: k, name, y,
  px: (v: number) => L + 12 + (v - a) / (b - a) * (W - L - R - 12),
  ticks: ticks(a, b, 5),
})
const axes = computed(() => [
  axis('x', 'x', 40, p.value.x),
  axis('u', p.value.uName, 125, p.value.u),
  axis('y', p.value.yName, 210, p.value.y),
])

const u0 = computed(() => p.value.g(x.value))
const u1 = computed(() => p.value.g(x.value + dx.value))
const vals = computed(() => [
  [x.value, x.value + dx.value],
  [u0.value, u1.value],
  [p.value.f(u0.value), p.value.f(u1.value)],
])
const dg = computed(() => p.value.dg(x.value))
const df = computed(() => p.value.df(u0.value))
const real = computed(() => (vals.value[2][1] - vals.value[2][0]) / dx.value)

function funnel(i: number) {
  const a = axes.value[i]
  const b = axes.value[i + 1]
  const [s0, s1] = vals.value[i]
  const [t0, t1] = vals.value[i + 1]
  return `${a.px(s0)},${a.y} ${a.px(s1)},${a.y} ${b.px(t1)},${b.y} ${b.px(t0)},${b.y}`
}

const f3 = (v: number) => Number(v.toFixed(3)).toString().replace('-', '−')
const num = (v: number) => Number(v.toFixed(2)).toString().replace('-', '−')

function choose(k: string) {
  stop()
  key.value = k
  x.value = p.value.x0
}

const { t: time, playing, play, stop } = useTimeline(0, 1400)
let from = 1
watch(time, (v) => {
  if (!playing.value && v < 1) return
  dx.value = Math.round(Math.exp(lerp(Math.log(from), Math.log(0.01), v >= 1 ? 1 : ease(v))) * 1000) / 1000
}, { flush: 'sync' })
function shrink() {
  from = dx.value
  time.value = 0
  play(0, 1)
}

const ariaLabel = computed(() =>
  `Цепочка x → ${p.value.uName} → ${p.value.yName}. x = ${f3(x.value)}, производные этапов ${f3(dg.value)} и ${f3(df.value)}, их произведение ${f3(dg.value * df.value)}.`,
)

const tt = useTries('chain-nudge', [
  {
    id: 'shrink',
    text: 'Уменьши Δ<i>x</i> до 0.05 и меньше. Реальное Δ<i>y</i>/Δ<i>x</i> сойдётся с произведением производных.',
    check: () => dx.value <= 0.05,
  },
  {
    id: 'flat',
    text: 'В нейроне сдвинь <i>x</i> так, чтобы <i>z</i> было больше 3. Почему отрезок на оси <i>p</i> почти исчез?',
    check: () => key.value === 'neuron' && u0.value > 3,
  },
  {
    id: 'sign',
    text: 'В примере e<sup>−<i>x</i>²</sup> поставь <i>x</i> > 0: стрелка на последней оси смотрит назад. Знак итоговой производной — произведение знаков.',
    check: () => key.value === 'gauss' && x.value > 0.2,
  },
], playing)
</script>

<style scoped>
.cn-name { fill: var(--vp-c-text-2); font-size: 12px; font-style: italic; }
.cn-funnel { fill: var(--vp-c-warning-1); fill-opacity: 0.1; stroke: var(--vp-c-warning-1); stroke-opacity: 0.35; }
.cn-seg { stroke-width: 4; stroke-linecap: round; }
.cn-seg.cn-seg--0, .cn-head.cn-seg--0 { stroke: var(--vp-c-warning-1); fill: var(--vp-c-warning-1); }
.cn-seg.cn-seg--1, .cn-head.cn-seg--1 { stroke: var(--vp-c-green-1); fill: var(--vp-c-green-1); }
.cn-seg.cn-seg--2, .cn-head.cn-seg--2 { stroke: var(--vp-c-indigo-1); fill: var(--vp-c-indigo-1); }
.cn-head { stroke-width: 0; }
.cn-step { fill: var(--vp-c-text-2); font-size: 11px; font-variant-numeric: tabular-nums; }
.cn-product { margin-top: 0.4rem !important; }
.cn-controls { flex-direction: column; align-items: stretch; }
.chain-nudge .ig-verdict { min-height: 3.2em; }
</style>
