import {useState } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { pushMessages } from '../../utils/storage'

type ChatInputProps = {
    messageHandler: (text: string) => void
    updateMessageCallback: (msg: string) => void
}


const sendMessageToAI = (text: string) => {
    chrome.runtime.sendMessage({MSG_CHANNEL: 'generateResponse', text: text})
}

function ChatInput({messageHandler, updateMessageCallback}: ChatInputProps) {
    const [input, setInput] = useState('')


    const handleSend = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            setInput('');
            messageHandler(input.trim())
            updateMessageCallback(input.trim())
            sendMessageToAI(input.trim())
            pushMessages([{role: 'User', text: input.trim(), timestamp: Date.now()}])
        }
        
    }
    
    return (
        <div className="@container py-4 gap-2 flex flex-col">
            <Textarea
                className="bg-zinc-700 focus-visible:ring-pink-600"
                placeholder="Command your browser..."
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => handleSend(e)}
            />
            <Button
                className="bg-pink-600 hover:bg-gray-100 hover:text-pink-600"
                onClick={() => {
                    if (input.trim() !== '') {
                        messageHandler(input.trim())
                        setInput('');
                    }
                }}
            >
                Send
            </Button>
        </div>
    )
}

export default ChatInput