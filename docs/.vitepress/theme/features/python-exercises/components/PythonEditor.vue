<template>
  <div class="python-editor-shell" :class="{ 'is-disabled': disabled }">
    <div class="editor-header">
      <span class="editor-filename">{{ filename ?? 'solution.py' }}</span>
      <span class="editor-language">Python 3 · NumPy</span>
    </div>
    <div ref="editorElement" class="python-editor" :style="height ? { height } : undefined" aria-label="Редактор решения на Python"></div>
    <div v-if="loading" class="editor-loading" role="status">Загружаем редактор…</div>
    <div v-if="loadError" class="editor-error" role="alert">{{ loadError }}</div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import type * as Monaco from 'monaco-editor/esm/vs/editor/editor.api'

const props = defineProps<{ modelValue: string; disabled?: boolean; filename?: string; height?: string; noWrap?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const editorElement = ref<HTMLElement>()
const loading = ref(true)
const loadError = ref('')
let editor: Monaco.editor.IStandaloneCodeEditor | undefined
let monaco: typeof Monaco | undefined
let resizeObserver: ResizeObserver | undefined
let themeObserver: MutationObserver | undefined
let applyingExternalValue = false

onMounted(async () => {
  try {
    ;(globalThis as typeof globalThis & { MonacoEnvironment: { getWorker(): Worker } }).MonacoEnvironment = {
      getWorker: () => new EditorWorker(),
    }
    monaco = await import('monaco-editor/esm/vs/editor/editor.api')
    await import('monaco-editor/esm/vs/basic-languages/python/python.contribution')
    if (!editorElement.value) return
    editor = monaco.editor.create(editorElement.value, {
      value: props.modelValue,
      language: 'python',
      theme: currentTheme(),
      automaticLayout: false,
      minimap: { enabled: false },
      wordWrap: props.noWrap ? 'off' : 'on',
      wrappingIndent: 'same',
      fontSize: 14,
      lineHeight: 22,
      tabSize: 4,
      insertSpaces: true,
      scrollBeyondLastLine: false,
      padding: { top: 12, bottom: 12 },
      readOnly: props.disabled,
      ariaLabel: 'Редактор решения на Python',
    })
    editor.onDidChangeModelContent(() => {
      if (!applyingExternalValue) emit('update:modelValue', editor?.getValue() ?? '')
    })
    resizeObserver = new ResizeObserver(() => editor?.layout())
    resizeObserver.observe(editorElement.value)
    themeObserver = new MutationObserver(() => monaco?.editor.setTheme(currentTheme()))
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Не удалось загрузить Monaco Editor.'
  } finally {
    loading.value = false
  }
})

watch(() => props.modelValue, (value) => {
  if (!editor || editor.getValue() === value) return
  applyingExternalValue = true
  editor.setValue(value)
  applyingExternalValue = false
})

watch(() => props.disabled, (disabled) => editor?.updateOptions({ readOnly: disabled }))

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  themeObserver?.disconnect()
  editor?.dispose()
})

function currentTheme(): 'vs' | 'vs-dark' {
  return document.documentElement.classList.contains('dark') ? 'vs-dark' : 'vs'
}
</script>

<style scoped>
.python-editor-shell {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg);
}

.python-editor-shell:focus-within {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 2px var(--vp-c-brand-soft);
}

.editor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.55rem 0.9rem;
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 0.8rem;
  font-weight: 600;
}

.editor-filename {
  font-family: var(--vp-font-family-mono);
}

.editor-language {
  color: var(--vp-c-text-3);
  font-family: var(--vp-font-family-mono);
  font-weight: 400;
  font-size: 0.75rem;
}

.python-editor {
  width: 100%;
  height: clamp(320px, 48vh, 520px);
}

.editor-loading,
.editor-error {
  position: absolute;
  inset: 2.4rem 0 0;
  display: grid;
  place-items: center;
  padding: 1rem;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  text-align: center;
}

.editor-error {
  color: var(--vp-c-danger-1);
}

.is-disabled {
  opacity: 0.78;
}

@media (max-width: 640px) {
  .python-editor {
    height: 360px;
  }
}
</style>
