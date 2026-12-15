<template>
  <figure class="ig-figure ig-explore kernel-explorer">
    <div class="ig-explore-grid">
      <PlaneCanvas
        :handles="handles"
        :aria-label="ariaLabel"
        @move="onMove"
        @dragging="busy = $event"
      >
        <!-- образ: всё, что A может выдать -->
        <line v-if="imgSeg" class="ke-image" :x1="toPx(imgSeg[0].x)" :y1="toPy(imgSeg[0].y)" :x2="toPx(imgSeg[1].x)" :y2="toPy(imgSeg[1].y)" />
        <!-- ядро: всё, что A отправляет в ноль -->
        <line v-if="kerSeg" class="ke-kernel" :x1="toPx(kerSeg[0].x)" :y1="toPy(kerSeg[0].y)" :x2="toPx(kerSeg[1].x)" :y2="toPy(kerSeg[1].y)" />
        <!-- все входы с тем же результатом, что у x -->
        <line v-if="fiberSeg" class="ke-fiber" :x1="toPx(fiberSeg[0].x)" :y1="toPy(fiberSeg[0].y)" :x2="toPx(fiberSeg[1].x)" :y2="toPy(fiberSeg[1].y)" />
        <text v-if="imgLabel" class="ke-tag ke-tag--image ig-halo" :x="imgLabel.x" :y="imgLabel.y" text-anchor="middle">
          образ
        </text>
        <text v-if="kerLabel" class="ke-tag ke-tag--kernel ig-halo" :x="kerLabel.x" :y="kerLabel.y" text-anchor="middle">
          ядро
        </text>
        <PlaneArrow :to="Ax" color="warning" label="Ax" />
        <PlaneArrow :to="x" color="brand" label="x" />
      </PlaneCanvas>

      <div class="ig-readout">
        <p class="ig-eq">
          <i>A</i> = ({{ fmt(m[0][0]) }}, {{ fmt(m[0][1]) }}; {{ fmt(m[1][0]) }}, {{ fmt(m[1][1]) }})
        </p>
        <p class="ig-eq">
          <i>A</i><span class="ig-col-brand"><i>x</i></span> =
          <span class="ig-col-warning ig-res">({{ fmt(Ax.x) }}, {{ fmt(Ax.y) }})</span>
        </p>
        <div class="ig-stat">
          <span>ранг (размерность образа)</span><strong>{{ rank }}</strong>
        </div>
        <div class="ig-stat">
          <span>размерность ядра</span><strong>{{ 2 - rank }}</strong>
        </div>
        <div class="ig-verdict" :class="verdict.cls">
          {{ verdict.text }}
        </div>
        <p class="ig-eq-note">
          <span class="ke-key ke-key--image" /> образ — куда <i>A</i> может попасть.
          <span class="ke-key ke-key--kernel" /> ядро — что <i>A</i> отправляет в ноль.
          <template v-if="rank === 1">
            <span class="ke-key ke-key--fiber" /> входы с тем же результатом, что у <i>x</i>.
          </template>
        </p>
      </div>
    </div>

    <div class="ig-controls ke-controls">
      <div class="ke-row">
        <button
          v-for="p in presets" :key="p.label" type="button" class="ig-btn"
          :class="{ active: preset === p.label }" @click="choose(p.label)"
        >
          {{ p.label }}
        </button>
      </div>
      <div class="ke-row">
        <button type="button" class="ig-btn" :disabled="playing || rank !== 1" @click="slide">
          ▶ провести x вдоль ядра
        </button>
      </div>
    </div>
    <TryList v-if="tries" :tries="t" />
    <figcaption v-if="label" class="ig-caption caption-below">
      {{ label }}
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import PlaneCanvas, { type Handle } from '../interactive/PlaneCanvas.vue'
import PlaneArrow from '../interactive/PlaneArrow.vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { clipLine, fmt, near, toPx, toPy, type Vec } from '../interactive/plane'
import { ease, lerp, useTimeline } from '../interactive/timeline'

