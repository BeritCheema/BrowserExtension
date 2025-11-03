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
    return true;
  });
  

function getFullHtml() {
    const fullHtml = document.documentElement.outerHTML;
    return {html: fullHtml};
}