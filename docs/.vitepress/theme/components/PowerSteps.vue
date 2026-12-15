<template>
  <figure class="ig-figure ig-explore power-steps">
    <div class="ig-explore-grid">
      <PlaneCanvas
        :handles="handles"
        :aria-label="ariaLabel"
        @move="onMove"
        @dragging="busy = $event"
      >
        <line
          v-for="(e, i) in eigenSegs" :key="'e' + i" class="ps-eigen" :class="i === 0 ? 'is-main' : 'is-fade'"
          :x1="toPx(e[0].x)" :y1="toPy(e[0].y)" :x2="toPx(e[1].x)" :y2="toPy(e[1].y)"
        />
        <!-- разложение текущего вектора по собственным направлениям -->
        <g v-if="showParts">
          <PlaneArrow :to="part1" color="green" :width="2" />
          <PlaneArrow :from="part1" :to="cur" color="red" :width="2" />
        </g>
        <polyline class="ps-trail" :points="trail" />
        <circle v-for="(p, i) in path.slice(0, shownSteps + 1)" :key="'p' + i" class="ps-dot" :cx="toPx(p.x)" :cy="toPy(p.y)" r="3" />
        <PlaneArrow :to="cur" color="brand" :label="`x${sub(Math.round(time))}`" />
        <text class="ps-axis ig-halo" x="330" y="224" text-anchor="end">
          {{ xName }}
        </text>
        <text class="ps-axis ig-halo" x="186" y="44">
          {{ yName }}
        </text>
      </PlaneCanvas>

      <div class="ig-readout">
        <p class="ig-eq">
          месяц {{ Math.round(time) }}
        </p>
        <div class="ig-stat">
          <span>{{ xName }}</span><strong>{{ fmt(cur.x * scale) }}</strong>
        </div>
        <div class="ig-stat">
          <span>{{ yName }}</span><strong>{{ fmt(cur.y * scale) }}</strong>
        </div>
        <div class="ig-stat">
          <span class="ig-col-green">часть вдоль λ = {{ fmt(l1) }}</span><strong>{{ vecText(part1) }}</strong>
        </div>
        <div class="ig-stat">
          <span class="ps-red">часть вдоль λ = {{ fmt(l2) }}</span><strong>{{ vecText(part2) }}</strong>
        </div>
        <div class="ig-verdict" :class="small ? 'ig-verdict--pos' : 'ig-verdict--zero'">
          {{ small
            ? `Почти устоялось: осталась только часть вдоль λ = ${fmt(l1)}`
            : `Каждый шаг: зелёная часть ×${fmt(l1)}, красная ×${fmt(l2)}` }}
        </div>
      </div>
    </div>

    <div class="ig-controls ps-controls">
      <button type="button" class="ig-btn" :disabled="playing || time >= maxSteps" @click="stepOnce">
        ×A: следующий месяц
      </button>
      <button type="button" class="ig-btn" :disabled="playing" @click="playAll">
        ▶ {{ maxSteps }} месяцев
      </button>
      <button type="button" class="ig-btn" :disabled="playing || time === 0" @click="reset">
        сначала
      </button>
      <label class="ig-toggle">
        <input v-model="showParts" type="checkbox" />
        разложение
      </label>
    </div>
    <p class="ig-hint">
      Начальную точку можно перетащить.
    </p>
    <figcaption v-if="label" class="ig-caption caption-below">
      {{ label }}
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import PlaneCanvas, { type Handle } from '../interactive/PlaneCanvas.vue'
import PlaneArrow from '../interactive/PlaneArrow.vue'
import { clipLine, fmt, toPx, toPy, type Vec } from '../interactive/plane'
import { ease, lerp, useTimeline } from '../interactive/timeline'

const props = withDefaults(defineProps<{
  /** Матрица с двумя различными вещественными собственными значениями. */
  m?: [[number, number], [number, number]]
  start?: [number, number]
  /** Во сколько раз числа на панели больше координат на плоскости. */
  scale?: number
  xName?: string
  yName?: string
  maxSteps?: number
  label?: string
}>(), {
  m: () => [[0.9, 0.4], [0.1, 0.6]],
  start: () => [4, 0],
  scale: 250,
  xName: 'активные',
  yName: 'спящие',
  maxSteps: 8,
})

const M = props.m
const x0 = reactive<Vec>({ x: props.start[0], y: props.start[1] })
const busy = ref(false)
const showParts = ref(true)

const apply = (v: Vec): Vec => ({ x: M[0][0] * v.x + M[0][1] * v.y, y: M[1][0] * v.x + M[1][1] * v.y })

