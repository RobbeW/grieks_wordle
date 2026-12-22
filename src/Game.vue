<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, reactive } from 'vue'
import { allWords, getWordOfTheDay } from './words'
import { describe, feedback, LetterState } from './types'
import { alphabet, dictionary, encode, hint, host, language, mark, normalize, shortGuess, title, unknown, victory, wrongKey } from './variant'
import Keyboard from './Keyboard.vue'

const examples = [LetterState.CORRECT, LetterState.PRESENT, LetterState.ABSENT]
const answer = getWordOfTheDay()
const board = reactive(Array.from({ length: 6 }, () =>
  Array.from({ length: 5 }, () => ({ letter: '', state: LetterState.INITIAL as LetterState }))
))
const letterStates = reactive<Record<string, LetterState>>({})
const index = ref(0)
const row = computed(() => board[index.value])
const finished = ref(false)
const won = ref(false)
// Lead text is in the puzzle's language, text is Dutch.
const message = ref<{ lead: string, text: string } | null>(null)
const announcement = ref('')
const playArea = ref<HTMLElement>()
const result = ref<HTMLElement>()
const help = ref<HTMLDialogElement>()
const custom = ref<HTMLDialogElement>()
const word = ref('')
const wordInput = ref<HTMLInputElement>()
const link = ref('')
const notice = ref('')
const wordError = ref('')
const lookup = computed(() =>
  'https://www.perseus.tufts.edu/hopper/morph?l=' + encodeURIComponent(answer.toLowerCase()) + '&la=' + dictionary
)

function handleKeyboard(event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey ||
      event.repeat || custom.value?.open || help.value?.open || finished.value) return
  const target = event.target
  if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select'))) return
  if (event.key === 'Enter' && target instanceof Element && target.closest('button, a')) return
  if (event.key === 'Enter' || event.key === 'Backspace' || alphabet.test(normalize(event.key))) {
    event.preventDefault()
    // After using a dialog, typing resumes play and Enter submits the row.
    if (target instanceof Element && target.closest('button, a')) {
      playArea.value?.focus({ preventScroll: true })
    }
    onKey(event.key)
  } else if (/^\p{L}$/u.test(event.key)) {
    message.value = wrongKey
  }
}
window.addEventListener('keydown', handleKeyboard)
onUnmounted(() => window.removeEventListener('keydown', handleKeyboard))

function onKey(key: string) {
  if (finished.value || help.value?.open || custom.value?.open) return
  message.value = null
  if (key === 'Enter') return submit()
  const tile = key === 'Backspace'
    ? [...row.value].reverse().find(t => t.letter)
    : row.value.find(t => !t.letter)
  if (tile) tile.letter = key === 'Backspace' ? '' : normalize(key)
}

function submit() {
  const currentRow = row.value
  const guess = currentRow.map(tile => tile.letter).join('')
  if (guess.length !== 5) {
    message.value = shortGuess
    return
  }
  if (guess !== answer && !allWords.includes(guess)) {
    message.value = unknown
    return
  }

  const letterCounts = new Map<string, number>()
  answer.split('').forEach((letter) => {
    letterCounts.set(letter, (letterCounts.get(letter) ?? 0) + 1)
  })

  const stateRank: Record<LetterState, number> = {
    [LetterState.INITIAL]: 0,
    [LetterState.ABSENT]: 1,
    [LetterState.PRESENT]: 2,
    [LetterState.CORRECT]: 3
  }

  const setLetterState = (letter: string, state: LetterState) => {
    const current = letterStates[letter] ?? LetterState.INITIAL
    if (stateRank[state] > stateRank[current]) {
      letterStates[letter] = state
    }
  }

  // Eerste pass: markeer correcte letters
  currentRow.forEach((tile, i) => {
    if (answer[i] === tile.letter) {
      tile.state = LetterState.CORRECT
      setLetterState(tile.letter, LetterState.CORRECT)
      letterCounts.set(tile.letter, (letterCounts.get(tile.letter) ?? 0) - 1)
    }
  })

  // Tweede pass: markeer aanwezige letters
  currentRow.forEach((tile) => {
    if (
      tile.state !== LetterState.CORRECT &&
      (letterCounts.get(tile.letter) ?? 0) > 0
    ) {
      tile.state = LetterState.PRESENT
      setLetterState(tile.letter, LetterState.PRESENT)
      letterCounts.set(tile.letter, (letterCounts.get(tile.letter) ?? 0) - 1)
    }
  })

  // Derde pass: markeer afwezige letters
  currentRow.forEach((tile) => {
    if (!tile.state) {
      tile.state = LetterState.ABSENT
      setLetterState(tile.letter, LetterState.ABSENT)
    }
  })

  announcement.value = currentRow.map(t => describe(t.letter, t.state)).join('. ')
  won.value = guess === answer
  finished.value = won.value || index.value === board.length - 1
  if (finished.value) {
    // The keyboard disappears, so move focus to what replaces it.
    nextTick(() => result.value?.focus({ preventScroll: true }))
  } else index.value++
}

