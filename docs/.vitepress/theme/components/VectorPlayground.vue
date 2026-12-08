<template>
  <figure class="ig-figure ig-explore vector-playground">
    <div class="ig-explore-grid">
      <PlaneCanvas
        :handles="[{ id: 'v', at: { ...v }, from: { x: 0, y: 0 } }]"
        :aria-label="`Вектор ${fmtVec(v)} на координатной плоскости`"
        @move="(_, at) => Object.assign(v, at)"
        @dragging="busy = $event"
      >
        <line class="x-step" :x1="toPx(0)" :y1="toPy(0)" :x2="toPx(v.x)" :y2="toPy(0)" />
        <line class="y-step" :x1="toPx(v.x)" :y1="toPy(0)" :x2="toPx(v.x)" :y2="toPy(v.y)" />
        <PlaneArrow :to="v" label="v" />
        <text v-if="v.x !== 0" class="step-num ig-col-fill-green" :x="(toPx(0) + toPx(v.x)) / 2" :y="v.y >= 0 ? 196 : 170" text-anchor="middle">
          {{ fmt(v.x) }}
        </text>
        <text
          v-if="v.y !== 0"
          class="step-num ig-col-fill-indigo"
          :x="v.x >= 0 ? toPx(v.x) + 7 : toPx(v.x) - 7"
          :y="(toPy(0) + toPy(v.y)) / 2 + 4"
          :text-anchor="v.x >= 0 ? 'start' : 'end'"
        >
          {{ fmt(v.y) }}
        </text>
      </PlaneCanvas>

      <div class="ig-readout">
        <p class="ig-eq">
          <i>v</i> = (<span class="ig-col-green">{{ fmt(v.x) }}</span>, <span class="ig-col-indigo">{{ fmt(v.y) }}</span>)
        </p>
        <p class="ig-eq-note">
          <span class="ig-col-green">{{ step(v.x, 'вправо', 'влево') }}</span>,
          затем <span class="ig-col-indigo">{{ step(v.y, 'вверх', 'вниз') }}</span>.
        </p>
        <p class="ig-eq" style="margin-top: 0.7rem">
          ‖<i>v</i>‖ = √(<span class="ig-col-green">{{ wrap(v.x) }}</span>² + <span class="ig-col-indigo">{{ wrap(v.y) }}</span>²)
          = <span class="ig-res">{{ fmt(norm(v)) }}</span>
        </p>
      </div>
    </div>

    <TryList v-if="tries" :tries="t" />
    <figcaption v-if="label" class="ig-caption caption-below">
      {{ label }}
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import PlaneCanvas from '../interactive/PlaneCanvas.vue'
import PlaneArrow from '../interactive/PlaneArrow.vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { fmt, fmtVec, norm, toPx, toPy, wrap, type Vec } from '../interactive/plane'

const props = withDefaults(defineProps<{
  x?: number
  y?: number
  label?: string
  /** Показывать список «Попробуй». */
  tries?: boolean
}>(), {
  x: 3,
  y: 2,
  tries: true,
})

const v = reactive<Vec>({ x: props.x, y: props.y })
const busy = ref(false)

function step(n: number, plus: string, minus: string) {
  if (n === 0) return 'на месте'
  return `${fmt(Math.abs(n))} ${n > 0 ? plus : minus}`
}

const visited13 = ref(false)
watch(v, () => { if (v.x === 1 && v.y === 3) visited13.value = true })

const t = useTries('vector-playground', [
  {
    id: 'minus',
    text: 'Поставь конец в (−2, 3). Что значит минус у первой координаты?',
    check: () => v.x === -2 && v.y === 3,
  },
  {
    id: 'order',
    text: 'Сравни (1, 3) и (3, 1): числа те же, стрелки разные. Порядок координат — часть вектора.',
    check: () => visited13.value && v.x === 3 && v.y === 1,
  },
  {
    id: 'five',
    text: 'Найди вектор длины ровно 5, который не лежит на оси.',
    check: () => v.x !== 0 && v.y !== 0 && Math.abs(norm(v) - 5) < 1e-9,
  },
], busy)
</script>

<style scoped>
.x-step, .y-step { stroke-width: 1.25; stroke-dasharray: 4 3; }
.x-step { stroke: var(--vp-c-green-1); }
.y-step { stroke: var(--vp-c-indigo-1); }
.step-num {
  font-size: 11px;
  font-weight: 600;
  paint-order: stroke fill;
  stroke: var(--vp-c-bg);
  stroke-width: 4px;
}
.ig-col-fill-green { fill: var(--vp-c-green-1); }
.ig-col-fill-indigo { fill: var(--vp-c-indigo-1); }
.caption-below { margin: 0.6rem 0 0; font-style: normal; font-size: 0.8rem; color: var(--vp-c-text-3); }
</style>
