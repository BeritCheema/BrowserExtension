/// <reference types="chrome" /> 
// this make the types available in dev mode
import { MESSAGES_KEY, pushMessages } from '../utils/storage'
import { type msg } from '../popup/ChatUIComponent/MessageBubble'
import { GoogleGenAI} from '@google/genai';
import { getMessages } from '../utils/storage'
import { MSG_CHANNEL } from '../utils/storage'

const GEMINI_API_KEY="AIzaSyAfckpcFmoRUwg-lk8NC9GikOWOJoADvf4"
const genai = new GoogleGenAI({apiKey: GEMINI_API_KEY});

async function generateResponse(text: string) {
    const response = await genai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: text,
    });
    return response.text ?? '';
}

console.log("Service worker online");
const port = chrome.runtime.connect({name: MSG_CHANNEL})

port.onMessage.addListener((message) => {
    console.log("Message from client", message);
})

function messageToClient(message: msg) {
    chrome.runtime.sendMessage(message)
}

// only for debugging the storage
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'session' && changes[MESSAGES_KEY]) {
        console.log("Changes in storage", changes[MESSAGES_KEY].newValue);
    }
})



// listens to changes in the messages in the storage
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log(sender);
    if (message.MSG_CHANNEL === 'generateResponse') {
        // Properly handle the async getMessages
        getMessages().then((messages) => {
            const messageHistory = messages.map((msg: msg) => `${msg.role}: ${msg.text}`).join('\n');
            
            const prompt = `You are a helpful assistant for the user keep your response concise and to the point. And answer each Q with a single response. Below is the conversation history:
            ${messageHistory}
            
            Make sure to keep responses very short and concise.`;

            return generateResponse(prompt);
        }).then((response) => {
            console.log("Response", response);
            const agentMessage: msg = {role: 'Agent', text: response, timestamp: Date.now()};
            pushMessages([agentMessage]);
            messageToClient(agentMessage);
            sendResponse({success: true});
        }).catch((error) => {
            console.error("Error generating response:", error);
            sendResponse({success: false, error: error.message});
        });
    }
    return true; // Keep channel open for async sendResponse
});

export function sendMessageToAI(text: string) {
    console.log("Message pushed to storage", text.trim());

    const message: msg = {role: 'User', text: text, timestamp: Date.now()}
    pushMessages([message])
}