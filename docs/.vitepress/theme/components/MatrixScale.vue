<template>
  <figure class="ig-figure ig-explore matrix-scale">
    <div class="ig-explore-grid">
      <PlaneCanvas :aria-label="ariaLabel">
        <!-- фигура под действием исходной A — для сравнения -->
        <polygon class="ms-shape ms-shape--base" :points="points(1)" />
        <polygon class="ms-shape ms-shape--now" :points="points(k)" />
        <PlaneArrow :to="col(0)" color="green" label="ka₁" />
        <PlaneArrow :to="col(1)" color="indigo" label="ka₂" />
      </PlaneCanvas>

      <div class="ig-readout">
        <div class="ms-product" aria-hidden="true">
          <span class="ms-k ig-col-warning">{{ fmt(k) }}</span>
          <span class="ms-op">·</span>
          <span class="ms-mat">
            <span>{{ fmt(A[0][0]) }}</span><span>{{ fmt(A[0][1]) }}</span>
            <span>{{ fmt(A[1][0]) }}</span><span>{{ fmt(A[1][1]) }}</span>
          </span>
          <span class="ms-op">=</span>
          <span class="ms-mat ms-mat--res">
            <span class="ig-col-green">{{ fmt(k * A[0][0]) }}</span><span class="ig-col-indigo">{{ fmt(k * A[0][1]) }}</span>
            <span class="ig-col-green">{{ fmt(k * A[1][0]) }}</span><span class="ig-col-indigo">{{ fmt(k * A[1][1]) }}</span>
          </span>
        </div>
        <p class="ig-eq">
          например,
          <span class="ig-col-warning">{{ fmt(k) }}</span> · {{ wrap(A[0][0]) }} =
          <span class="ig-col-green ig-res">{{ fmt(k * A[0][0]) }}</span>
        </p>
        <div class="ig-verdict" :class="verdict.cls">
          {{ verdict.text }}
        </div>
        <p class="ig-eq-note">
          Каждый элемент матрицы умножается на одно и то же число <i>k</i>, поэтому каждый столбец
          (и каждая точка фигуры) растягивается в <i>k</i> раз от начала координат.
          Пунктир — фигура при <i>k</i> = 1.
        </p>
      </div>
    </div>

    <div class="ig-controls">
      <div class="ig-sliderline">
        <span class="ig-slider-name"><i>k</i></span>
        <input
          v-model.number="kInput" class="ig-slider" type="range" min="-2" max="2" step="0.25"
          aria-label="Число k" @input="stop"
        />
        <span class="ig-slider-value">{{ fmt(k) }}</span>
      </div>
      <button type="button" class="ig-btn" :disabled="playing" @click="replay">
        ▶ проиграть: сжать, перевернуть, растянуть
      </button>
    </div>
    <TryList v-if="tries" :tries="t" />
    <figcaption v-if="label" class="ig-caption caption-below">
      {{ label }}
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import PlaneCanvas from '../interactive/PlaneCanvas.vue'
import PlaneArrow from '../interactive/PlaneArrow.vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { fmt, toPx, toPy, wrap } from '../interactive/plane'
import { ease, useTimeline } from '../interactive/timeline'

const props = withDefaults(defineProps<{
  m11?: number
  m12?: number
  m21?: number
  m22?: number
  k0?: number
  label?: string
  tries?: boolean
}>(), {
  m11: 1.5,
  m12: 0.5,
  m21: 0.5,
  m22: 1,
  k0: 1,
  tries: true,
})

const A = [[props.m11, props.m12], [props.m21, props.m22]]

// Ползунок задаёт k напрямую; кнопка «проиграть» ведёт его сама.
const kInput = ref(props.k0)
const { t: tl, playing, play, stop } = useTimeline(0, 650)
const path = [1, 0, -1, 1, 2, 1]
const animK = computed(() => {
  const i = Math.min(Math.floor(tl.value), path.length - 2)
  return path[i] + (path[i + 1] - path[i]) * ease(tl.value - i)
})
const k = computed(() => (playing.value ? animK.value : kInput.value))
watch(playing, (on) => {
  if (!on) kInput.value = Math.round(animK.value * 4) / 4
})
function replay() {
  play(...path.map((_, i) => i))
}

