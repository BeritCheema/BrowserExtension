import { getMessages } from '../../utils/storage'
import MessageBubble from './MessageBubble'
import ChatInput from './ChatInput'
import type { msg } from './MessageBubble'
import { useState, useEffect } from 'react'
import { sendMessageToAI } from '../../background/index'
/// <reference types="chrome" />


function ChatContainer() {
    const [messages, setMessages] = useState<msg[]>([]);

    useEffect(() => {
        getMessages().then((msgs) => setMessages(msgs));
    }, []);

    useEffect(() => {
        function handleMessage(message: string, sender: chrome.runtime.MessageSender, sendResponse: (response?: any) => void) {
            console.log(sender, sendResponse);
            setMessages(prevMessages =>
                prevMessages.concat([{role: 'Agent', text: message, timestamp: Date.now()}])
            );
        }

        chrome.runtime.onMessage.addListener(handleMessage);

        // cleanup the listener when component unmounts
        return () => {
            chrome.runtime.onMessage.removeListener(handleMessage);
        };
    })

    const updateMessageCallback = (msg: string) => {
        setMessages(messages.concat([{role: 'User', text: msg, timestamp: Date.now()}]))
    }

    console.log('ChatContainer rendered', getMessages())
    return (
        <div className="flex flex-col h-full w-full">
            <div className="flex-1 flex flex-col gap-2 overflow-y-auto px-2">
                {messages.map((message) => <MessageBubble message={message} />)}
            </div>
            <ChatInput messageHandler={sendMessageToAI} updateMessageCallback={updateMessageCallback} />
        </div>
    )
}

export default ChatContainer