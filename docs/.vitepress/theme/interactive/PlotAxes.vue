<template>
  <g class="ig-plot-axes">
    <line v-for="v in xt" :key="'gx' + v" class="ig-plot-grid" :x1="s.px(v)" :y1="s.py(s.y0)" :x2="s.px(v)" :y2="s.py(s.y1)" />
    <line v-for="v in yt" :key="'gy' + v" class="ig-plot-grid" :x1="s.px(s.x0)" :y1="s.py(v)" :x2="s.px(s.x1)" :y2="s.py(v)" />
    <line class="ig-plot-axis" :x1="s.px(s.x0)" :y1="axisY" :x2="s.px(s.x1)" :y2="axisY" />
    <line class="ig-plot-axis" :x1="axisX" :y1="s.py(s.y0)" :x2="axisX" :y2="s.py(s.y1)" />
    <text v-for="v in xt" :key="'tx' + v" class="ig-plot-tick" :x="s.px(v)" :y="s.py(s.y0) + 13" text-anchor="middle">{{ num(v) }}</text>
    <text v-for="v in yt" :key="'ty' + v" class="ig-plot-tick" :x="s.px(s.x0) - 5" :y="s.py(v) + 3" text-anchor="end">{{ num(v) }}</text>
    <text v-if="xName" class="ig-plot-name" :x="s.px(s.x1)" :y="s.py(s.y0) + 25" text-anchor="end">{{ xName }}</text>
    <text v-if="yName" class="ig-plot-name ig-halo" :x="s.px(s.x0) + 5" :y="s.py(s.y1) + 11">{{ yName }}</text>
  </g>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ticks, type Scale } from './calc'

const props = defineProps<{
  s: Scale
  xName?: string
  yName?: string
  xCount?: number
  yCount?: number
}>()

const xt = computed(() => ticks(props.s.x0, props.s.x1, props.xCount ?? 6))
const yt = computed(() => ticks(props.s.y0, props.s.y1, props.yCount ?? 5))
// оси проходят через ноль, если он виден, иначе — по краю полотна
const axisY = computed(() => props.s.py(props.s.y0 <= 0 && props.s.y1 >= 0 ? 0 : props.s.y0))
const axisX = computed(() => props.s.px(props.s.x0 <= 0 && props.s.x1 >= 0 ? 0 : props.s.x0))
const num = (v: number) => Number(v.toFixed(4)).toString().replace('-', '−')
</script>
