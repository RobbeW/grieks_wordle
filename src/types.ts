export const enum LetterState {
  INITIAL = 0,
  CORRECT = 'correct',
  PRESENT = 'present',
  ABSENT = 'absent'
}

export const feedback = {
  [LetterState.INITIAL]: '',
  [LetterState.CORRECT]: 'juiste plaats',
  [LetterState.PRESENT]: 'andere plaats',
  [LetterState.ABSENT]: 'komt niet voor'
}

export function describe(letter: string, state?: LetterState) {
  return state ? letter.toUpperCase() + ', ' + feedback[state] : letter.toUpperCase()
}
