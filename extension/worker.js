const menuId = 'narrate';
const pending = new Map();

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: menuId,
    title: 'Narrate with SparkSyntax',
    contexts: ['selection'],
  });
});

chrome.action.onClicked.addListener(tab => {
  chrome.sidePanel.open({ windowId: tab.windowId });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== menuId || !info.selectionText?.trim() || !tab) return;
  const windowId = tab.windowId;
  const request = { text: info.selectionText.trim() };
  pending.set(windowId, request);

  // Opening needs the menu gesture. Signal an existing panel or let a new one
  // request the selection once its scripts have loaded. Only one can claim it.
  chrome.sidePanel.open({ windowId }).then(() => {
    chrome.runtime.sendMessage({ type: 'selectionReady', windowId }).catch(() => {});
  }).catch(() => {
    if (pending.get(windowId) === request) pending.delete(windowId);
  });
  setTimeout(() => {
    if (pending.get(windowId) === request) pending.delete(windowId);
  }, 15000);
});

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.url !== chrome.runtime.getURL('panel.html') || message.type !== 'takeSelection') return;
  const request = pending.get(message.windowId);
  pending.delete(message.windowId);
  respond(request || null);
});
