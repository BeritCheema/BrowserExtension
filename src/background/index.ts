/// <reference types="chrome" /> 
// this make the types available in dev mode
import { MESSAGES_KEY, MSG_CHANNEL, HTML_KEY } from '../utils/constants'
import { type msg } from '../popup/ChatUIComponent/MessageBubble'
import { OpenRouter } from '@openrouter/sdk'
import { GoogleGenAI, Type } from '@google/genai'
import { getMessages, pushMessages } from '../utils/storage'
import { getCurrentTab } from '../utils/functions'

const GEMINI_API_KEY=""
const genai = new GoogleGenAI({apiKey: GEMINI_API_KEY});

const OPENROUTER_API_KEY=""
const openrouter = new OpenRouter({apiKey:  OPENROUTER_API_KEY});

const USE_OPENROUTER = true;

async function generateResponse(text: string) {
    console.log("Generating response");
    if (USE_OPENROUTER) {
        return await generateResponseOpenRouter(text);
    } else {
        return await generateResponseGemeni(text);
    }
}

async function generateResponseOpenRouter(text: string) {
    const response = await openrouter.chat.send({
        model: "google/gemini-2.5-pro",
        messages: [{ role: "user", content: text }],
        responseFormat: {
            type: "json_schema",
            jsonSchema: {
                name: "response",
                strict: true,
                schema: {
                    type: "object",
                    properties: {
                        message: { type: "string" },
                        tool: {
                            type: "object",
                            properties: {
                                type: { type: "string", description: "the type of the tool to use" },
                                query: { type: "string", description: "the query to use for the tool" },
                                htmlTag: { type: "string", description: "the html tag to use for the tool" },
                                className: { type: "string", description: "the class name to use for the tool" },
                            },
                            required: ["type"],
                        },
                        runAgain: { type: "boolean", description: "whether to run the tool again" },
                    },
                    required: ["message"],
                },
            }
        },
        stream: false,
    });
    return response.choices[0].message.content as string ?? '';
}

async function generateResponseGemeni(text: string) {
    const response = await genai.models.generateContent({
        model: "gemini-2.5-pro",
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
                            htmlTag: {
                                type: Type.STRING,
                            },
                            className: {
                                type: Type.STRING,
                            },
                        },
                        required: ["type"],
                    },
                    runAgain: {
                        type: Type.BOOLEAN,
                    },
                },
                propertyOrdering: ["message", "tool", "runAgain"],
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
  "query": "<website URL>"
}

Guidelines:
- For general information, use the www.google.com/search?q=<search query> website URL to search the web. as the query you enter into the search
- For specific sites, set "query" to the full website URL (e.g., "https://en.wikipedia.org/wiki/OpenAI").
- Do NOT include explanations, reasoning, or additional text — only return the JSON object.
`
const getHtmlToolPrompt = `this tool is used to get the full HTML of the current tab use this tool in cases when the user ask for data that maybe on a webpage ie: a news article, a product description, a recipe, etc. use this to retrieve the data
respond with the tool {type: "get_html"} to call this tool`

const clickElementToolPrompt = `this tool is used to click on an element on the current tab use this tool in cases when the user ask to click on an element on a webpage ie: a button, a link, a form, etc. use this to interact with the webpage to use this tool respond wih
{type: "click_element", htmlTag: "<html tag>", query: "<text to click>"} to call this tool PRIOR to using the get_html tool to see the html of the webpage`

const typeTextToolPrompt = `
Use this tool to type text into an input field (such as a search box, comment box, or form) on the current web page.
Respond with the following JSON object format:

{
  "type": "type_text",
  "htmlTag": "<HTML tag of the input element, e.g., input or textarea>",
  "className": "<class name of the input field (Optional - leave empty if the element has no class)>",
  "query": "<the text to type into the field>"
}

Example 1:
{
  "tool": {
    "type": "type_text",
    "htmlTag": "input",
    "className": "search-field",
    "query": "threejs"
  }
}
Example 2 (No class name):
{
  "tool": {
    "type": "type_text",
    "htmlTag": "textarea",
    "className": "",
    "query": "Hello world!"
  }
}

