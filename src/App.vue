<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { loadWordsFromUrl, setWordList } from './words'
import Game from './Game.vue'
import { mark, title, language } from './variant'

const launching = ref(!document.hidden)
const leaving = ref(false)
let timer: number

function skip(event?: Event) {
  if (event?.cancelable) event.preventDefault()
  launching.value = false
  cleanup()
}

function cleanup() {
  clearTimeout(timer)
  window.removeEventListener('keydown', skip, true)
  window.removeEventListener('pointerdown', skip, true)
  window.removeEventListener('drop', skip, true)
  window.removeEventListener('dragover', allowDrop)
  document.removeEventListener('visibilitychange', hide)
}

function allowDrop(event: Event) { event.preventDefault() }
function hide() { if (document.hidden) skip() }

if (launching.value) {
  window.addEventListener('keydown', skip, true)
  window.addEventListener('pointerdown', skip, true)
  window.addEventListener('drop', skip, true)
  window.addEventListener('dragover', allowDrop)
  document.addEventListener('visibilitychange', hide)
  timer = window.setTimeout(() => {
    leaving.value = true
    timer = window.setTimeout(skip, 240)
  }, 1100)
}
onUnmounted(cleanup)

const loading = ref(true)
const failed = ref(false)

async function load() {
  loading.value = true
  failed.value = false
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 8000)
  try {
    const url = import.meta.env.VITE_WORD_LIST_URL ?? '/words.js'
    if (url) setWordList(await loadWordsFromUrl(url, controller.signal))
  } catch {
    failed.value = true
  } finally {
    clearTimeout(timeout)
    loading.value = false
  }
}
load()
</script>

<template>
  <div v-if="launching" class="aik-launch" :class="{ 'is-leaving': leaving }">
    <div class="aik-launch__content">
      <div class="aik-launch__mark" :lang="language" aria-hidden="true">
        <span v-for="(letter, i) in mark" :key="i" :style="{ '--i': i }"><b>{{ letter }}</b></span>
      </div>
      <p class="aik-launch__title">{{ title }}</p>
    </div>
  </div>
  <div :inert="launching ? '' : undefined">
    <div v-if="loading" class="wait" role="status">
      <p class="aik-loader__line">Woordenlijst laden<span aria-hidden="true" class="aik-loader__dots"><i/><i/><i/></span></p>
      <div class="aik-skeleton" aria-busy="true"></div>
    </div>
    <div v-else-if="failed" class="wait">
      <p role="alert">De woordenlijst kon niet laden. Je kunt met de korte basislijst spelen.</p>
      <button class="primary" @click="load">Opnieuw proberen</button>
      <button @click="failed = false">Gebruik de basislijst</button>
    </div>
    <Game v-else />
  </div>
</template>
