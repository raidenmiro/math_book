<template>
  <figure class="ig-figure ig-explore svd-steps">
    <div class="ig-explore-grid">
      <PlaneCanvas
        :handles="handles"
        :aria-label="ariaLabel"
        @move="onMove"
        @dragging="busy = $event"
      >
        <!-- итог: куда A отправляет единичную окружность -->
        <polygon class="sv-target" :points="shape(A)" />
        <polygon class="sv-shape" :points="shape(D)" />
        <PlaneArrow :to="mul(D, v1)" color="green" :label="time >= 3 ? 'σ₁u₁' : 'v₁'" />
        <PlaneArrow :to="mul(D, v2)" color="indigo" :label="time >= 3 ? 'σ₂u₂' : 'v₂'" />
        <PlaneArrow v-if="time < 0.01" :to="a1" color="muted" :width="1.5" faded />
        <PlaneArrow v-if="time < 0.01" :to="a2" color="muted" :width="1.5" faded />
      </PlaneCanvas>

      <div class="ig-readout">
        <p class="ig-eq">
          <i>A</i> = ({{ fmt(a1.x) }}, {{ fmt(a2.x) }}; {{ fmt(a1.y) }}, {{ fmt(a2.y) }})
        </p>
        <p class="ig-eq">
          <i>A</i> = <span :class="{ 'is-on': stageNo === 3 }"><i>U</i></span>
          <span :class="{ 'is-on': stageNo === 2 }">Σ</span>
          <span :class="{ 'is-on': stageNo === 1 }"><i>V</i><sup>T</sup></span>
        </p>
        <div class="ig-stat">
          <span>σ₁, сильнее всего</span><strong class="ig-col-green">{{ fmt(s1) }}</strong>
        </div>
        <div class="ig-stat">
          <span>σ₂, слабее всего</span><strong class="ig-col-indigo">{{ fmt(s2) }}</strong>
        </div>
        <div class="ig-stat">
          <span>σ₁·σ₂ = |det A|</span><strong>{{ fmt(s1 * s2) }}</strong>
        </div>
        <p class="sv-stage" aria-live="polite">
          {{ stageText }}
        </p>
      </div>
    </div>

    <div class="ig-controls sv-controls">
      <button type="button" class="ig-btn" :disabled="playing" @click="playAll">
        ▶ проиграть три шага
      </button>
      <button type="button" class="ig-btn" :disabled="playing || time >= 3" @click="stepOnce">
        следующий шаг →
      </button>
      <button type="button" class="ig-btn" :disabled="playing || time === 0" @click="reset">
        сначала
      </button>
    </div>
    <TryList v-if="tries" :tries="t" />
    <figcaption v-if="label" class="ig-caption caption-below">
      {{ label }}
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import PlaneCanvas, { type Handle } from '../interactive/PlaneCanvas.vue'
import PlaneArrow from '../interactive/PlaneArrow.vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { fmt, near, toPx, toPy, type Vec } from '../interactive/plane'
import { ease, lerp, useTimeline } from '../interactive/timeline'

type M2 = [[number, number], [number, number]]

const props = withDefaults(defineProps<{
  m11?: number
  m12?: number
  m21?: number
  m22?: number
  label?: string
  tries?: boolean
}>(), { m11: 2, m12: 1.5, m21: 0.5, m22: 1, tries: true })

const a1 = reactive<Vec>({ x: props.m11, y: props.m21 })
const a2 = reactive<Vec>({ x: props.m12, y: props.m22 })
const busy = ref(false)
const R = 1.4

const handles = computed<Handle[]>(() => [
  { id: 'a1', at: { ...a1 }, from: { x: 0, y: 0 }, color: 'green', locked: time.value > 0.01 },
  { id: 'a2', at: { ...a2 }, from: { x: 0, y: 0 }, color: 'indigo', locked: time.value > 0.01 },
])
function onMove(id: string, at: Vec) {
  Object.assign(id === 'a1' ? a1 : a2, at)
}

const A = computed<M2>(() => [[a1.x, a2.x], [a1.y, a2.y]])
const rot = (th: number): M2 => [[Math.cos(th), -Math.sin(th)], [Math.sin(th), Math.cos(th)]]
function mm(x: M2, y: M2): M2 {
  return [
    [x[0][0] * y[0][0] + x[0][1] * y[1][0], x[0][0] * y[0][1] + x[0][1] * y[1][1]],
    [x[1][0] * y[0][0] + x[1][1] * y[1][0], x[1][0] * y[0][1] + x[1][1] * y[1][1]],
  ]
}
const mul = (m: M2, v: Vec): Vec => ({ x: m[0][0] * v.x + m[0][1] * v.y, y: m[1][0] * v.x + m[1][1] * v.y })

