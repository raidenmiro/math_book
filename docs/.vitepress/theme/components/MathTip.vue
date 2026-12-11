<template>
  <span
    v-if="entry"
    class="mtip"
    :class="{ pinned }"
    :style="{ '--mtip-shift': `${shift}px` }"
    tabindex="0"
    role="button"
    :aria-label="`${entry.name}: ${entry.description}`"
    @click="pinned = !pinned; place()"
    @mouseenter="place"
    @focus="place"
    @mouseleave="pinned = false"
    @blur="pinned = false"
    @keydown.escape="pinned = false"
  >
    <slot />
    <span ref="pop" class="mtip-pop" role="tooltip" @click.stop>
      <span class="mtip-head">
        <span class="mtip-symbol">{{ entry.symbol }}</span>
        <span class="mtip-name">{{ entry.name }}</span>
      </span>
      <span class="mtip-desc">{{ entry.description }}</span>
      <span v-if="entry.example" class="mtip-example">{{ entry.example }}</span>
      <a class="mtip-link" :href="link">Все обозначения →</a>
    </span>
  </span>
  <span v-else><slot /></span>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { withBase } from 'vitepress'
import { findNotation } from '../notation'

const props = defineProps<{
  /** id обозначения из notation.ts */
  t: string
}>()

const pinned = ref(false)
const pop = ref<HTMLElement | null>(null)
/** Сдвиг подсказки по горизонтали, чтобы она не вылезала за край экрана. */
const shift = ref(0)
const EDGE = 8

async function place() {
  shift.value = 0
  await nextTick()
  const el = pop.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const vw = document.documentElement.clientWidth
  if (r.left < EDGE) shift.value = EDGE - r.left
  else if (r.right > vw - EDGE) shift.value = vw - EDGE - r.right
}
const entry = computed(() => findNotation(props.t))
const link = computed(() => withBase(`/reference/notation#not-${props.t}`))
</script>

<style scoped>
.mtip {
  border-bottom: 1px dashed var(--vp-c-brand-1);
  cursor: help;
  position: relative;
}

.mtip:focus-visible {
  border-radius: 2px;
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.mtip-pop {
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  bottom: calc(100% + 10px);
  box-shadow: var(--vp-shadow-3);
  cursor: auto;
  display: none;
  flex-direction: column;
  font-size: 0.8rem;
  font-style: normal;
  font-weight: 400;
  gap: 0.3rem;
  left: 50%;
  line-height: 1.45;
  opacity: 0;
  padding: 0.65rem 0.8rem;
  pointer-events: none;
  position: absolute;
  text-align: left;
  transform: translate(calc(-50% + var(--mtip-shift, 0px)), 0);
  visibility: hidden;
  width: max-content;
  max-width: min(300px, 78vw);
  z-index: 60;
}

.mtip-pop::after {
  border: 7px solid transparent;
  border-top-color: var(--vp-c-bg);
  content: '';
  left: calc(50% - var(--mtip-shift, 0px));
  position: absolute;
  top: 100%;
  transform: translateX(-50%);
}

.mtip:hover .mtip-pop,
.mtip:focus .mtip-pop,
.mtip.pinned .mtip-pop {
  display: flex;
  opacity: 1;
  pointer-events: auto;
  visibility: visible;
}

.mtip-head {
  align-items: baseline;
  display: flex;
  gap: 0.5rem;
}

.mtip-symbol {
  color: var(--vp-c-brand-1);
  font-family: 'Georgia', 'Times New Roman', serif;
  font-size: 1.05rem;
  font-weight: 600;
}

.mtip-name {
  color: var(--vp-c-text-1);
  font-weight: 600;
}

.mtip-desc {
  color: var(--vp-c-text-2);
}

.mtip-example {
  background: var(--vp-c-bg-soft);
  border-radius: 4px;
  color: var(--vp-c-text-1);
  font-family: 'Georgia', 'Times New Roman', serif;
  padding: 0.2rem 0.45rem;
  width: fit-content;
}

.mtip-link {
  color: var(--vp-c-brand-1);
  font-size: 0.75rem;
  font-weight: 500;
  margin-top: 0.1rem;
}
</style>