Guidelines:
- Use this tool whenever the user requests to type or enter text into a field on the page.
- Be sure to specify the correct "htmlTag".
- If the element has a class name, provide it in "className". If it doesn't (like a plain textarea), leave "className" as an empty string.
Example: {"tool":{"type":"type_text","htmlTag":"input","className":"_390acbc5","text":"threejs"}}
`

const buildPrompt = async (msg: msg) => {
    const messages = await getMessages();
    if (messages.length === 0 || !messages.some((m: msg) => m.text === msg.text && m.role === msg.role)) {
        messages.push(msg);
    }
    const messageHistory = messages.map((msg: msg) => `${msg.role}: ${msg.text} ${msg.tool ? `\nTool: ${msg.tool}` : ''}`).join('\n');
        
        const toolsString = `- ${webSearchToolPrompt}\n- ${getHtmlToolPrompt}\n- ${clickElementToolPrompt}\n- ${typeTextToolPrompt}`;

        const mostRecentHtml = await chrome.storage.session.get(HTML_KEY).then((result) => {
            if (result[HTML_KEY]) {
                return `The most recent HTML of the current tab is: ${result[HTML_KEY]}`;
            } else {
                return '';
            }
        });
            
            return `You are a helpful browser assistant for the user. Your goal is to assist the user with their tasks. You are able to do anything that the user can accomplish with their browser and take the users goal as of the utmost importance.
You have access to the following tools make sure to use them when appropriate these tools are very powerful and can be used to accomplish the users goal and should be used when appropriate do not doubt yourself and what you can accomplish using these tools:
${toolsString}

Based on the conversation history, you must respond in one of two ways:
1. If you need to use a tool, reply with a JSON object with a "tool" key. The value should be an object containing the "type" of the tool and any "query" it needs. Only one tool call is allowed per response. If you need to do an action before the user can respond, set "runAgain" to true.
   Example: {"tool": {"type": "web_search", "query": "https://www.google.com/search?q=latest news on AI", "runAgain": true}}
2. If you are just replying to the user, reply with a JSON object with a "message" key.
   Example: {"message": "Hello! How can I help you today?"}
3. ALSO YOU ARE AN AGENT make sure to use the runagain boolean to determine if you need to run again or not. And verify the accuracy of each tool call by using the runagain flag.

Do not include any other text or formatting outside of the JSON response.

Conversation History:
${messageHistory}
${mostRecentHtml}
`;
}

const handleMessage = async (message: msg) => {
    let runAgain = true;
    let runs = 1000;
    while (runAgain && runs > 0) {
        const prompt = await buildPrompt(message);
        console.log("Prompt:", prompt);
        const response = await generateResponse(prompt);
        console.log("Response:", response);
        const responseJson = JSON.parse(response);
        runAgain = responseJson.runAgain ?? false;
        runs--;
        let agentMessage: msg = {role: 'Agent', text: responseJson.message, timestamp: Date.now()};
        console.log("Response JSON:", responseJson);
        if (responseJson.tool) {
            console.log("Tool call:", responseJson.tool);
            const toolResult = await handleToolCall(responseJson.tool);
            agentMessage.tool = JSON.stringify(responseJson.tool) + " Result: " + toolResult;
        }
        await pushMessages([agentMessage]);
        message = agentMessage;
        ports.forEach((port) => {
            try {
                port.postMessage({message: agentMessage});
            } catch (error) {
                port.postMessage({message: {role: 'Agent', text: `Error processing your request: ${error instanceof Error ? error.message : 'Unknown error'}`, timestamp: Date.now()}});
            }
        });
    }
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

async function handleToolCall({type, query, htmlTag, className}: {type: string, query?: string, htmlTag?: string, className?: string}) {
    switch (type) {
        case 'web_search':
            console.log("Web search tool call", query);
            return await webSearchTool(query!);
        case 'get_html':
            return await getHtmlContent();
        case 'click_element':
            return await clickElementTool(htmlTag!, query!);
        case 'type_text':
            return await typeTextTool(htmlTag!, className!, query!);
        default:
            console.error("Invalid tool choice", type);
            return "error";
    }
}

async function webSearchTool(query: string) {
    chrome.tabs.create({url: query});
    return "success you are now on the web page: " + query;
}


async function getHtmlContent() {
    const tabId = await getCurrentTab();
    await injectContentScript(tabId);

    const response = await chrome.tabs.sendMessage(tabId, {type: "GET_HTML"});
    return response.html;
}

async function clickElementTool(htmlTag: string, text: string) {
    const tabId = await getCurrentTab();
    await injectContentScript(tabId);
    const response = await chrome.tabs.sendMessage(tabId, {type: "CLICK_ELEMENT", htmlTag: htmlTag, text: text});
    return response.message;
}

async function typeTextTool(htmlTag: string, className: string, text: string) {
    const tabId = await getCurrentTab();
    await injectContentScript(tabId);
    const response = await chrome.tabs.sendMessage(tabId, {type: "TYPE_TEXT", htmlTag: htmlTag, className: className, text: text});
    return response.message;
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
        await new Promise(resolve => setTimeout(resolve, 1000));
        console.log("Content script injected");
    }
    return tabId;
}