<template>
  <svg class="ig-scale" viewBox="0 0 240 44" :aria-label="`Шкала: ${label}`">
    <line class="ig-scale-track" x1="10" y1="16" x2="230" y2="16" />
    <line class="ig-scale-zero" x1="120" y1="8" x2="120" y2="24" />
    <rect class="ig-scale-fill" :class="tone" :x="Math.min(120, pos)" y="13" :width="Math.abs(pos - 120)" height="6" rx="3" />
    <circle class="ig-scale-dot" :class="tone" :cx="pos" cy="16" r="5" />
    <text class="ig-scale-txt" x="10" y="40">{{ neg }}</text>
    <text class="ig-scale-txt" x="120" y="40" text-anchor="middle">0</text>
    <text class="ig-scale-txt" x="230" y="40" text-anchor="end">{{ pos2 }}</text>
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { clamp } from './plane'

const props = withDefaults(defineProps<{
  value: number
  max?: number
  neg?: string
  pos2?: string
  label?: string
}>(), { max: 20, neg: 'против', pos2: 'согласны', label: '' })

const pos = computed(() => 120 + clamp(props.value / props.max, -1, 1) * 110)
const tone = computed(() => (Math.abs(props.value) < 1e-9 ? 'is-zero' : props.value > 0 ? 'is-pos' : 'is-neg'))
</script>