const col = (j: number) => ({ x: k.value * A[0][j], y: k.value * A[1][j] })

const F = [
  [0, 0], [0.4, 0], [0.4, 0.8], [1, 0.8], [1, 1.2], [0.4, 1.2],
  [0.4, 1.6], [1.2, 1.6], [1.2, 2], [0, 2],
].map(([x, y]) => [x * 0.75, y * 0.75])

function points(s: number) {
  return F.map(([x, y]) => {
    const u = s * (A[0][0] * x + A[0][1] * y)
    const v = s * (A[1][0] * x + A[1][1] * y)
    return `${toPx(u)},${toPy(v)}`
  }).join(' ')
}

const verdict = computed(() => {
  const v = k.value
  if (Math.abs(v) < 1e-9) return { text: 'k = 0: всё схлопнулось в начало координат', cls: 'ig-verdict--zero' }
  if (v < 0) return { text: `k < 0: фигура развернулась на 180° и ${Math.abs(v) === 1 ? 'сохранила размер' : Math.abs(v) > 1 ? 'выросла' : 'уменьшилась'}`, cls: 'ig-verdict--neg' }
  if (v === 1) return { text: 'k = 1: матрица не изменилась', cls: 'ig-verdict--pos' }
  return { text: v > 1 ? `Растяжение в ${fmt(v)} раза от начала координат` : `Сжатие: размеры × ${fmt(v)}`, cls: 'ig-verdict--pos' }
})

const ariaLabel = computed(() =>
  `Матрица A, умноженная на k = ${fmt(k.value)}: столбцы (${fmt(col(0).x)}, ${fmt(col(0).y)}) и (${fmt(col(1).x)}, ${fmt(col(1).y)})`,
)

const t = useTries('matrix-scale', [
  { id: 'zero', text: 'Поставь <i>k</i> = 0. Что осталось от фигуры?', check: () => kInput.value === 0 },
  { id: 'neg', text: 'Поставь <i>k</i> = −1. Буква F развернулась, но не отразилась: её по-прежнему можно прочитать.', check: () => kInput.value === -1 },
  { id: 'half', text: 'Сожми фигуру вдвое. Какое число стоит теперь в левом верхнем углу матрицы?', check: () => kInput.value === 0.5 },
], playing)
</script>

<style scoped>
.ms-shape { stroke-linejoin: round; }
.ms-shape--base {
  fill: none;
  stroke: var(--vp-c-text-3);
  stroke-dasharray: 3 3;
  stroke-width: 1.25;
}
.ms-shape--now {
  fill: var(--vp-c-brand-1);
  fill-opacity: 0.22;
  stroke: var(--vp-c-brand-1);
  stroke-width: 1.75;
}
.ms-product {
  align-items: center;
  display: flex;
  gap: 0.35rem;
  margin: 0 0 0.5rem;
}
.ms-k {
  font-size: 1.1rem;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  min-width: 2.1em;
  text-align: right;
}
.ms-op { color: var(--vp-c-text-2); font-size: 1.1rem; }
.ms-mat {
  border-left: 2px solid var(--vp-c-text-2);
  border-right: 2px solid var(--vp-c-text-2);
  border-radius: 8px;
  column-gap: 0.45rem;
  display: grid;
  grid-template-columns: repeat(2, minmax(2em, auto));
  padding: 0.2rem 0.35rem;
}
.ms-mat span { font-variant-numeric: tabular-nums; font-weight: 600; text-align: center; }
.ms-mat--res span { font-weight: 700; }
.matrix-scale .ig-verdict { margin-top: 0.6rem; min-height: 3.2em; }
.caption-below { margin: 0.6rem 0 0; font-style: normal; font-size: 0.8rem; color: var(--vp-c-text-3); }
</style>
