<template>
  <g class="ig-target" :class="{ 'is-hit': hit }" :transform="`translate(${p.x} ${p.y})`">
    <circle class="ig-target-ring" r="15" />
    <circle class="ig-target-core" r="4" />
    <text v-if="label" class="ig-target-label ig-halo" y="-22" text-anchor="middle">
      {{ label }}
    </text>
  </g>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { toScreen, type Vec } from './plane'

const props = defineProps<{ at: Vec; hit?: boolean; label?: string }>()
const p = computed(() => toScreen(props.at))
</script>
