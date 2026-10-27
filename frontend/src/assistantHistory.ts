import type { AssistantMessage } from './api/assistant'

export type AssistantTurn = {
  id: string
  question: string
  file: string | null
  reply: string
  status: 'pending' | 'success' | 'error'
}

// Keep whole exchanges and exact text. Older visible turns remain in the panel.
export function buildAssistantHistory(turns: AssistantTurn[]): AssistantMessage[] {
  const pairs: AssistantMessage[][] = []
  let characters = 0
  for (const turn of turns.filter((item) => item.status === 'success').slice(-6).reverse()) {
    const question = turn.file ? `[Previously shared saved file: ${turn.file}]\n${turn.question}` : turn.question
    const size = question.length + turn.reply.length
    if (characters + size > 24_000) break
    pairs.unshift([{ role: 'user', content: question }, { role: 'assistant', content: turn.reply }])
    characters += size
  }
  return pairs.flat()
}
