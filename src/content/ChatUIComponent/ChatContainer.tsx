import { getMessages } from '../../utils/storage'
import MessageBubble from './MessageBubble'
import ChatInput from './ChatInput'
import type { msg } from './MessageBubble'
import { useState, useEffect, useRef } from 'react'
import { MSG_CHANNEL, sendMessageToAI } from '../../background/index'
/// <reference types="chrome" />

const sampleMessages: msg[] = [
    {role: 'User', text: 'Hello, how are you?', timestamp: Date.now()},
    {role: 'Agent', text: 'I am good, thank you!', timestamp: Date.now() + 1000},
    {role: 'User', text: 'What is the weather in Tokyo?', timestamp: Date.now() + 2000},
    {role: 'Agent', text: 'The weather in Tokyo is sunny.', timestamp: Date.now() + 3000},
];


function ChatContainer() {
    const [messages, setMessages] = useState<msg[]>(sampleMessages)
    const portRef = useRef<chrome.runtime.Port | null>(null)
    useEffect(() => {
        const port = chrome.runtime.connect({name: MSG_CHANNEL})
        portRef.current = port;
        portRef.current.onMessage.addListener((message) => {
            let msgList = messages.concat([{role: 'Agent', text: message.text, timestamp: Date.now()}])
            setMessages(msgList)
        })

    })
    console.log('ChatContainer rendered', getMessages())
    return (
        <div className="flex flex-col h-full w-full">
            <div className="flex-1 flex flex-col gap-2 overflow-y-auto px-2">
                {messages.map((message) => <MessageBubble message={message} />)}
            </div>
            <ChatInput messageHandler={sendMessageToAI} />
        </div>
    )
}

export default ChatContainer