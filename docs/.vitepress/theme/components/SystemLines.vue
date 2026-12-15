<template>
  <figure class="ig-figure ig-explore system-lines">
    <div class="ig-explore-grid">
      <PlaneCanvas :aria-label="ariaLabel">
        <line v-if="seg1" class="sl-line sl-line--1" :x1="toPx(seg1[0].x)" :y1="toPy(seg1[0].y)" :x2="toPx(seg1[1].x)" :y2="toPy(seg1[1].y)" />
        <line
          v-if="seg2" class="sl-line sl-line--2" :class="{ 'is-same': kind === 'many' }"
          :x1="toPx(seg2[0].x)" :y1="toPy(seg2[0].y)" :x2="toPx(seg2[1].x)" :y2="toPy(seg2[1].y)"
        />
        <g v-if="kind === 'one' && inField">
          <line class="sl-guide" :x1="toPx(sol.x)" :y1="toPy(0)" :x2="toPx(sol.x)" :y2="toPy(sol.y)" />
          <line class="sl-guide" :x1="toPx(0)" :y1="toPy(sol.y)" :x2="toPx(sol.x)" :y2="toPy(sol.y)" />
          <circle class="sl-point" :cx="toPx(sol.x)" :cy="toPy(sol.y)" r="5.5" />
          <text class="sl-point-label ig-halo" :x="toPx(sol.x) + 9" :y="toPy(sol.y) - 9">
            ({{ fmt(sol.x) }}; {{ fmt(sol.y) }})
          </text>
        </g>
      </PlaneCanvas>

      <div class="ig-readout">
        <p class="ig-eq ig-col-green">
          {{ eqText(e1) }}
        </p>
        <p class="ig-eq ig-col-indigo">
          {{ eqText(e2) }}
        </p>
        <div class="ig-stat">
          <span>решение</span>
          <strong>{{ kind === 'one' ? `x = ${fmt(sol.x)}, y = ${fmt(sol.y)}` : kind === 'none' ? 'нет' : 'вся прямая' }}</strong>
        </div>
        <div class="ig-verdict" :class="verdict.cls">
          {{ verdict.text }}
        </div>
        <p class="ig-eq-note">
          Каждое уравнение — <span class="ig-col-green">прямая</span>. Решение системы — точка,
          которая лежит на <span class="ig-col-indigo">обеих</span> прямых сразу.
        </p>
      </div>
    </div>

    <div class="ig-controls sl-controls">
      <div v-for="s in sliders" :key="s.key" class="ig-sliderline">
        <span class="ig-slider-name ig-col-indigo">{{ s.name }}</span>
        <input
          v-model.number="e2[s.key]" class="ig-slider" type="range"
          :min="s.min" :max="s.max" step="0.5" :aria-label="s.aria"
          @input="stopAnim"
        />
        <span class="ig-slider-value">{{ fmt(e2[s.key]) }}</span>
      </div>
      <div class="sl-presets">
        <button
          v-for="p in presets" :key="p.label" type="button" class="ig-btn"
          :class="{ active: isActive(p.e) }" @click="apply(p.e)"
        >
          {{ p.label }}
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
import PlaneCanvas from '../interactive/PlaneCanvas.vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { clipLine, fmt, near, toPx, toPy, type Vec } from '../interactive/plane'
import { ease, lerp, useTimeline } from '../interactive/timeline'

type Eq = { a: number; b: number; c: number }

const props = withDefaults(defineProps<{
  /** Первое уравнение a·x + b·y = c (не двигается). */
  first?: [number, number, number]
  /** Второе уравнение — его коэффициенты меняют ползунки. */
  second?: [number, number, number]
  label?: string
  tries?: boolean
}>(), {
  first: () => [1, 2, 4],
  second: () => [3, -1, 5],
  tries: true,
})

const e1: Eq = { a: props.first[0], b: props.first[1], c: props.first[2] }
const e2 = reactive<Eq>({ a: props.second[0], b: props.second[1], c: props.second[2] })

const sliders = [
  { key: 'a' as const, name: 'a₂', min: -4, max: 4, aria: 'Коэффициент при x во втором уравнении' },
  { key: 'b' as const, name: 'b₂', min: -4, max: 4, aria: 'Коэффициент при y во втором уравнении' },
  { key: 'c' as const, name: 'c₂', min: -8, max: 8, aria: 'Правая часть второго уравнения' },
]

function term(k: number, v: string, first: boolean) {
  if (near(k, 0)) return ''
  const abs = Math.abs(k)
  const body = (near(abs, 1) ? '' : fmt(abs)) + v
  if (first) return (k < 0 ? '−' : '') + body
  return (k < 0 ? ' − ' : ' + ') + body
}
function eqText(e: Eq) {
  let s = term(e.a, 'x', true)
  s += term(e.b, 'y', s === '')
  return `${s || '0'} = ${fmt(e.c)}`
}

function segment(e: Eq): [Vec, Vec] | null {
  const n2 = e.a * e.a + e.b * e.b
  if (n2 < 1e-12) return null
  return clipLine({ x: e.a * e.c / n2, y: e.b * e.c / n2 }, { x: -e.b, y: e.a })
}
const seg1 = segment(e1)
const seg2 = computed(() => segment(e2))

