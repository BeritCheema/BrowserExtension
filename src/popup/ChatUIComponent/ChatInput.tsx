import {useState } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { pushMessages } from '../../utils/storage'

type ChatInputProps = {
    updateMessageCallback: (msg: string) => void
}


const sendMessageToAI = (text: string) => {
    chrome.runtime.sendMessage({MSG_CHANNEL: 'generateResponse', text: text})
}

function ChatInput({updateMessageCallback}: ChatInputProps) {
    const [input, setInput] = useState('')


    const sendMessage = (text: string) => {
        updateMessageCallback(text)
        pushMessages([{role: 'User', text: text, timestamp: Date.now()}])
        sendMessageToAI(text)
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            sendMessage(input.trim())
            setInput('');
        }
        
    }
    
    return (
        <div className="@container py-4 gap-2 flex flex-col">
            <Textarea
                className="bg-zinc-700 focus-visible:ring-pink-600"
                placeholder="Command your browser..."
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => handleKeyDown(e)}
            />
            <Button
                className="bg-pink-600 hover:bg-gray-100 hover:text-pink-600"
                onClick={() => {
                    if (input.trim() !== '') {
                        sendMessage(input.trim())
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