import { Card, CardContent, CardDescription} from "@/components/ui/card"
import { Volume2, VolumeX } from "lucide-react"
import { useState } from "react"
import { speak, stop, isSpeaking } from "@/utils/tts"

export interface msg {
    role: "Agent" | "User", 
    text: string,
    timestamp: number,
    tool?: string
}

interface MessageBubbleProps {
    message: msg
}

function MessageBubble({ message }: MessageBubbleProps) {
    const [speaking, setSpeaking] = useState(false);

    const handleSpeak = () => {
        if (speaking && isSpeaking()) {
            stop();
            setSpeaking(false);
        } else {
            speak(message.text);
            setSpeaking(true);
            const checkSpeaking = setInterval(() => {
                if (!isSpeaking()) {
                    setSpeaking(false);
                    clearInterval(checkSpeaking);
                }
            }, 100);
        }
    };

    const formatTime = (timestamp: number) => {return new Date(timestamp).toLocaleString("en-us", {
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    })}
    return (
        <div className={`flex w-full mb-2 border-none ${message.role === "User" ? "justify-end" : "justify-start"}`}>
            <Card className={`max-w-80 rounded-[3vw] shadow-lg p-1 ${message.role === "User" ? "bg-pink-600 justify-end pr-0" : "bg-zinc-700 justify-start pl-0"}`}>
            <CardContent className="pb-1 pt-1">
                <CardDescription className="text-[6px] text-white flex items-center gap-1">
                    {message.role + " " + formatTime(message.timestamp)}
                    {message.role === "Agent" && (
                        <button 
                            onClick={handleSpeak}
                            className="ml-1 p-0.5 rounded hover:bg-zinc-600 transition-colors"
                            title={speaking ? "Stop" : "Speak"}
                        >
                            {speaking ? <VolumeX size={10} /> : <Volume2 size={10} />}
                        </button>
                    )}
                </CardDescription>
                <CardDescription className="text-white">{message.text}</CardDescription>
            </CardContent>
        </Card>       
        </div>
    )

}
export default MessageBubble