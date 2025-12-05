/// <reference types="chrome" /> 
import { htmlToText, type DomNode } from 'html-to-text';  

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    console.log(sender)
    if (msg && msg.type === 'PING') {
      sendResponse({type: "PONG"});
    }
    if (msg && msg.type === 'GET_HTML') {
        const html = getFullHtml();
        sendResponse(html);
    }
    if (msg && msg.type === 'CLICK_ELEMENT') {
      const result = clickElementByText(msg.htmlTag, msg.text);
      sendResponse(result);
    }
    if (msg && msg.type === 'TYPE_TEXT') {
      const result = typeText(msg.htmlTag, msg.className, msg.text);
      sendResponse(result);
    }
    return true;
  });
  

  function getFullHtml() {
      const rawHtml = document.documentElement.outerHTML;
  
      const textDom = htmlToText(rawHtml, {
          formatters: {
            "InputBox": function(element: DomNode, walk, builder, formatOptions) {
              builder.openBlock({leadingLineBreaks: formatOptions.leadingLineBreaks || 2});
              walk(element.children, builder);
              if (element.name === "input") {
                const type = element.attribs?.type || 'text';
                const value = element.attribs?.value || '';
                const placeholder = element.attribs?.placeholder || '';
                const name = element.attribs?.name || '';
                const className = element.attribs?.class || '';
                builder.addInline(`[Input: type="${type}"`);
                if (value) builder.addInline(` value="${value}"`);
                if (placeholder) builder.addInline(` placeholder="${placeholder}"`);
                if (name) builder.addInline(` name="${name}"`);
                if (className) builder.addInline(` class="${className}"`);
                builder.addInline(']');
            }
            else if (element.name === "textarea") {
              const placeholder = element.attribs?.placeholder || '';
              const className = element.attribs?.class || '';
              const value = element.children?.[0]?.data || '';
            
              builder.addInline(`[Textarea`);
              if (placeholder) builder.addInline(` placeholder="${placeholder}"`);
              if (className) builder.addInline(` className use if calling type_text tool="${className}"`);
              if (value) builder.addInline(`: "${value}"`);
              builder.addInline(']');
          }
          builder.closeBlock({trailingLineBreaks: formatOptions.trailingLineBreaks || 2});
          return true;
        }},
        selectors: [
          {
            selector: "input",
            format: "InputBox"
          },
          {
            selector: "textarea",
            format: "InputBox"
          }
        ]
      });
  
      return { html: textDom.trim() };
  }

function clickElementByText(htmlTag: string, text: string) {
  const elements = document.querySelectorAll(htmlTag);
  for (const element of elements) {
    const inputValue = (element as HTMLInputElement).value;
    if (element.textContent?.trim() === text.trim() || inputValue === text.trim()) {
      (element as HTMLElement).click();
      return {message: "Element clicked", html: element as HTMLElement};
    }
  };
  return {message: "Element not found", html: null};
}

function typeText(htmlTag: string, className: string, text: string) {
  const elements = document.querySelectorAll(htmlTag);
  for (const element of elements) {
    if (!className || element.classList.contains(className)) {
      (element as HTMLInputElement).value = text;
      (element as HTMLInputElement).dispatchEvent(new Event('input', { bubbles: true }));
      (element as HTMLInputElement).dispatchEvent(new Event('change', { bubbles: true }));
      return {message: "Text typed successfully", html: element as HTMLInputElement};
    }
  };
  return {message: "Element not found", html: null};
}