<template>
  <figure class="ig-figure fp-wrap">
    <figcaption v-if="label" class="ig-caption">
      {{ label }}
    </figcaption>
    <div class="fp-box">
      <div ref="container" class="fp-container" />
    </div>
  </figure>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps<{
  fn: string
  xRange?: string  // JSON array string: "[-5, 5]"
  yRange?: string
  label?: string
  width?: number
  height?: number
}>()

const container = ref<HTMLElement | null>(null)

let plot: ((width: number) => void) | null = null
let observer: ResizeObserver | null = null
let renderedWidth = 0
let resizeTimer: ReturnType<typeof setTimeout> | undefined

onMounted(async () => {
  if (!container.value) return
  const functionPlot = (await import('function-plot')).default
  const xDomain = props.xRange ? JSON.parse(props.xRange) : [-5, 5]
  const yDomain = props.yRange ? JSON.parse(props.yRange) : undefined

  plot = (width: number) => {
    if (!container.value) return
    container.value.innerHTML = ''
    functionPlot({
      target: container.value,
      width: props.width ?? (width || 600),
      height: props.height ?? 300,
      grid: true,
      data: [{ fn: props.fn, graphType: 'polyline' }],
      xAxis: { domain: xDomain },
      ...(yDomain ? { yAxis: { domain: yDomain } } : {}),
    })
    renderedWidth = width
  }

  plot(container.value.clientWidth)

  // перерисовка при изменении ширины колонки (ресайз окна, сворачивание сайдбара)
  observer = new ResizeObserver((entries) => {
    const w = Math.round(entries[0].contentRect.width)
    if (!w || Math.abs(w - renderedWidth) < 2) return
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(() => plot?.(w), 150)
  })
  observer.observe(container.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  clearTimeout(resizeTimer)
})
</script>

<style scoped>
.fp-box {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  padding: 0.5rem 0.25rem 0.25rem;
}

.fp-container {
  min-height: 300px;
  overflow-x: auto;
  /* d3 рисует оси через currentColor — этого достаточно для тёмной темы */
  color: var(--vp-c-text-2);
}

/* подстраховка: явные цвета для текста и линий осей function-plot */
.fp-container :deep(.function-plot text) {
  fill: var(--vp-c-text-2);
}

.fp-container :deep(.function-plot .domain) {
  stroke: var(--vp-c-text-3);
}

.fp-container :deep(.function-plot .tick line) {
  stroke: var(--vp-c-divider);
  opacity: 0.7;
}

.fp-container :deep(.function-plot .origin) {
  stroke: var(--vp-c-text-3);
}
</style>