// SVD 2×2: правые векторы — собственные векторы AᵀA (поворот на угол phi),
// левые — A·v, делённые на σ. Знак σ₂ несёт отражение, если det A < 0.
const svd = computed(() => {
  const m = A.value
  const p = m[0][0] * m[0][0] + m[1][0] * m[1][0]
  const q = m[0][0] * m[0][1] + m[1][0] * m[1][1]
  const r = m[0][1] * m[0][1] + m[1][1] * m[1][1]
  const phi = 0.5 * Math.atan2(2 * q, p - r)
  const v1 = { x: Math.cos(phi), y: Math.sin(phi) }
  const v2 = { x: -Math.sin(phi), y: Math.cos(phi) }
  const w1 = mul(m, v1)
  const s1 = Math.hypot(w1.x, w1.y)
  const psi = s1 > 1e-9 ? Math.atan2(w1.y, w1.x) : phi
  const u2 = { x: -Math.sin(psi), y: Math.cos(psi) }
  const w2 = mul(m, v2)
  const s2signed = w2.x * u2.x + w2.y * u2.y
  return { phi, psi, s1, s2signed }
})
const s1 = computed(() => svd.value.s1)
const s2 = computed(() => Math.abs(svd.value.s2signed))
const v1 = computed<Vec>(() => ({ x: R * Math.cos(svd.value.phi), y: R * Math.sin(svd.value.phi) }))
const v2 = computed<Vec>(() => ({ x: -R * Math.sin(svd.value.phi), y: R * Math.cos(svd.value.phi) }))

// Время: 0→1 Vᵀ (поворот к осям), 1→2 Σ (растяжение), 2→3 U (поворот на место)
const { t: time, playing, play, stop } = useTimeline(0, 1000)
const D = computed<M2>(() => {
  const { phi, psi, s1: S1, s2signed } = svd.value
  const T = time.value
  const k1 = ease(Math.min(Math.max(T, 0), 1))
  const k2 = ease(Math.min(Math.max(T - 1, 0), 1))
  const k3 = ease(Math.min(Math.max(T - 2, 0), 1))
  const Vt = rot(-phi * k1)
  const S: M2 = [[lerp(1, S1, k2), 0], [0, lerp(1, s2signed, k2)]]
  const U = rot(psi * k3)
  return mm(U, mm(S, Vt))
})
const stageNo = computed(() => (time.value <= 0 ? 0 : Math.min(Math.ceil(time.value - 1e-9), 3)))
const stageText = computed(() => [
  'Окружность и два перпендикулярных направления v₁, v₂. Серым — столбцы A.',
  'Шаг 1, Vᵀ: поворот. v₁ и v₂ легли на оси.',
  `Шаг 2, Σ: растяжение вдоль осей в ${fmt(s1.value)} и ${fmt(s2.value)} раза${svd.value.s2signed < 0 ? ' и отражение' : ''}.`,
  'Шаг 3, U: поворот. Эллипс совпал с тем, что делает A (пунктир).',
][stageNo.value])

function playAll() {
  play(0, 3)
}
function stepOnce() {
  const k = Math.floor(time.value + 1e-6)
  play(k, Math.min(k + 1, 3))
}
function reset() {
  stop()
  time.value = 0
}

function shape(m: M2) {
  const pts: string[] = []
  for (let k = 0; k < 72; k++) {
    const a = k / 72 * Math.PI * 2
    const p = mul(m, { x: R * Math.cos(a), y: R * Math.sin(a) })
    pts.push(`${toPx(p.x)},${toPy(p.y)}`)
  }
  return pts.join(' ')
}

const ariaLabel = computed(() =>
  `Матрица A со столбцами (${fmt(a1.x)}, ${fmt(a1.y)}) и (${fmt(a2.x)}, ${fmt(a2.y)}). ` +
  `Сингулярные числа ${fmt(s1.value)} и ${fmt(s2.value)}. ${stageText.value}`,
)

const t = useTries('svd', [
  {
    id: 'circle',
    text: 'Подбери столбцы так, чтобы σ₁ = σ₂. Во что превратилась окружность и что делает такая матрица?',
    check: () => near(s1.value, s2.value, 1e-6) && s1.value > 0.1 && time.value >= 3,
  },
  {
    id: 'flat',
    text: 'Сделай σ₂ = 0 и проиграй шаги. Что стало с окружностью на шаге 2?',
    check: () => near(s2.value, 0, 1e-9) && s1.value > 0.1 && time.value >= 2,
  },
  {
    id: 'flip',
    text: 'Возьми матрицу с отрицательным определителем. На каком шаге появляется отражение?',
    check: () => svd.value.s2signed < -1e-9 && time.value >= 2,
  },
], computed(() => busy.value || playing.value))
</script>

<style scoped>
.sv-target { fill: none; stroke: var(--vp-c-text-3); stroke-dasharray: 3 3; stroke-width: 1.25; }
.sv-shape { fill: var(--vp-c-brand-1); fill-opacity: 0.14; stroke: var(--vp-c-brand-1); stroke-width: 1.75; }
.svd-steps .ig-eq span { transition: color 0.2s; }
.svd-steps .ig-eq .is-on { color: var(--vp-c-warning-1); font-weight: 700; }
.svd-steps .sv-stage { color: var(--vp-c-text-2); font-size: 0.85rem; line-height: 1.5; margin: 0.6rem 0 0; min-height: 4.5em; }
.sv-controls .ig-btn { margin: 0; }
.caption-below { margin: 0.6rem 0 0; font-style: normal; font-size: 0.8rem; color: var(--vp-c-text-3); }
</style>
