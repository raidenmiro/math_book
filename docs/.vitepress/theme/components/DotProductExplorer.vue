<template>
  <figure class="ig-figure ig-explore dot-explorer">
    <div class="ig-explore-grid">
      <PlaneCanvas
        :handles="handles"
        :aria-label="`Скалярное произведение векторов a = ${fmtVec(a)} и b = ${fmtVec(b)}: ${fmt(d)}`"
        @move="onMove"
        @dragging="busy = $event"
      >
        <!-- линия уровня: все концы a с тем же a·b -->
        <line
          v-if="level"
          class="level"
          :x1="toPx(level[0].x)" :y1="toPy(level[0].y)"
          :x2="toPx(level[1].x)" :y2="toPy(level[1].y)"
        />
        <!-- прямая b и тень a на неё -->
        <line
          v-if="bLine"
          class="b-line"
          :x1="toPx(bLine[0].x)" :y1="toPy(bLine[0].y)"
          :x2="toPx(bLine[1].x)" :y2="toPy(bLine[1].y)"
        />
        <line class="drop" :x1="toPx(a.x)" :y1="toPy(a.y)" :x2="toPx(proj.x)" :y2="toPy(proj.y)" />
        <line class="shadow" :x1="toPx(0)" :y1="toPy(0)" :x2="toPx(proj.x)" :y2="toPy(proj.y)" />
        <path class="angle-arc" :d="arcPath" />
        <PlaneArrow :to="b" color="green" label="b" />
        <PlaneArrow :to="a" color="brand" label="a" />
      </PlaneCanvas>

      <div class="ig-readout">
        <p class="ig-eq">
          <i>a</i>·<i>b</i> =
          <span class="ig-col-brand">{{ fmt(a.x) }}</span>·<span class="ig-col-green">{{ wrap(b.x) }}</span>
          + <span class="ig-col-brand">{{ fmt(a.y) }}</span>·<span class="ig-col-green">{{ wrap(b.y) }}</span>
          = <span class="ig-res" :class="resClass">{{ fmt(d) }}</span>
        </p>
        <p class="ig-eq">
          = <span class="ig-col-green">‖<i>b</i>‖</span> × <span class="ig-col-indigo">тень</span>
          = {{ fmt(normB) }} × <span class="ig-col-indigo">{{ fmt(shadow) }}</span>
        </p>
        <SignScale :value="d" :max="20" :label="fmt(d)" />
        <p class="ig-eq-note">
          θ = <span class="ig-col-warning">{{ thetaDeg }}°</span>, cos θ = {{ fmt(cosTheta) }}.
          <span class="ig-col-indigo">Тень</span> — проекция <i>a</i> на прямую <i>b</i>, со знаком.
          Пунктир — все положения конца <i>a</i>, при которых <i>a</i>·<i>b</i> такое же.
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
import { computed, reactive, ref, watch } from 'vue'
import PlaneCanvas, { type Handle } from '../interactive/PlaneCanvas.vue'
import PlaneArrow from '../interactive/PlaneArrow.vue'
import SignScale from '../interactive/SignScale.vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { angleBetween, clipLine, dot, fmt, fmtVec, norm, toPx, toPy, wrap, type Vec } from '../interactive/plane'

const props = withDefaults(defineProps<{
  ax?: number
  ay?: number
  bx?: number
  by?: number
  label?: string
  /** Показывать список «Попробуй». */
  tries?: boolean
}>(), {
  ax: 3,
  ay: 2,
  bx: 3,
  by: -1,
  tries: true,
})

const a = reactive<Vec>({ x: props.ax, y: props.ay })
const b = reactive<Vec>({ x: props.bx, y: props.by })
const busy = ref(false)

const handles = computed<Handle[]>(() => [
  { id: 'b', at: { ...b }, from: { x: 0, y: 0 }, color: 'green' },
  { id: 'a', at: { ...a }, from: { x: 0, y: 0 }, color: 'brand' },
])
function onMove(id: string, at: Vec) {
  Object.assign(id === 'a' ? a : b, at)
}