type M2 = [[number, number], [number, number]]

withDefaults(defineProps<{
  label?: string
  tries?: boolean
}>(), { tries: true })

const presets: Array<{ label: string; m: M2 }> = [
  { label: 'ранг 1', m: [[1, 2], [0.5, 1]] },
  { label: 'другой ранг 1', m: [[1, -1], [-1, 1]] },
  { label: 'ранг 2', m: [[1, 0.5], [-0.5, 1]] },
  { label: 'нулевая', m: [[0, 0], [0, 0]] },
]
const preset = ref(presets[0].label)
const m = computed(() => presets.find((p) => p.label === preset.value)!.m)

const x = reactive<Vec>({ x: 1, y: 1 })
const busy = ref(false)
const handles = computed<Handle[]>(() => [{ id: 'x', at: { ...x }, from: { x: 0, y: 0 }, color: 'brand' }])

const apply = (v: Vec): Vec => ({ x: m.value[0][0] * v.x + m.value[0][1] * v.y, y: m.value[1][0] * v.x + m.value[1][1] * v.y })
const Ax = computed(() => apply(x))

const rank = computed(() => {
  const [[a, b], [c, d]] = m.value
  if (!near(a * d - b * c, 0)) return 2
  return [a, b, c, d].every((v) => near(v, 0)) ? 0 : 1
})
// Для ранга 1: направление образа — ненулевой столбец, ядра — перпендикуляр к ненулевой строке
const imageDir = computed<Vec | null>(() => {
  if (rank.value !== 1) return null
  const [[a, b], [c, d]] = m.value
  return near(a, 0) && near(c, 0) ? { x: b, y: d } : { x: a, y: c }
})
const kernelDir = computed<Vec | null>(() => {
  if (rank.value !== 1) return null
  const [[a, b], [c, d]] = m.value
  return near(a, 0) && near(b, 0) ? { x: -d, y: c } : { x: -b, y: a }
})
const imgSeg = computed(() => (imageDir.value ? clipLine({ x: 0, y: 0 }, imageDir.value) : null))
const kerSeg = computed(() => (kernelDir.value ? clipLine({ x: 0, y: 0 }, kernelDir.value) : null))
const fiberSeg = computed(() => (kernelDir.value && !inKernel.value ? clipLine(x, kernelDir.value) : null))

function tagAt(seg: [Vec, Vec] | null, k: number) {
  if (!seg) return null
  const p = { x: lerp(seg[0].x, seg[1].x, k), y: lerp(seg[0].y, seg[1].y, k) }
  return { x: toPx(p.x), y: toPy(p.y) - 6 }
}
const imgLabel = computed(() => tagAt(imgSeg.value, 0.9))
const kerLabel = computed(() => tagAt(kerSeg.value, 0.1))

const inKernel = computed(() => near(Ax.value.x, 0) && near(Ax.value.y, 0))
const verdict = computed(() => {
  if (rank.value === 2) return { cls: 'ig-verdict--pos', text: 'Ранг полный: ядро — только ноль. Разные x дают разные Ax, ничего не склеивается.' }
  if (rank.value === 0) return { cls: 'ig-verdict--zero', text: 'Нулевая матрица: ядро — вся плоскость, образ — одна точка.' }
  if (inKernel.value && !(near(x.x, 0) && near(x.y, 0))) return { cls: 'ig-verdict--neg', text: 'x лежит в ядре: A отправляет его в ноль.' }
  return { cls: 'ig-verdict--zero', text: 'Плоскость сплющена в прямую. Все x на пунктире дают один и тот же Ax.' }
})

