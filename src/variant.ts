import { normalizeGreekWord, encodeBase64Unicode } from './words'

export const title = 'Griekse Wordle'
export const mark = 'ΛΟΓΟΣ'
export const language = 'grc'
export const dictionary = 'greek'
export const host = 'griekswordle.netlify.app'
export const normalize = normalizeGreekWord
export const encode = encodeBase64Unicode
export const alphabet = /^[Α-ΡΣ-Ω]$/
export const hint = 'Gebruik een Grieks toetsenbord of de toetsen op het scherm. Accenten tellen niet mee.'
export const shortGuess = 'Vul alle vijf letters in.'
export const unknown = 'Dit woord staat niet in de woordenlijst.'
export const victory = 'Gewonnen!'
