/// <reference types="chrome" /> 
// this make the types available in dev mode
import { MESSAGES_KEY, MSG_CHANNEL, HTML_KEY } from '../utils/constants'
import { type msg } from '../popup/ChatUIComponent/MessageBubble'
import { GoogleGenAI, Type } from '@google/genai'
import { getMessages, pushMessages } from '../utils/storage'
import { getCurrentTab } from '../utils/functions'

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

const webSearchToolPrompt = `
Use this tool whenever you need to look up real-time or external information from the web. Or navigate to a specific website.
Respond with a JSON object in the following format:

{
  "type": "web_search",
  "query": "<search query or website URL>"
}

Guidelines:
- For general information, set "query" to a natural-language search term (e.g., "2025 NFL quarterback stats").
- For specific sites, set "query" to the full website URL (e.g., "https://en.wikipedia.org/wiki/OpenAI").
- Do NOT include explanations, reasoning, or additional text — only return the JSON object.
`
const getHtmlToolPrompt = `this tool is used to get the full HTML of the current tab respond with the tool {type: "get_html"}`

const buildPrompt = async (msg: msg) => {
    const messages = await getMessages();
    if (messages.length === 0 || messages[messages.length - 1].role !== 'User') {
        messages.push(msg);
    }
    const messageHistory = messages.map((msg: msg) => `${msg.role}: ${msg.text}`).join('\n');
        
        const toolsString = `- ${webSearchToolPrompt}\n- ${getHtmlToolPrompt}`;

        const mostRecentHtml = await chrome.storage.session.get(HTML_KEY).then((result) => {
            if (result[HTML_KEY]) {
                return `The most recent HTML of the current tab is: ${result[HTML_KEY]}`;
            } else {
                return '';
            }
        });
            
            return `You are a helpful browser assistant for the user. Your goal is to assist the user with their tasks.
You have access to the following tools make sure to use them when appropriate:
${toolsString}

Based on the conversation history, you must respond in one of two ways:
1. If you need to use a tool, reply with a JSON object with a "tool" key. The value should be an object containing the "type" of the tool and any "query" it needs. Only one tool call is allowed per response.
   Example: {"tool": {"type": "web_search", "query": "latest news on AI"}}
2. If you are just replying to the user, reply with a JSON object with a "message" key.
   Example: {"message": "Hello! How can I help you today?"}

Do not include any other text or formatting outside of the JSON response.

Conversation History:
${messageHistory}
${mostRecentHtml}
`;
}

const handleMessage = (message: msg) => {
    buildPrompt(message).then((prompt) => {
        console.log("Prompt", prompt);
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

// only for debugging the storage
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'session' && changes[MESSAGES_KEY]) {
        console.log("Changes in storage", changes[MESSAGES_KEY].newValue);
    }
})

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
        case 'get_html':
            getHtmlContent();
            break;
        default:
            console.error("Invalid tool choice", type);
            break;
    }
}

async function webSearchTool(query: string) {
    chrome.tabs.create({url: query});
}


async function getHtmlContent() {
    const tabId = await getCurrentTab();
    await injectContentScript(tabId);

    chrome.tabs.sendMessage(tabId, {type: "GET_HTML"});
}

async function injectContentScript(tabId: number) {
    const response = await chrome.tabs.sendMessage(tabId, {type: "PING"}).catch(() => {
        return {type: "FAILED"};
    });
    if (response.type !== "PONG") {
        console.log("Content script not injected");
        chrome.scripting.executeScript({
            target: { tabId: tabId },
            files: ['content/index.js']
        });
        await new Promise(resolve => setTimeout(resolve, 2000));
        console.log("Content script injected");
    }
    return tabId;
}

chrome.runtime.onMessage.addListener(async (message, sender) => {
    if (message.type === "HTML" && sender.tab?.id === await getCurrentTab()) {
        console.log("HTML received");
        chrome.storage.session.set({[HTML_KEY]: message.html});
    }
});