function generate() {
  const value = normalize(word.value.trim())
  if (value.length !== 5 || ![...value].every(c => alphabet.test(c))) {
    wordError.value = 'Gebruik precies vijf letters.'
    wordInput.value?.focus()
    return
  }
  link.value = 'https://' + host + '/?' + encode(value)
  notice.value = 'Je link is klaar.'
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    notice.value = 'Gekopieerd naar het klembord.'
  } catch {
    notice.value = 'Kopiëren lukt niet. Selecteer de tekst en kopieer zelf.'
    if (!custom.value?.open) manual.value = text
  }
}

const manual = ref('')
function share() {
  const icons = { correct: '🟪', present: '🟨', absent: '⬛', 0: '' }
  const grid = board.slice(0, index.value + 1)
    .map(r => r.map(t => icons[t.state]).join('')).join('\n')
  copy(title + ' ' + (won.value ? index.value + 1 : 'X') + '/6\n\n' + grid + '\nhttps://' + host)
}
</script>

<template>
  <header>
    <div class="bar">
      <h1><span class="logo" aria-hidden="true">{{ mark[0] }}</span>{{ title }}</h1>
      <button class="create" @click="notice = ''; custom?.showModal()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Eigen woord
      </button>
      <button class="help" aria-label="Help" @click="help?.showModal()">?</button>
    </div>
  </header>
  <main ref="playArea" tabindex="-1">
    <div class="status" role="status" :class="{ error: message }">
      <span v-if="message"><template v-if="message.lead"><span :lang="language">{{ message.lead }}</span> · </template>{{ message.text }}</span>
      <template v-else-if="finished"><span v-if="won"><template v-if="victory.lead"><span :lang="language">{{ victory.lead }}</span>{{ ' ' }}</template>{{ victory.text }}</span><template v-else>Het juiste woord</template> <strong :lang="language">{{ answer.toUpperCase() }}</strong></template>
      <template v-else>Raad het woord in zes pogingen</template>
    </div>
    <div class="board" role="group" aria-label="Speelbord">
      <div v-for="(line, r) in board" :key="r" class="row" :class="{ active: r === index && !finished }"
           role="group" :aria-label="'Poging ' + (r + 1)">
        <span v-for="(tile, c) in line" :key="c" class="tile" role="img"
              :aria-label="tile.letter ? describe(tile.letter, tile.state) : 'Leeg'"
              :class="[tile.state || '', { cursor: r === index && c === line.findIndex(t => !t.letter) }]">
          <b :lang="language">{{ tile.letter.toUpperCase() }}</b>
        </span>
      </div>
    </div>
    <span class="sr" aria-live="polite">{{ announcement }}</span>
    <Keyboard v-if="!finished" :letter-states="letterStates" @key="onKey" />
    <section v-else ref="result" class="result" tabindex="-1" aria-label="Resultaat">
      <p>{{ won ? 'Geraden in ' + (index + 1) + ' van 6 pogingen' : 'Geen pogingen meer' }}</p>
      <div class="actions">
        <button class="primary" @click="share">Deel resultaat</button>
        <a class="button" :href="lookup" target="_blank" rel="noopener noreferrer">Zoek op in Perseus ↗</a>
      </div>
      <p role="status">{{ notice }}</p>
      <textarea v-if="manual" readonly aria-label="Resultaat" :value="manual"></textarea>
    </section>
  </main>

  <dialog ref="help" aria-labelledby="helpTitle">
    <div class="heading">
      <h2 id="helpTitle">Zo speel je</h2>
      <button aria-label="Sluiten" autofocus @click="help?.close()">×</button>
    </div>
    <p>Raad het woord van vijf letters in zes pogingen. Druk op Enter om je poging te controleren.</p>
    <ul>
      <li v-for="(state, i) in examples" :key="state">
        <span class="tile" :class="state" aria-hidden="true">{{ mark[i] }}</span>
        {{ feedback[state] }}
      </li>
    </ul>
    <p>{{ hint }}</p>
    <p>Met <b>Eigen woord</b> maak je een puzzel voor iemand anders. Na afloop kun je het antwoord opzoeken in Perseus.</p>
    <a class="contact" href="https://www.robbewulgaert.be" target="_blank" rel="noopener noreferrer">Vragen of opmerkingen? ↗</a>
  </dialog>

  <dialog ref="custom" aria-labelledby="customTitle" @close="notice = ''; wordError = ''">
    <div class="heading">
      <h2 id="customTitle">Eigen woord</h2>
      <button aria-label="Sluiten" @click="custom?.close()">×</button>
    </div>
    <form @submit.prevent="generate">
      <label for="word">Kies een woord van vijf letters</label>
      <input id="word" ref="wordInput" v-model="word" autofocus autocomplete="off" :spellcheck="false"
             :aria-invalid="wordError ? 'true' : undefined" aria-describedby="wordError wordHint"
             @input="link = ''; notice = ''; wordError = ''" />
      <p id="wordError" class="error" role="alert">{{ wordError }}</p>
      <p id="wordHint">{{ hint }}</p>
      <input v-if="link" readonly aria-label="Deellink" :value="link" />
      <div class="actions">
        <button class="primary">Maak link</button>
        <button type="button" :disabled="!link" @click="copy(link)">Kopieer link</button>
      </div>
      <p role="status">{{ notice }}</p>
    </form>
  </dialog>
</template>
