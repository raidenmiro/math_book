<template>
  <figure class="angle-illus">
    <svg class="angle-svg" :viewBox="`0 0 ${W} ${H}`" :aria-label="`Угол ${angle}°`">

      <!-- Ray 1: horizontal, from B toward A -->
      <line :x1="vx" :y1="vy" :x2="vx + rayLen" :y2="vy" class="ray" />
      <polygon :points="arrow1pts" class="arrowhead" />

      <!-- Ray 2: from B toward C at `angle` degrees -->
      <line :x1="vx" :y1="vy" :x2="r2x" :y2="r2y" class="ray" />
      <polygon :points="arrow2pts" class="arrowhead" />

      <!-- Angle arc -->
      <path :d="arcPath" class="arc" />

      <!-- α label at midangle -->
      <text :x="alphaX" :y="alphaY" class="alpha-lbl">α</text>

      <!-- Angle value next to α -->
      <text :x="alphaX + 16" :y="alphaY" class="angle-val">= {{ angle }}°</text>

      <!-- Vertex dot and label B -->
      <circle :cx="vx" :cy="vy" r="5" class="vertex-dot" />
      <text :x="vx - 10" :y="vy + 20" class="point-lbl">B</text>
      <text :x="vx - 10" :y="vy + 34" class="desc-lbl">вершина</text>

      <!-- Endpoint A label -->
      <text :x="vx + rayLen + 6" :y="vy + 5" class="point-lbl">A</text>

      <!-- Endpoint C label -->
      <text :x="r2x + 6" :y="r2y + 4" class="point-lbl">C</text>

      <!-- Side BA label (below midpoint of ray 1) -->
      <text :x="vx + rayLen / 2" :y="vy + 20" class="desc-lbl" text-anchor="middle">сторона BA</text>

      <!-- Side BC label (alongside midpoint of ray 2) -->
      <text
        :x="(vx + r2x) / 2 + side2OffX"
        :y="(vy + r2y) / 2 + side2OffY"
        class="desc-lbl"
        text-anchor="middle"
      >сторона BC</text>
    </svg>

    <figcaption v-if="label" class="caption">{{ label }}</figcaption>
  </figure>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  angle?: number
  label?: string
}>(), {
  angle: 55,
})

const W = 360
const H = 210
const vx = 70
const vy = 168
const rayLen = 190
const arcR = 58

const rad = computed(() => props.angle * Math.PI / 180)

// Ray 2 endpoint
const r2x = computed(() => vx + rayLen * Math.cos(rad.value))
const r2y = computed(() => vy - rayLen * Math.sin(rad.value))

// Arrow on ray 1 (horizontal)
const arrow1pts = `${vx + rayLen},${vy} ${vx + rayLen - 14},${vy - 6} ${vx + rayLen - 14},${vy + 6}`

// Arrow on ray 2
const arrow2pts = computed(() => {
  const dx = r2x.value - vx
  const dy = r2y.value - vy
  const len = Math.sqrt(dx * dx + dy * dy)
  const ux = dx / len
  const uy = dy / len
  const px = -uy
  const py = ux
  const ex = r2x.value
  const ey = r2y.value
  const bx = ex - 14 * ux
  const by = ey - 14 * uy
  return `${ex},${ey} ${bx + 6 * px},${by + 6 * py} ${bx - 6 * px},${by - 6 * py}`
})

// Arc from 0° to angle (counterclockwise = upward visually)
const arcPath = computed(() => {
  const sx = vx + arcR
  const sy = vy
  const ex = vx + arcR * Math.cos(rad.value)
  const ey = vy - arcR * Math.sin(rad.value)
  const la = props.angle > 180 ? 1 : 0
  return `M ${sx} ${sy} A ${arcR} ${arcR} 0 ${la} 0 ${ex} ${ey}`
})

// α label at midangle, just outside the arc
const alphaX = computed(() => vx + (arcR + 14) * Math.cos(rad.value / 2))
const alphaY = computed(() => vy - (arcR + 14) * Math.sin(rad.value / 2) + 7)

// Offset for "сторона BC" label so it doesn't overlap the ray
const side2OffX = computed(() => -Math.sin(rad.value) * 20)
const side2OffY = computed(() => -Math.cos(rad.value) * 20 + 5)
</script>

<style scoped>
.angle-illus {
  margin: 1.5rem 0;
}

.angle-svg {
  width: 100%;
  max-width: 360px;
  height: auto;
  display: block;
}

.ray {
  stroke: var(--vp-c-brand-1);
  stroke-width: 2.5;
  stroke-linecap: round;
}

.arrowhead {
  fill: var(--vp-c-brand-1);
}

.arc {
  fill: none;
  stroke: var(--vp-c-warning-1);
  stroke-width: 2.5;
  stroke-linecap: round;
}

.alpha-lbl {
  fill: var(--vp-c-warning-1);
  font-size: 20px;
  font-style: italic;
  font-family: Georgia, 'Times New Roman', serif;
}

.angle-val {
  fill: var(--vp-c-warning-1);
  font-size: 13px;
}

.vertex-dot {
  fill: var(--vp-c-brand-1);
}

.point-lbl {
  fill: var(--vp-c-brand-1);
  font-size: 15px;
  font-weight: 700;
  font-style: italic;
  font-family: Georgia, 'Times New Roman', serif;
}

.desc-lbl {
  fill: var(--vp-c-text-2);
  font-size: 12px;
}

.caption {
  color: var(--vp-c-text-2);
  font-size: 0.9rem;
  font-style: italic;
  margin-top: 0.5rem;
}
</style>