// собственные значения (l1 — больший по модулю) и векторы
const [[a, b], [c, d]] = M
const tr = a + d
const det = a * d - b * c
const s = Math.sqrt(tr * tr / 4 - det)
const ls = [tr / 2 + s, tr / 2 - s].sort((p, q) => Math.abs(q) - Math.abs(p))
const l1 = ls[0]
const l2 = ls[1]
function eigvec(l: number): Vec {
  const r = Math.hypot(a - l, b) > 1e-9 ? { x: a - l, y: b } : { x: c, y: d - l }
  return { x: -r.y, y: r.x }
}
const v1 = eigvec(l1)
const v2 = eigvec(l2)
const eigenSegs = [clipLine({ x: 0, y: 0 }, v1), clipLine({ x: 0, y: 0 }, v2)].filter((q): q is [Vec, Vec] => !!q)
// коэффициенты разложения x = c1·v1 + c2·v2
function split(v: Vec) {
  const D = v1.x * v2.y - v2.x * v1.y
  return { c1: (v.x * v2.y - v2.x * v.y) / D, c2: (v1.x * v.y - v.x * v1.y) / D }
}

const path = computed(() => {
  const out: Vec[] = [{ ...x0 }]
  for (let k = 0; k < props.maxSteps; k++) out.push(apply(out[out.length - 1]))
  return out
})

const { t: time, playing, play, stop } = useTimeline(0, 650)
const shownSteps = computed(() => Math.floor(time.value + 1e-9))
const cur = computed<Vec>(() => {
  const k = Math.min(Math.floor(time.value), props.maxSteps - 1)
  const f = ease(time.value - k)
  const p = path.value[k]
  const q = path.value[Math.min(k + 1, props.maxSteps)]
  return time.value >= props.maxSteps ? path.value[props.maxSteps] : { x: lerp(p.x, q.x, f), y: lerp(p.y, q.y, f) }
})
const parts = computed(() => split(cur.value))
const part1 = computed(() => ({ x: parts.value.c1 * v1.x, y: parts.value.c1 * v1.y }))
const part2 = computed(() => ({ x: cur.value.x - part1.value.x, y: cur.value.y - part1.value.y }))
const vecText = (v: Vec) => `(${fmt(v.x * props.scale)}; ${fmt(v.y * props.scale)})`
const small = computed(() => Math.hypot(part2.value.x, part2.value.y) * props.scale < 5)
const trail = computed(() => path.value.slice(0, shownSteps.value + 1).concat(shownSteps.value < props.maxSteps ? [cur.value] : [])
  .map((p) => `${toPx(p.x)},${toPy(p.y)}`).join(' '))

const handles = computed<Handle[]>(() => [{ id: 'x0', at: { ...x0 }, color: 'brand', locked: time.value > 0 }])
function onMove(_id: string, at: Vec) {
  Object.assign(x0, at)
}

function stepOnce() {
  const k = Math.round(time.value)
  play(k, Math.min(k + 1, props.maxSteps))
}
function playAll() {
  play(0, props.maxSteps)
}
function reset() {
  stop()
  time.value = 0
}
const SUB = '₀₁₂₃₄₅₆₇₈₉'
const sub = (n: number) => String(n).split('').map((ch) => SUB[Number(ch)]).join('')

const ariaLabel = computed(() =>
  `Месяц ${Math.round(time.value)}: ${props.xName} ${fmt(cur.value.x * props.scale)}, ${props.yName} ${fmt(cur.value.y * props.scale)}. ` +
  `Собственные значения ${fmt(l1)} и ${fmt(l2)}.`,
)
</script>

<style scoped>
.ps-eigen { stroke-width: 1.5; stroke-dasharray: 6 5; }
.ps-eigen.is-main { stroke: var(--vp-c-green-1); }
.ps-eigen.is-fade { stroke: var(--vp-c-red-1); stroke-opacity: 0.6; }
.ps-trail { fill: none; stroke: var(--vp-c-brand-1); stroke-opacity: 0.4; stroke-width: 1.25; }
.ps-dot { fill: var(--vp-c-brand-1); fill-opacity: 0.6; }
.ps-axis { fill: var(--vp-c-text-3); font-size: 11px; }
.ps-red { color: var(--vp-c-red-1); }
.power-steps .ig-verdict { min-height: 3.2em; }
.ps-controls { align-items: center; }
.ps-controls .ig-btn { margin: 0; }
.caption-below { margin: 0.6rem 0 0; font-style: normal; font-size: 0.8rem; color: var(--vp-c-text-3); }
</style>
