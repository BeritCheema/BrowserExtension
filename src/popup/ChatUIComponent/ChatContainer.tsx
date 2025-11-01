import { getMessages } from '../../utils/storage'
import MessageBubble from './MessageBubble'
import ChatInput from './ChatInput'
import type { msg } from './MessageBubble'
import { useState, useEffect, useRef } from 'react'
import { MSG_CHANNEL } from '@/utils/constants'
/// <reference types="chrome" />


function ChatContainer() {
    const [messages, setMessages] = useState<msg[]>([]);
    const portRef = useRef<chrome.runtime.Port | null>(null);

    useEffect(() => {
        getMessages().then((msgs) => setMessages(msgs));
    }, []);

    useEffect(() => {
        portRef.current = chrome.runtime.connect({name: MSG_CHANNEL});
        function handleMessage({message}: {message: msg}) {
            setMessages(prevMessages =>
                prevMessages.concat([message])
            )
        }

        portRef.current?.onMessage.addListener(handleMessage);

        return () => {
            portRef.current?.onMessage.removeListener(handleMessage);
            portRef.current?.disconnect();
        };
    }, [])


    const handleMessage = (message: msg, port: chrome.runtime.Port) => {
        setMessages(prevMessages =>
            prevMessages.concat([message])
        )
        port.postMessage({message: message});
    }
    console.log('ChatContainer rendered', getMessages())
    return (
        <div className="flex flex-col h-full w-full">
            <div className="flex-1 flex flex-col gap-2 overflow-y-auto px-2">
                {messages.map((message) => <MessageBubble message={message} />)}
            </div>
            <ChatInput callback={handleMessage} port={portRef.current}/>
        </div>
    )
}

export default ChatContainer