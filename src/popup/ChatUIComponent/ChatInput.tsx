import {useState } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { pushMessages } from '../../utils/storage'
import type { msg } from './MessageBubble'
import { Volume2, VolumeX } from 'lucide-react'

interface ChatInputProps {
    callback: (message: msg, port: chrome.runtime.Port) => void;
    port: chrome.runtime.Port | null;
    ttsEnabled: boolean;
    onToggleTts: () => void;
}

function ChatInput({callback, port, ttsEnabled, onToggleTts}: ChatInputProps) {
    const [input, setInput] = useState('')

    const sendMessage = (text: string) => {
        const message: msg = {role: 'User', text: text, timestamp: Date.now()}
        if (!port){console.error('Port is null');}
        pushMessages([message])
        callback(message, port!); // port should never be null because of it being initialized in the load of parent
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const txt = input.trim();
            setInput('');
            sendMessage(txt)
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
            <div className="flex gap-2">
                <Button
                    className="flex-1 bg-pink-600 hover:bg-gray-100 hover:text-pink-600"
                    onClick={() => {
                        if (input.trim() !== '') {
                            setInput('');
                            sendMessage(input.trim())
                        }
                    }}
                >
                    Send
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={onToggleTts}
                    className={`${ttsEnabled ? 'bg-pink-600 text-white hover:bg-pink-700' : 'bg-zinc-700 text-zinc-400 hover:text-white hover:bg-zinc-600'}`}
                    title={ttsEnabled ? 'TTS On' : 'TTS Off'}
                >
                    {ttsEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                </Button>
            </div>
        </div>
    )
}

export default ChatInput