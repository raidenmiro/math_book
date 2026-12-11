<template>
  <div class="notation">
    <section v-for="group in notationGroups" :key="group.title" class="notation-group">
      <h2 class="notation-title">
        {{ group.title }}
      </h2>
      <table class="notation-table">
        <thead>
          <tr>
            <th class="col-sym">
              Символ
            </th>
            <th>Смысл</th>
            <th class="col-ex">
              Пример
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="entry in group.items" :id="'not-' + entry.id" :key="entry.id">
            <td class="sym">
              {{ entry.symbol }}
            </td>
            <td>
              <strong>{{ entry.name }}.</strong>
              {{ entry.description }}
            </td>
            <td class="ex">
              {{ entry.example }}
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  </div>
</template>

<script setup lang="ts">
import { notationGroups } from '../notation'
</script>

<style scoped>
.notation-title {
  border-top: 1px solid var(--vp-c-divider);
  font-size: 1.3rem;
  font-weight: 600;
  margin: 2.5rem 0 1rem;
  padding-top: 1.5rem;
}

.notation-group:first-child .notation-title {
  border-top: 0;
  margin-top: 1.5rem;
  padding-top: 0;
}

.notation-table {
  border-collapse: collapse;
  display: table;
  width: 100%;
}

.notation-table th,
.notation-table td {
  border: 1px solid var(--vp-c-divider);
  padding: 0.55rem 0.75rem;
  text-align: left;
  vertical-align: top;
}

.notation-table th {
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 0.85rem;
  font-weight: 600;
}

.col-sym {
  width: 6.5rem;
}

.col-ex {
  width: 15rem;
}

.sym {
  color: var(--vp-c-brand-1);
  font-family: 'Georgia', 'Times New Roman', serif;
  font-size: 1.15rem;
  font-weight: 600;
  white-space: nowrap;
}

.ex {
  color: var(--vp-c-text-2);
  font-family: 'Georgia', 'Times New Roman', serif;
  font-size: 0.92rem;
}

/* строка, на которую пришли по якорю из подсказки */
.notation-table tr:target td {
  background: var(--vp-c-brand-soft);
}

.notation-table tr:target {
  scroll-margin-top: 90px;
}

@media (max-width: 640px) {
  .col-ex,
  .ex {
    display: none;
  }
}
</style>
