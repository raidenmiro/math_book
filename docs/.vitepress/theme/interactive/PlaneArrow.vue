<template>
  <g class="ig-arrow" :class="[`ig-c-${color}`, { 'is-faded': faded, 'is-dashed': dashed }]">
    <line
      :x1="a.x" :y1="a.y" :x2="shaft.x" :y2="shaft.y"
      :stroke-width="width"
    />
    <polygon :points="head" />
    <text
      v-if="label"
      class="ig-arrow-label"
      :x="lab.x" :y="lab.y"
      text-anchor="middle"
    >
      {{ label }}
    </text>
  </g>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { arrowHead, arrowShaft, sideLabel, toScreen, type Vec } from './plane'

const props = withDefaults(defineProps<{
  to: Vec
  from?: Vec
  color?: 'brand' | 'green' | 'indigo' | 'warning' | 'red' | 'muted'
  label?: string
  width?: number
  dashed?: boolean
  faded?: boolean
}>(), {
  from: () => ({ x: 0, y: 0 }),
  color: 'brand',
  width: 2.5,
})

const a = computed(() => toScreen(props.from))
const b = computed(() => toScreen(props.to))
const shaft = computed(() => arrowShaft(a.value, b.value, 7))
const head = computed(() => arrowHead(a.value, b.value, 11, 4.5))
const lab = computed(() => sideLabel(a.value, b.value))
</script>
