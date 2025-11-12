/// <reference types="chrome" /> 
import { htmlToText } from 'html-to-text';  

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    console.log(sender)
    if (msg && msg.type === 'PING') {
      sendResponse({msg: "PONG"});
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
          wordwrap: false,
        selectors: [
            { selector: 'script', format: 'skip' },
            { selector: 'style', format: 'skip' },
            { selector: 'noscript', format: 'skip' },
              {
                  selector: 'input, textarea',
                  format: 'custom',
                  options: {
                      formatFn: (elem: any, builder: any) => {
                          const attrs: string[] = [];
                          const typeAttr = elem.attribs?.type ?? '';
                          const classAttr = elem.attribs?.class ?? '';
  
                          if (typeAttr) {
                              attrs.push(`type="${typeAttr}"`);
                          }
                          if (classAttr) {
                              attrs.push(`class="${classAttr}"`);
                          }
  
                          builder.openBlock({ leadingLineBreaks: 1 });
                          builder.addInline(`[${elem.name}${attrs.length ? ' ' + attrs.join(' ') : ''}]`);
  
                          const value = elem.attribs?.value ?? '';
                          const placeholder = elem.attribs?.placeholder ?? '';
  
                          if (value) {
                              builder.addInline(` value="${value}"`);
                          } else if (placeholder) {
                              builder.addInline(` placeholder="${placeholder}"`);
                          }
  
                          builder.closeBlock({ trailingLineBreaks: 1 });
                      },
                  },
              },
          ],
      });
  
      return { html: textDom.trim() };
  }

function clickElementByText(htmlTag: string, text: string) {
  const elements = document.querySelectorAll(htmlTag);
  for (const element of elements) {
    if (element.textContent === text.trim()) {
      (element as HTMLElement).click();
      return {message: "Element clicked", html: element as HTMLElement};
    }
  };
  return {message: "Element not found", html: null};
}

function typeText(htmlTag: string, className: string, text: string) {
  const elements = document.querySelectorAll(htmlTag);
  for (const element of elements) {
    if (element.classList.contains(className)) {
      (element as HTMLInputElement).value = text;
      (element as HTMLInputElement).dispatchEvent(new Event('input', { bubbles: true }));
      (element as HTMLInputElement).dispatchEvent(new Event('change', { bubbles: true }));
      return {message: "Text typed successfully", html: element as HTMLInputElement};
    }
  };
  return {message: "Element not found", html: null};
}