// Анимация: x едет вдоль ядра, а Ax стоит на месте
const { t: time, playing, play, stop } = useTimeline(0, 1600)
let start: Vec = { x: 0, y: 0 }
let span = 0
watch(time, (v) => {
  const k = kernelDir.value
  if (!k || !playing.value) return
  const len = Math.hypot(k.x, k.y)
  const s = Math.sin(ease(v) * Math.PI * 2) * span
  x.x = Math.round((start.x + k.x / len * s) * 100) / 100
  x.y = Math.round((start.y + k.y / len * s) * 100) / 100
})
watch(playing, (on) => {
  if (!on) { x.x = start.x; x.y = start.y }
})
function slide() {
  const k = kernelDir.value
  if (!k) return
  start = { ...x }
  span = 1.5
  play(0, 1)
}
function onMove(_id: string, at: Vec) {
  stop()
  Object.assign(x, at)
}
function choose(label: string) {
  stop()
  preset.value = label
}

const ariaLabel = computed(() =>
  `Матрица ранга ${rank.value}. Вектор x = (${fmt(x.x)}, ${fmt(x.y)}), его образ Ax = (${fmt(Ax.value.x)}, ${fmt(Ax.value.y)}).`,
)

const seenAx = ref(new Map<string, Set<string>>())
watch([Ax, busy], () => {
  if (busy.value || playing.value || rank.value !== 1 || inKernel.value) return
  const key = `${preset.value}:${fmt(Ax.value.x)},${fmt(Ax.value.y)}`
  const set = seenAx.value.get(key) ?? new Set<string>()
  set.add(`${x.x},${x.y}`)
  seenAx.value.set(key, set)
})

const t = useTries('rank-kernel', [
  {
    id: 'kernel',
    text: 'Найди ненулевой <i>x</i>, который <i>A</i> отправляет в ноль. На какой линии он лежит?',
    check: () => rank.value === 1 && inKernel.value && !(near(x.x, 0) && near(x.y, 0)),
  },
  {
    id: 'same',
    text: 'Поставь <i>x</i> в две разные точки с одинаковым <i>Ax</i>. Чем отличаются эти два <i>x</i>?',
    check: () => [...seenAx.value.values()].some((s) => s.size >= 2),
  },
  {
    id: 'full',
    text: 'Включи «ранг 2» и попробуй найти ненулевой <i>x</i> с <i>Ax</i> = 0.',
    check: () => rank.value === 2 && !(near(x.x, 0) && near(x.y, 0)),
  },
], computed(() => busy.value || playing.value))
</script>

<style scoped>
.ke-image { stroke: var(--vp-c-warning-1); stroke-opacity: 0.35; stroke-width: 7; stroke-linecap: round; }
.ke-kernel { stroke: var(--vp-c-red-1); stroke-width: 2; stroke-dasharray: 2 5; stroke-linecap: round; }
.ke-fiber { stroke: var(--vp-c-brand-1); stroke-opacity: 0.55; stroke-width: 1.5; stroke-dasharray: 6 5; }
.ke-tag { font-size: 11px; font-weight: 600; }
.ke-tag--image { fill: var(--vp-c-warning-1); }
.ke-tag--kernel { fill: var(--vp-c-red-1); }
.ke-key { display: inline-block; width: 1.2em; height: 0; margin: 0 0.2em 0.25em 0; vertical-align: middle; }
.ke-key--image { border-top: 5px solid color-mix(in srgb, var(--vp-c-warning-1) 40%, transparent); }
.ke-key--kernel { border-top: 2px dotted var(--vp-c-red-1); }
.ke-key--fiber { border-top: 1.5px dashed var(--vp-c-brand-1); }
.kernel-explorer .ig-verdict { min-height: 4.4em; }
.kernel-explorer .ig-eq-note { line-height: 1.7; }
.ke-controls { flex-direction: column; align-items: stretch; }
.ke-row { display: flex; flex-wrap: wrap; gap: 0.4rem; }
.ke-row .ig-btn { margin: 0; }
.caption-below { margin: 0.6rem 0 0; font-style: normal; font-size: 0.8rem; color: var(--vp-c-text-3); }
</style>
