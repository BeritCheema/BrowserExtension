/// <reference types="chrome" /> 
// this make the types available in dev mode
import { MESSAGES_KEY, pushMessages } from '../utils/storage'
import { type msg } from '../content/ChatUIComponent/MessageBubble'

export const MSG_CHANNEL = "chat-channel"

console.log("Service worker online");

// listens to changes in the messages in the storage
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local' && changes[MESSAGES_KEY]) {
        console.log(changes[MESSAGES_KEY].newValue)
    }
})

export function sendMessageToAI(text: string) {
    const message: msg = {role: 'User', text: text, timestamp: Date.now()}
    pushMessages([message])
    chrome.runtime.sendMessage({MSG_CHANNEL: message})
}
