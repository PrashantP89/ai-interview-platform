import {apiRequest} from './client'

export type AssistantMessage = {
  role: 'user' | 'assistant'
  content: string
}

export type AskAssistantRequest = {
  message: string
  filePath: string|null
  history?: AssistantMessage[]
}

export type AskAssistantResponse = {
  reply: string
}

export function askAssistant(attemptId: string, request: AskAssistantRequest, signal?: AbortSignal): 
Promise<AskAssistantResponse>{
    return apiRequest<AskAssistantResponse>(
        `/api/attempts/${encodeURIComponent(attemptId)}/assistant`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(request),
            signal,
        },
    )
}