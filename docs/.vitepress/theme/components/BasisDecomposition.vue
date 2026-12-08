<template>
  <figure class="ig-figure basis-decomposition">
    <figcaption v-if="label" class="ig-caption">
      {{ label }}
    </figcaption>

    <div class="ig-layout">
      <svg
        ref="svgEl"
        class="ig-canvas ig-canvas--drag"
        viewBox="0 0 360 360"
        :aria-label="`Разложение вектора (${fmt(vx)}, ${fmt(vy)}) по базису`"
        @pointerdown="startDrag"
        @pointermove="onDrag"
        @pointerup="stopDrag"
        @pointercancel="stopDrag"
      >
        <line
          v-for="t in ticks" :key="'gv' + t"
          class="grid-line" :x1="toPx(t)" y1="30" :x2="toPx(t)" y2="330"
        />
        <line
          v-for="t in ticks" :key="'gh' + t"
          class="grid-line" x1="30" :y1="toPy(t)" x2="330" :y2="toPy(t)"
        />
        <line class="axis" x1="30" y1="180" x2="330" y2="180" />
        <line class="axis" x1="180" y1="30" x2="180" y2="330" />
        <text
          v-for="t in ticks" :key="'tnx' + t"
          class="tick-num" :x="toPx(t)" y="194" text-anchor="middle"
        >{{ fmt(t) }}</text>
        <text
          v-for="t in ticks" :key="'tny' + t"
          class="tick-num" x="172" :y="toPy(t) + 3" text-anchor="end"
        >{{ fmt(t) }}</text>

        <!-- слагаемые разложения: v1·e1, затем v2·e2 конец к началу -->
        <template v-if="vx !== 0">
          <line class="comp comp-x" x1="180" y1="180" :x2="xCompShaft.x" :y2="xCompShaft.y" />
          <polygon class="comp-head-x" :points="xCompHead" />
        </template>
        <template v-if="vy !== 0">
          <line class="comp comp-y" :x1="toPx(vx)" y1="180" :x2="yCompShaft.x" :y2="yCompShaft.y" />
          <polygon class="comp-head-y" :points="yCompHead" />
        </template>

        <line class="vector" x1="180" y1="180" :x2="shaft.x" :y2="shaft.y" />
        <polygon class="vector-head" :points="arrowHead" />

        <!-- базисные векторы: эталоны длины 1 -->
        <line class="basis basis-x" x1="180" y1="180" :x2="toPx(1)" y2="180" />
        <polygon class="basis-head-x" :points="e1Head" />
        <line class="basis basis-y" x1="180" y1="180" x2="180" :y2="toPy(1)" />
        <polygon class="basis-head-y" :points="e2Head" />
        <text class="basis-label-x" :x="toPx(0.5)" y="196">e₁</text>
        <text class="basis-label-y" x="164" :y="toPy(0.5) + 4">e₂</text>

        <circle class="origin" cx="180" cy="180" r="4" />
        <circle class="handle" :cx="tip.x" :cy="tip.y" r="6.5" />

        <text class="axis-label" x="334" y="174">x</text>
        <text class="axis-label" x="188" y="34">y</text>

        <text v-if="vx !== 0" class="comp-label-x" :x="(180 + toPx(vx)) / 2" :y="vy >= 0 ? 202 : 162" text-anchor="middle">
          {{ fmt(vx) }}·e₁
        </text>
        <text v-if="vy !== 0" class="comp-label-y" :x="vx >= 0 ? toPx(vx) + 8 : toPx(vx) - 8" :y="(180 + tip.y) / 2" :text-anchor="vx >= 0 ? 'start' : 'end'">
          {{ fmt(vy) }}·e₂
        </text>
      </svg>

      <div class="ig-panel">
        <div class="ig-stat">
          <span>Вектор v</span>
          <strong>({{ fmt(vx) }}, {{ fmt(vy) }})</strong>
        </div>
        <div class="decomp">
          <span>Рецепт сборки:</span>
          <div class="decomp-formula">
            v = <em class="cx">{{ fmt(vx) }}</em>·<em class="cx">e₁</em> {{ vy < 0 ? '−' : '+' }} <em class="cy">{{ fmt(Math.abs(vy)) }}</em>·<em class="cy">e₂</em>
          </div>
        </div>
        <p class="ig-note">
          Координаты — это количество порций каждого базисного направления. Отрицательная порция — шаг в противоположную сторону.
        </p>
      </div>
    </div>
    <TryList :tries="tries" />
    <p class="ig-hint">
      Стрелку можно двигать — тяните её прямо на графике.
    </p>
  </figure>
