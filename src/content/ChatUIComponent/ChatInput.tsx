import {useState } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'

type ChatInputProps = {
    messageHandler: (text: string) => void
}

function ChatInput({messageHandler}: ChatInputProps) {
    const [input, setInput] = useState('')


    const handleSend = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            setInput('');
            messageHandler(input.trim())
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