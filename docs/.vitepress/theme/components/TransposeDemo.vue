<template>
  <figure class="ig-figure transpose-demo">
    <figcaption v-if="label" class="ig-caption">
      {{ label }}
    </figcaption>

    <div class="td-stage">
      <div class="td-block">
        <div class="td-name">
          <em>A</em>
        </div>
        <div class="td-matrix td-matrix--a" aria-label="Матрица A размера m на n, строки выделены цветом">
          <span
            v-for="(cell, k) in cellsA" :key="'a' + k"
            :ref="(el) => { cellElsA[k] = el as HTMLElement | null }"
            class="td-cell" :class="cell.cls"
          ><template v-if="cell.sub"><em>a</em><sub>{{ cell.sub }}</sub></template><template v-else>⋯</template></span>
        </div>
      </div>

      <div v-if="shown" class="td-block">
        <div class="td-name">
          <em>A</em><sup>T</sup>
        </div>
        <div class="td-matrix td-matrix--t" aria-label="Транспонированная матрица A размера n на m, строки A стали её столбцами">
          <span
            v-for="(cell, k) in cellsT" :key="'t' + k"
            :ref="(el) => { cellElsT[k] = el as HTMLElement | null }"
            class="td-cell" :class="cell.cls"
          ><template v-if="cell.sub"><em>a</em><sub>{{ cell.sub }}</sub></template><template v-else>⋯</template></span>
        </div>
      </div>
    </div>

    <div class="ig-controls td-controls">
      <button type="button" class="ig-btn" @click="toggle">
        {{ shown ? '↺ сбросить' : 'транспонировать' }}
      </button>
    </div>
  </figure>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue'

defineProps<{ label?: string }>()

// null в подписи — строка/столбец многоточий
const rowSubs: Array<string | null> = ['1', '2', null, 'm']
const colSubs: Array<string | null> = ['1', '2', '3', null, 'n']
const rowCls = ['td-red', 'td-blue', 'td-mute', 'td-green']
const nCols = colSubs.length

type Cell = { sub: string | null; cls: string; i: number; j: number }

function makeCell(i: number, j: number): Cell {
  const sub = rowSubs[i] !== null && colSubs[j] !== null ? `${rowSubs[i]}${colSubs[j]}` : null
  return { sub, cls: rowSubs[i] === null ? 'td-mute' : rowCls[i], i, j }
}

const cellsA: Cell[] = []
for (let i = 0; i < rowSubs.length; i++) {
  for (let j = 0; j < nCols; j++) cellsA.push(makeCell(i, j))
}

// Aᵀ построчно: его строка j — это столбец j матрицы A, цвета уезжают вместе с элементами
const cellsT: Cell[] = []
for (let j = 0; j < nCols; j++) {
  for (let i = 0; i < rowSubs.length; i++) cellsT.push(makeCell(i, j))
}

const shown = ref(false)
const cellElsA: Array<HTMLElement | null> = []
const cellElsT: Array<HTMLElement | null> = []

function prefersReduce() {
  return typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

type Move = { el: HTMLElement; dx: number; dy: number; delay: number; fly: boolean }

// FLIP: элемент уже стоит на новом месте, стартовый transform возвращает его в старое,
// затем переход к нулевому transform проигрывает полёт
function runFlip(moves: Move[]) {
  const active = moves.filter((m) => m.fly || Math.abs(m.dx) + Math.abs(m.dy) > 0.5)
  for (const m of active) {
    m.el.style.transition = 'none'
    m.el.style.transform = `translate(${m.dx}px, ${m.dy}px)`
    if (m.fly) m.el.style.opacity = '0.25'
  }
  void document.body.offsetWidth
  requestAnimationFrame(() => {
    for (const m of active) {
      m.el.style.transition =
        `transform 0.55s cubic-bezier(0.22, 0.9, 0.35, 1) ${m.delay}ms, opacity 0.55s ease ${m.delay}ms`
      m.el.style.transform = ''
      m.el.style.opacity = ''
    }
  })
}

function flipA(prevRects: Array<DOMRect | undefined>): Move[] {
  const moves: Move[] = []
  cellElsA.forEach((el, k) => {
    const prev = prevRects[k]
    if (!el || !prev) return
    const now = el.getBoundingClientRect()
    moves.push({ el, dx: prev.left - now.left, dy: prev.top - now.top, delay: 0, fly: false })
  })
  return moves
}

async function toggle() {
  const prevRects = cellElsA.map((el) => el?.getBoundingClientRect())
  shown.value = !shown.value
  if (prefersReduce()) return
  await nextTick()
  const moves = flipA(prevRects)
  if (shown.value) {
    cellsT.forEach((cell, k) => {
      const el = cellElsT[k]
      const src = cellElsA[cell.i * nCols + cell.j]
      if (!el || !src) return
      const from = src.getBoundingClientRect()
      const to = el.getBoundingClientRect()
      moves.push({
        el,
        dx: from.left - to.left,
        dy: from.top - to.top,
        delay: (cell.i + cell.j) * 30,
        fly: true,
      })
    })
  }
  runFlip(moves)
}
</script>

<style scoped>
.td-stage {
  align-items: flex-start;
  display: flex;
  flex-wrap: wrap;
  gap: 1.25rem 3rem;
  justify-content: center;
  padding: 0.5rem 0 0.25rem;
}

.td-block {
  align-items: center;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.td-name {
  color: var(--vp-c-text-1);
  font-family: 'STIX Two Math', 'Times New Roman', serif;
  font-size: 1.2rem;
}

.td-name em {
  font-style: italic;
}

.td-name sup {
  font-size: 0.75em;
}

.td-matrix {
  border-left: 2px solid var(--vp-c-text-2);
  border-radius: 10px;
  border-right: 2px solid var(--vp-c-text-2);
  column-gap: 1.15rem;
  display: inline-grid;
  padding: 0.55rem 0.75rem;
  row-gap: 0.4rem;
}

.td-matrix--a {
  grid-template-columns: repeat(5, auto);
}

.td-matrix--t {
  grid-template-columns: repeat(4, auto);
}

.td-cell {
  font-family: 'STIX Two Math', 'Times New Roman', serif;
  font-size: 1.05rem;
  line-height: 1.3;
  text-align: center;
  will-change: transform;
}

.td-cell em {
  font-style: italic;
}

.td-cell sub {
  font-size: 0.72em;
  font-style: normal;
}

.td-red { color: var(--vp-c-danger-1); }
.td-blue { color: var(--vp-c-indigo-1); }
.td-green { color: var(--vp-c-green-1); }
.td-mute { color: var(--vp-c-text-2); }

.td-controls {
  justify-content: center;
}

@media (prefers-reduced-motion: reduce) {
  .td-cell {
    transition: none !important;
  }
}
</style>
