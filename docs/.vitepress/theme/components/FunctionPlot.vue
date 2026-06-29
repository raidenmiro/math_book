<template>
  <div class="fp-wrap">
    <p v-if="label" class="fp-label">{{ label }}</p>
    <div ref="container" class="fp-container" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

const props = defineProps<{
  fn: string
  xRange?: string  // JSON array string: "[-5, 5]"
  yRange?: string
  label?: string
  width?: number
  height?: number
}>()

const container = ref<HTMLElement | null>(null)

onMounted(async () => {
  if (!container.value) return
  const functionPlot = (await import('function-plot')).default
  const xDomain = props.xRange ? JSON.parse(props.xRange) : [-5, 5]
  const yDomain = props.yRange ? JSON.parse(props.yRange) : undefined

  functionPlot({
    target: container.value,
    width: props.width ?? (container.value.clientWidth || 600),
    height: props.height ?? 300,
    grid: true,
    data: [{ fn: props.fn, graphType: 'polyline' }],
    xAxis: { domain: xDomain },
    ...(yDomain ? { yAxis: { domain: yDomain } } : {}),
  })
})
</script>

<style scoped>
.fp-wrap {
  margin: 1.75rem 0;
}
.fp-label {
  font-size: 0.9rem;
  color: var(--vp-c-text-2);
  margin-bottom: 0.5rem;
  font-style: italic;
}
.fp-container {
  min-height: 300px;
  overflow-x: auto;
}
</style>