const d = computed(() => dot(a, b))
const normA = computed(() => norm(a))
const normB = computed(() => norm(b))
const cosTheta = computed(() => (normA.value * normB.value < 1e-9 ? 0 : d.value / (normA.value * normB.value)))
const thetaDeg = computed(() => Math.round(angleBetween(a, b)))
const shadow = computed(() => (normB.value < 1e-9 ? 0 : d.value / normB.value))
const resClass = computed(() => (Math.abs(d.value) < 1e-9 ? 'ig-col-muted' : d.value > 0 ? 'ig-col-green' : 'is-neg'))

const proj = computed(() => {
  const nb2 = normB.value ** 2
  if (nb2 < 1e-9) return { x: 0, y: 0 }
  const k = d.value / nb2
  return { x: k * b.x, y: k * b.y }
})
const bLine = computed(() => (normB.value < 1e-9 ? null : clipLine({ x: 0, y: 0 }, b)))
const level = computed(() => (normB.value < 1e-9 ? null : clipLine(a, { x: -b.y, y: b.x })))

function shortDelta() {
  let delta = Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x)
  while (delta > Math.PI) delta -= 2 * Math.PI
  while (delta < -Math.PI) delta += 2 * Math.PI
  return delta
}
const arcPath = computed(() => {
  if (normA.value < 0.01 || normB.value < 0.01) return ''
  const r = 26
  const start = Math.atan2(b.y, b.x)
  const delta = shortDelta()
  const p = (t: number) => `${180 + r * Math.cos(t)} ${180 - r * Math.sin(t)}`
  return `M ${p(start)} A ${r} ${r} 0 0 ${delta > 0 ? 0 : 1} ${p(start + delta)}`
})

// Для пункта 3: сколько разных положений a дали одно и то же a·b при неизменном b
const sameDot = ref<{ key: string; seen: Set<string> }>({ key: '', seen: new Set() })
watch([a, b], () => {
  const key = `${b.x},${b.y}|${d.value}`
  if (sameDot.value.key !== key) sameDot.value = { key, seen: new Set() }
  sameDot.value.seen.add(`${a.x},${a.y}`)
}, { deep: true })

const t = useTries('dot-product', [
  {
    id: 'zero',
    text: 'Найди положение, где <i>a</i>·<i>b</i> = 0. Какой при этом угол, и куда делась тень?',
    check: () => d.value === 0 && normA.value > 0 && normB.value > 0,
  },
  {
    id: 'neg',
    text: 'Сделай <i>a</i>·<i>b</i> отрицательным. Тень теперь смотрит против <i>b</i>.',
    check: () => d.value < 0,
  },
  {
    id: 'level',
    text: 'Веди конец <i>a</i> вдоль пунктира: стрелка меняется, а число — нет. Считается только тень.',
    check: () => sameDot.value.seen.size >= 3,
  },
], busy)
</script>

<style scoped>
.level {
  stroke: var(--vp-c-brand-1);
  stroke-opacity: 0.35;
  stroke-width: 1.25;
  stroke-dasharray: 4 4;
}
.b-line {
  stroke: var(--vp-c-green-1);
  stroke-opacity: 0.25;
  stroke-width: 1;
}
.drop {
  stroke: var(--vp-c-text-3);
  stroke-width: 1;
  stroke-dasharray: 2 3;
}
.shadow {
  stroke: var(--vp-c-indigo-1);
  stroke-width: 7;
  stroke-linecap: round;
  stroke-opacity: 0.35;
}
.angle-arc {
  fill: none;
  stroke: var(--vp-c-warning-1);
  stroke-width: 1.5;
}
.is-neg { color: var(--vp-c-red-1); }
.caption-below { margin: 0.6rem 0 0; font-style: normal; font-size: 0.8rem; color: var(--vp-c-text-3); }
</style>