</template>

<script setup lang="ts">
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { computed, ref } from 'vue'

const props = withDefaults(defineProps<{
  x?: number
  y?: number
  label?: string
}>(), {
  x: 3,
  y: 2,
})

const svgEl = ref<SVGSVGElement | null>(null)
const dragging = ref(false)
const grab = ref({ x: 0, y: 0 })
const vx = ref(props.x)
const vy = ref(props.y)

const cx = 180
const cy = 180
const unit = 30
const ticks = [-4, -3, -2, -1, 1, 2, 3, 4]

function toPx(x: number) { return cx + x * unit }
function toPy(y: number) { return cy - y * unit }

const tip = computed(() => ({ x: toPx(vx.value), y: toPy(vy.value) }))

function shaftBetween(from: { x: number; y: number }, to: { x: number; y: number }, cut: number) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy)
  if (len < 1) return { x: from.x, y: from.y }
  const k = Math.max(len - cut, 0) / len
  return { x: from.x + dx * k, y: from.y + dy * k }
}

function headBetween(from: { x: number; y: number }, to: { x: number; y: number }, size: number) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const len = Math.hypot(dx, dy)
  if (len < 1) return ''
  const ux = dx / len
  const uy = dy / len
  const bx = to.x - ux * size
  const by = to.y - uy * size
  const w = size * 0.4
  return `${to.x},${to.y} ${bx - uy * w},${by + ux * w} ${bx + uy * w},${by - ux * w}`
}

const O = { x: cx, y: cy }
const shaft = computed(() => shaftBetween(O, tip.value, 10))
const arrowHead = computed(() => headBetween(O, tip.value, 14))

const xCompTip = computed(() => ({ x: toPx(vx.value), y: cy }))
const xCompShaft = computed(() => shaftBetween(O, xCompTip.value, 8))
const xCompHead = computed(() => headBetween(O, xCompTip.value, 11))

const yCompFrom = computed(() => ({ x: toPx(vx.value), y: cy }))
const yCompShaft = computed(() => shaftBetween(yCompFrom.value, tip.value, 8))
const yCompHead = computed(() => headBetween(yCompFrom.value, tip.value, 11))

const e1Head = computed(() => headBetween(O, { x: toPx(1), y: cy }, 10))
const e2Head = computed(() => headBetween(O, { x: cx, y: toPy(1) }, 10))

