/// <reference types="chrome" /> 
// this make the types available in dev mode
import { pushMessages } from '../utils/storage'
import { MESSAGES_KEY, MSG_CHANNEL } from '../utils/constants'
import { type msg } from '../popup/ChatUIComponent/MessageBubble'
import { GoogleGenAI, Type } from '@google/genai'
import { getMessages } from '../utils/storage'

const GEMINI_API_KEY="AIzaSyAfckpcFmoRUwg-lk8NC9GikOWOJoADvf4"
const genai = new GoogleGenAI({apiKey: GEMINI_API_KEY});

async function generateResponse(text: string) {
    const response = await genai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: text,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    message: {
                        type: Type.STRING,
                    },
                    tool: {
                        type: Type.OBJECT,
                        properties: {
                            type: {
                                type: Type.STRING,
                            },
                            query: {
                                type: Type.STRING,
                            },
                        },
                        required: ["type"],
                    },
                },
                propertyOrdering: ["message", "tool"],
                required: ["message"],
            },
        },
    });
    return response.text ?? '';
}

console.log("Service worker online");
const ports = new Set<chrome.runtime.Port>();



const handleMessage = (message: msg) => {
    getMessages().then((messages) => {
        if (messages.length === 0 || messages[messages.length - 1].role !== 'User') {
            messages.push(message);
        }
        const messageHistory = messages.map((msg: msg) => `${msg.role}: ${msg.text}`).join('\n');
        
        const toolsString = `- ${webSearchToolPrompt}`;
            
            const prompt = `You are a helpful assistant for the user. Your goal is to assist the user with their tasks.
You have access to the following tools:
${toolsString}

Based on the conversation history, you must respond in one of two ways:
1. If you need to use a tool, reply with a JSON object with a "tool" key. The value should be an object containing the "type" of the tool and any "query" it needs. Only one tool call is allowed per response.
   Example: {"tool": {"type": "web_search", "query": "latest news on AI"}}
2. If you are just replying to the user, reply with a JSON object with a "message" key.
   Example: {"message": "Hello! How can I help you today?"}

Do not include any other text or formatting outside of the JSON response.

Conversation History:
${messageHistory}
`;

        return generateResponse(prompt);
    }).then((response) => {
        console.log("Response", response);
        const responseJson = JSON.parse(response);
        const agentMessage: msg = {role: 'Agent', text: responseJson.message, timestamp: Date.now()};
        console.log("Response JSON", responseJson);
        if (responseJson.tool) {
            console.log("Tool call", responseJson.tool);
            handleToolCall(responseJson.tool);
        }
        pushMessages([agentMessage]);
        ports.forEach((port) => {
            port.postMessage({message: agentMessage});
        });
    }).catch((error) => {
        console.error("Error generating response:", error);
        ports.forEach((port) => {
            port.postMessage({error: error.message});
        });
    });
}



chrome.runtime.onConnect.addListener((port) => {
    console.log("Port connected", port.name);
    if (port.name === MSG_CHANNEL) {
        console.log("Port is valid");
        ports.add(port);
        port.onMessage.addListener((message: {message: msg}) => {
            console.log("Message from client", message);
            handleMessage(message.message);
        });
    }
    port.onDisconnect.addListener(() => {
        ports.delete(port);
    }); 
});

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
            
            const toolsString = `- ${webSearchToolPrompt}`;
            
            const prompt = `You are a helpful assistant for the user. Your goal is to assist the user with their tasks.
You have access to the following tools:
${toolsString}

Based on the conversation history, you must respond in one of two ways:
1. If you need to use a tool, reply with a JSON object with a "tool" key. The value should be an object containing the "type" of the tool and any "query" it needs. Only one tool call is allowed per response.
   Example: {"tool": {"type": "web_search", "query": "latest news on AI"}}
2. If you are just replying to the user, reply with a JSON object with a "message" key.
   Example: {"message": "Hello! How can I help you today?"}

Do not include any other text or formatting outside of the JSON response.

Conversation History:
${messageHistory}
`;

            return generateResponse(prompt);
        }).then((response) => {
            console.log("Response", response);
            const responseJson = JSON.parse(response);
            const agentMessage: msg = {role: 'Agent', text: responseJson.message, timestamp: Date.now()};
            console.log("Response JSON", responseJson);
            if (responseJson.tool) {
                console.log("Tool call", responseJson.tool);
                handleToolCall(responseJson.tool);
            }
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

function handleToolCall({type, query}: {type: string, query?: string}) {
    switch (type) {
        case 'web_search':
            console.log("Web search tool call", query);
            webSearchTool(query!);
            break;
        default:
            console.error("Invalid tool choice", type);
            break;
    }
}

function webSearchTool(query: string) {
    chrome.tabs.create({url: `https://www.google.com/search?q=${query}`});
}

const webSearchToolPrompt = `this tool is used to search the web for information respond with the tool {type: "web_search", query: "whatever you want to search for"}`