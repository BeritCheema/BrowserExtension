/// <reference types="chrome" /> 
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
    return true;
  });
  

function getFullHtml() {
    const fullHtml = document.documentElement.outerHTML;
    return {html: fullHtml};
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