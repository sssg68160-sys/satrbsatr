/** Build a cloze item by blanking the first keyword found in the sentence. */
export function makeCloze(sentence: string, keywords: string[]): { text: string; answer: string } | null {
  for (const k of keywords) {
    const re = new RegExp(`\\b${k.replace(/[.*+?^${'{}'}()|[\]\\]/g, '\\$&')}\\b`, 'i')
    const m = sentence.match(re)
    if (m) return { text: sentence.replace(re, '_____'), answer: m[0] }
  }
  return null
}
export function checkCloze(input: string, answer: string): boolean {
  return input.trim().toLowerCase() === answer.trim().toLowerCase()
}
