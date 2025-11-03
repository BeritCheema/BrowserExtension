import { Card, CardContent, CardDescription} from "@/components/ui/card"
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
                <CardDescription className="text-[6px] text-white">{message.role + " " + formatTime(message.timestamp)}</CardDescription>
                <CardDescription className="text-white">{message.text}</CardDescription>
            </CardContent>
        </Card>       
        </div>
    )

}
export default MessageBubble