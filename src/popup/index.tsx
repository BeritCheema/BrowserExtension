import ChatContainer from './ChatUIComponent/ChatContainer'
import { CardHeader, CardContent, CardDescription, CardTitle} from '@/components/ui/card'

function Popup() {
  return (
    <div
      className="text-card-foreground flex flex-col gap-6 py-6 min-w-[400px] min-h-xl
                 bg-black rounded-xl shadow-none
                 border-pink-600 border-2 [--border:transparent]"
    >
      <CardHeader>
        <CardTitle>AI Browser Agent</CardTitle>
        <CardDescription>AI assistant for web browsing and interaction.</CardDescription>
        <button onClick={() => console.log('AI activated')}>
          Activate AI
        </button>
      </CardHeader>
      <CardContent>
        <ChatContainer />
      </CardContent>
    </div>
  )
}

export default Popup