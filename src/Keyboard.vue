<script setup lang="ts">
import { LetterState, describe } from './types'

defineProps<{
  letterStates: Record<string, LetterState>
}>()

const emit = defineEmits<{
  (e: 'key', key: string): void
}>()

function press(event: MouseEvent, key: string) {
  // Pointer users can submit with physical Enter. Keep focus for Tab users.
  if (event.detail > 0 && document.activeElement instanceof HTMLElement) {
    document.activeElement.blur()
  }
  emit('key', key)
}

const rows = [
  'αβγδεζηθ'.toUpperCase().split(''),
  'ικλμνξοπ'.toUpperCase().split(''),
  ['Enter', ...'ρστυφχψω'.toUpperCase().split(''), 'Backspace']
]
</script>

<template>
  <div id="keyboard">
    <div class="row" v-for="(row, i) in rows" :key="i">
      <div class="spacer" v-if="i === 1"></div>
      <button
        v-for="key in row"
        :key="key"
        :class="[key.length > 1 && 'big', letterStates[key]]"
        :aria-label="
          key === 'Enter'
            ? 'Invoeren'
            : key === 'Backspace'
              ? 'Letter verwijderen'
              : describe(key, letterStates[key])
        "
        type="button"
        @click="press($event, key)"
      >
        <template v-if="key === 'Enter'">
          <span class="key-label--enter">Enter</span>
          <span class="key-label--enter-icon" aria-hidden="true">↵</span>
        </template>
        <span v-else-if="key !== 'Backspace'">{{ key.toUpperCase() }}</span>
        <svg
          v-else
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
          height="24"
          viewBox="0 0 24 24"
          width="19"
        >
          <path
            fill="currentColor"
            d="M22 3H7c-.69 0-1.23.35-1.59.88L0 12l5.41 8.11c.36.53.9.89 1.59.89h15c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H7.07L2.4 12l4.66-7H22v14zm-11.59-2L14 13.41 17.59 17 19 15.59 15.41 12 19 8.41 17.59 7 14 10.59 10.41 7 9 8.41 12.59 12 9 15.59z"
          ></path>
        </svg>
      </button>
    </div>
  </div>
</template>
