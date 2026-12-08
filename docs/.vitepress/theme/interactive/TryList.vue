<template>
  <div class="ig-try">
    <p class="ig-try-head">
      Попробуй
    </p>
    <ol>
      <li v-for="t in tries.items" :key="t.id" :class="{ done: tries.done[t.id] }">
        <span class="ig-try-mark" aria-hidden="true" />
        <span v-html="t.text" />
        <span v-if="tries.done[t.id]" class="sr-only"> — сделано</span>
      </li>
    </ol>
  </div>
</template>

<script setup lang="ts">
import type { TriesState } from './tries'

defineProps<{ tries: TriesState }>()
</script>