const det = computed(() => e1.a * e2.b - e2.a * e1.b)
const kind = computed<'one' | 'none' | 'many'>(() => {
  if (!near(det.value, 0)) return 'one'
  // прямые параллельны: совпадают, если пропорциональны и правые части
  const same = near(e1.a * e2.c - e2.a * e1.c, 0) && near(e1.b * e2.c - e2.b * e1.c, 0)
  const flat = near(e2.a, 0) && near(e2.b, 0)
  if (flat) return near(e2.c, 0) ? 'many' : 'none'
  return same ? 'many' : 'none'
})
const sol = computed(() => ({
  x: (e1.c * e2.b - e2.c * e1.b) / det.value,
  y: (e1.a * e2.c - e2.a * e1.c) / det.value,
}))
const inField = computed(() => Math.abs(sol.value.x) <= 4.6 && Math.abs(sol.value.y) <= 4.6)

const verdict = computed(() => {
  if (kind.value === 'one') {
    return {
      cls: 'ig-verdict--pos',
      text: inField.value ? 'Прямые пересекаются в одной точке: решение одно' : 'Решение одно, но точка пересечения за краем поля',
    }
  }
  if (near(e2.a, 0) && near(e2.b, 0)) {
    return {
      cls: kind.value === 'many' ? 'ig-verdict--zero' : 'ig-verdict--neg',
      text: kind.value === 'many' ? 'Второе уравнение 0 = 0 ничего не требует: годится вся первая прямая' : `Второе уравнение 0 = ${fmt(e2.c)} невозможно: решений нет`,
    }
  }
  return kind.value === 'none'
    ? { cls: 'ig-verdict--neg', text: 'Прямые параллельны и не встречаются: решений нет' }
    : { cls: 'ig-verdict--zero', text: 'Прямые совпали: подходит любая точка прямой, решений бесконечно много' }
})

const presets = [
  { label: 'одно решение', e: [3, -1, 5] },
  { label: 'нет решений', e: [1.5, 3, -3] },
  { label: 'бесконечно много', e: [1.5, 3, 6] },
]
const isActive = (e: number[]) => e2.a === e[0] && e2.b === e[1] && e2.c === e[2]

const { t: tl, playing, play, stop: stopAnim } = useTimeline(1, 750)
let from = [0, 0, 0]
let to = [0, 0, 0]
function set(v: number[]) {
  e2.a = v[0]; e2.b = v[1]; e2.c = v[2]
}
watch(tl, (v) => {
  set(v >= 1 ? to : from.map((f, i) => Math.round(lerp(f, to[i], ease(v)) * 1000) / 1000))
})
function apply(e: number[]) {
  from = [e2.a, e2.b, e2.c]
  to = [...e]
  play(0, 1)
  if (!playing.value) set(to)
}

const ariaLabel = computed(() => `Прямые ${eqText(e1)} и ${eqText(e2)}. ${verdict.value.text}.`)

const seen = ref(new Set<string>())
watch(kind, (k) => seen.value.add(k), { immediate: true })
const t = useTries('system-lines', [
  {
    id: 'parallel',
    text: 'Сделай прямые параллельными ползунками, без кнопок. Какое отношение у <i>a</i>₂ и <i>b</i>₂?',
    check: () => kind.value === 'none' && !presets.some((p) => isActive(p.e)) && !(near(e2.a, 0) && near(e2.b, 0)),
  },
  {
    id: 'same',
    text: 'Совмести прямые, но не так, как в пресете: другие <i>a</i>₂, <i>b</i>₂, <i>c</i>₂.',
    check: () => kind.value === 'many' && !presets.some((p) => isActive(p.e)) && !(near(e2.a, 0) && near(e2.b, 0)),
  },
  {
    id: 'point',
    text: 'Подбери второе уравнение так, чтобы решением стала точка (0; 2).',
    check: () => kind.value === 'one' && near(sol.value.x, 0) && near(sol.value.y, 2),
  },
], playing)
</script>

<style scoped>
.sl-line { stroke-width: 2.25; stroke-linecap: round; }
.sl-line--1 { stroke: var(--vp-c-green-1); }
.sl-line--2 { stroke: var(--vp-c-indigo-1); }
.sl-line--2.is-same { stroke-dasharray: 7 6; stroke-width: 3; }
.sl-guide { stroke: var(--vp-c-warning-1); stroke-dasharray: 3 3; stroke-width: 1; opacity: 0.7; }
.sl-point { fill: var(--vp-c-warning-1); stroke: var(--vp-c-bg); stroke-width: 2; }
.sl-point-label { fill: var(--vp-c-warning-1); font-size: 12px; font-weight: 600; }
.sl-controls { flex-direction: column; align-items: stretch; }
.sl-presets { display: flex; flex-wrap: wrap; gap: 0.4rem; }
.sl-presets .ig-btn { margin: 0; }
.system-lines .ig-verdict { min-height: 3.2em; }
.system-lines .ig-stat strong { white-space: nowrap; }
.caption-below { margin: 0.6rem 0 0; font-style: normal; font-size: 0.8rem; color: var(--vp-c-text-3); }
</style>
