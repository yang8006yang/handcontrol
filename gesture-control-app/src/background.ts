// 背景服務腳本 - 處理擴充功能的核心邏輯

// 儲存當前啟用狀態
let isEnabled = false;
let currentGesture = 'none';

// 監聽來自 popup 或 content script 的訊息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('Background received message:', message);

    switch (message.type) {
        case 'TOGGLE_GESTURE_CONTROL':
            isEnabled = message.enabled;
            // 通知所有分頁狀態改變
            broadcastToAllTabs({ type: 'GESTURE_CONTROL_STATUS', enabled: isEnabled });
            sendResponse({ success: true, enabled: isEnabled });
            break;

        case 'GESTURE_DETECTED':
            currentGesture = message.gesture;
            // 轉發手勢到當前活躍分頁
            forwardGestureToActiveTab(message.gesture);
            sendResponse({ success: true });
            break;

        case 'GET_STATUS':
            sendResponse({ enabled: isEnabled, gesture: currentGesture });
            break;

        case 'PERFORM_ACTION':
            handleBrowserAction(message.action, sender.tab?.id);
            sendResponse({ success: true });
            break;
    }

    return true; // 保持訊息通道開放以支援非同步回應
});

// 轉發手勢到當前活躍的分頁
async function forwardGestureToActiveTab(gesture: string) {
    try {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        if (!activeTab?.id) {
            console.log('No active tab found');
            return;
        }
        
        // 檢查是否是特殊頁面
        if (activeTab.url && (
            activeTab.url.startsWith('chrome://') ||
            activeTab.url.startsWith('chrome-extension://') ||
            activeTab.url.startsWith('edge://') ||
            activeTab.url.startsWith('about:')
        )) {
            console.log('Cannot inject into special page:', activeTab.url);
            return;
        }
        
        // 嘗試發送訊息
        chrome.tabs.sendMessage(activeTab.id, {
            type: 'EXECUTE_GESTURE',
            gesture: gesture
        }).catch(async (error) => {
            console.log('Content script not ready, trying to inject...');
            
            // 嘗試動態注入 content script
            try {
                await chrome.scripting.executeScript({
                    target: { tabId: activeTab.id! },
                    files: ['src/content.js']
                });
                
                // 等待一下再重試
                setTimeout(() => {
                    chrome.tabs.sendMessage(activeTab.id!, {
                        type: 'EXECUTE_GESTURE',
                        gesture: gesture
                    }).catch(() => {
                        console.log('Still cannot send message after injection');
                    });
                }, 100);
            } catch (injectError) {
                console.log('Cannot inject script:', injectError);
            }
        });
    } catch (error) {
        console.error('Error forwarding gesture:', error);
    }
}

// 廣播訊息到所有分頁
async function broadcastToAllTabs(message: any) {
    const tabs = await chrome.tabs.query({});
    tabs.forEach(tab => {
        if (tab.id) {
            chrome.tabs.sendMessage(tab.id, message).catch(() => {
                // 忽略無法接收訊息的分頁（例如 chrome:// 頁面）
            });
        }
    });
}

// 處理瀏覽器層級的操作
async function handleBrowserAction(action: string, tabId?: number) {
    switch (action) {
        case 'scroll-up':
        case 'scroll-down':
        case 'click':
        case 'back':
        case 'forward':
            // 這些操作由 content script 處理
            if (tabId) {
                chrome.tabs.sendMessage(tabId, { type: 'BROWSER_ACTION', action });
            }
            break;

        case 'new-tab':
            await chrome.tabs.create({});
            break;

        case 'close-tab':
            if (tabId) {
                await chrome.tabs.remove(tabId);
            }
            break;

        case 'next-tab':
            const [currentTab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (currentTab?.index !== undefined) {
                const tabs = await chrome.tabs.query({ currentWindow: true });
                const nextIndex = (currentTab.index + 1) % tabs.length;
                if (tabs[nextIndex]?.id) {
                    await chrome.tabs.update(tabs[nextIndex].id, { active: true });
                }
            }
            break;

        case 'prev-tab':
            const [prevTab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (prevTab?.index !== undefined) {
                const tabs = await chrome.tabs.query({ currentWindow: true });
                const prevIndex = (prevTab.index - 1 + tabs.length) % tabs.length;
                if (tabs[prevIndex]?.id) {
                    await chrome.tabs.update(tabs[prevIndex].id, { active: true });
                }
            }
            break;
    }
}

// 擴充功能安裝時的初始化
chrome.runtime.onInstalled.addListener(() => {
    console.log('手勢控制擴充功能已安裝');
    chrome.storage.local.set({ enabled: false });
});

export {};
