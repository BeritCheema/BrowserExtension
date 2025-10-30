/// <reference types="chrome" /> 
// this make the types available in dev mode'
import type { msg } from '../popup/ChatUIComponent/MessageBubble'
export const MESSAGES_KEY = 'messages'
export const MSG_CHANNEL = "chat-channel"


export function pushMessages(messages: msg[]): void {
  chrome.storage.session.get(MESSAGES_KEY, (result) => {
    chrome.storage.session.set({[MESSAGES_KEY]: (result[MESSAGES_KEY] ?? []).concat(messages) })
  })
}

export function getMessages(): Promise<msg[]> {
  return new Promise((resolve) => {
    chrome.storage.session.get(MESSAGES_KEY, (result) => {
      resolve(result[MESSAGES_KEY] ?? [])
    })
  })
}

export function clearMessages(): void {
  chrome.storage.session.set({ MESSAGES_KEY: [] })
}