function startDrag(e: PointerEvent) {
  const p = eventPoint(e)
  if (!p) return
  dragging.value = true
  const near = distToSegment(p, O, tip.value) < 24
  const pd = { x: (p.sx - cx) / unit, y: (cy - p.sy) / unit }
  grab.value = near ? { x: vx.value - pd.x, y: vy.value - pd.y } : { x: 0, y: 0 }
  ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
  updateVector(e)
}
function onDrag(e: PointerEvent) {
  if (!dragging.value) return
  updateVector(e)
}
function stopDrag() {
  dragging.value = false
}
function eventPoint(e: PointerEvent) {
  const el = svgEl.value
  if (!el) return null
  const rect = el.getBoundingClientRect()
  return {
    sx: (e.clientX - rect.left) / rect.width * 360,
    sy: (e.clientY - rect.top) / rect.height * 360,
  }
}
function distToSegment(p: { sx: number; sy: number }, s: { x: number; y: number }, t: { x: number; y: number }) {
  const dx = t.x - s.x
  const dy = t.y - s.y
  const len2 = dx * dx + dy * dy
  let k = len2 > 0 ? ((p.sx - s.x) * dx + (p.sy - s.y) * dy) / len2 : 0
  k = Math.max(0, Math.min(1, k))
  return Math.hypot(p.sx - (s.x + k * dx), p.sy - (s.y + k * dy))
}
function updateVector(e: PointerEvent) {
  const p = eventPoint(e)
  if (!p) return
  vx.value = clamp(Math.round(((p.sx - cx) / unit + grab.value.x) * 2) / 2, -4.5, 4.5)
  vy.value = clamp(Math.round(((cy - p.sy) / unit + grab.value.y) * 2) / 2, -4.5, 4.5)
}

function clamp(v: number, min: number, max: number) {
  return Math.min(Math.max(v, min), max)
}

function fmt(v: number) {
  return Number(v.toFixed(2)).toString().replace('-', '−')
}

// «Попробуй»: короткие наблюдения, которые стоит сделать руками
const tries = useTries('basis-decomposition', [
  { id: 'recipe', text: 'Собери вектор −2·<i>e</i>₁ + 3·<i>e</i>₂.', check: () => vx.value === -2 && vy.value === 3 },
  { id: 'one', text: 'Найди вектор, которому нужна порция только одного базисного вектора — <i>e</i>₂.', check: () => vx.value === 0 && vy.value !== 0 },
], computed(() => !!dragging.value))
</script>

<style scoped>
.basis {
  stroke-width: 6;
  stroke-linecap: round;
}

.basis-x { stroke: var(--vp-c-green-1); }
.basis-y { stroke: var(--vp-c-indigo-1); }
.basis-head-x { fill: var(--vp-c-green-1); }
.basis-head-y { fill: var(--vp-c-indigo-1); }

.basis-label-x,
.basis-label-y {
  font-size: 14px;
  font-weight: 700;
  paint-order: stroke fill;
  stroke: var(--vp-c-bg);
  stroke-width: 4px;
  stroke-linejoin: round;
}

.basis-label-x { fill: var(--vp-c-green-1); }
.basis-label-y { fill: var(--vp-c-indigo-1); }

.comp {
  stroke-width: 2;
  stroke-linecap: round;
  opacity: 0.55;
}

.comp-x { stroke: var(--vp-c-green-1); }
.comp-y { stroke: var(--vp-c-indigo-1); }
.comp-head-x { fill: var(--vp-c-green-1); opacity: 0.55; }
.comp-head-y { fill: var(--vp-c-indigo-1); opacity: 0.55; }

.comp-label-x,
.comp-label-y {
  font-size: 12px;
  font-weight: 600;
  paint-order: stroke fill;
  stroke: var(--vp-c-bg);
  stroke-width: 4px;
  stroke-linejoin: round;
}

.comp-label-x { fill: var(--vp-c-green-1); }
.comp-label-y { fill: var(--vp-c-indigo-1); }

.vector {
  stroke: var(--vp-c-brand-1);
  stroke-width: 2.5;
  stroke-linecap: round;
}

.vector-head {
  fill: var(--vp-c-brand-1);
}

.handle {
  fill: var(--vp-c-brand-1);
}

.decomp {
  padding: 0.5rem 0;
}

.decomp span {
  color: var(--vp-c-text-2);
  font-size: 0.85rem;
}

.decomp-formula {
  font-size: 1.05rem;
  font-weight: 600;
  margin-top: 0.25rem;
  color: var(--vp-c-text-1);
}

.decomp-formula em {
  font-style: normal;
}

.decomp-formula .cx { color: var(--vp-c-green-1); }
.decomp-formula .cy { color: var(--vp-c-indigo-1); }
</style>
