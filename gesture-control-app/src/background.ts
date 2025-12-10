// 背景服務腳本 - 處理擴充功能的核心邏輯

// 儲存當前啟用狀態
let isEnabled = false;
let currentGesture = 'none';
let offscreenCreated = false;

// 創建 offscreen document
async function createOffscreenDocument() {
    if (offscreenCreated) {
        console.log('[Background] Offscreen document already exists');
        return;
    }
    
    try {
        // 檢查是否已經存在
        const existingContexts = await chrome.runtime.getContexts({
            contextTypes: ['OFFSCREEN_DOCUMENT' as any]
        });
        
        if (existingContexts.length > 0) {
            console.log('[Background] Found existing offscreen document');
            offscreenCreated = true;
            return;
        }
        
        console.log('[Background] Creating new offscreen document...');
        // 創建新的 offscreen document
        await (chrome as any).offscreen.createDocument({
            url: 'offscreen.html',
            reasons: ['USER_MEDIA' as any],
            justification: 'Camera access for hand gesture detection'
        });
        
        offscreenCreated = true;
        console.log('[Background] Offscreen document created successfully');
    } catch (error) {
        console.error('[Background] Failed to create offscreen document:', error);
        // 如果錯誤是因為已經存在，則標記為已創建
        if (error instanceof Error && error.message.includes('Only a single offscreen')) {
            offscreenCreated = true;
        }
    }
}

// 關閉 offscreen document
async function closeOffscreenDocument() {
    if (!offscreenCreated) {
        console.log('[Background] No offscreen document to close');
        return;
    }
    
    try {
        console.log('[Background] Closing offscreen document...');
        await (chrome as any).offscreen.closeDocument();
        offscreenCreated = false;
        console.log('[Background] Offscreen document closed');
    } catch (error) {
        console.error('[Background] Failed to close offscreen document:', error);
        // 即使關閉失敗也重置狀態
        offscreenCreated = false;
    }
}

// 監聽來自 popup 或 content script 的訊息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.type) {
        case 'TOGGLE_GESTURE_CONTROL':
            const requestedEnabled = message.enabled;
            
            if (requestedEnabled) {
                // 啟動：創建 offscreen document 並開始偵測
                createOffscreenDocument().then(() => {
                    // 等待 offscreen document 載入
                    return new Promise(resolve => setTimeout(resolve, 100));
                }).then(() => {
                    console.log('[Background] Sending START_DETECTION to offscreen');
                    return chrome.runtime.sendMessage({ type: 'START_DETECTION' });
                }).then(() => {
                    console.log('[Background] Gesture detection started');
                    broadcastToAllTabs({ type: 'GESTURE_CONTROL_STATUS', enabled: true });
                    sendResponse({ success: true, enabled: true });
                }).catch((error) => {
                    console.error('[Background] Failed to start:', error);
                    sendResponse({ success: false, error: String(error) });
                });
            } else {
                // 停止：先設置狀態，再嘗試發送停止訊息，最後關閉 offscreen document
                isEnabled = false;
                
                // 嘗試發送停止訊息（可能失敗，因為 offscreen 可能已關閉）
                chrome.runtime.sendMessage({ type: 'STOP_DETECTION' }).catch(() => {
                    // 忽略錯誤，offscreen document 可能已經不存在
                });
                
                // 關閉 offscreen document
                closeOffscreenDocument().then(() => {
                    broadcastToAllTabs({ type: 'GESTURE_CONTROL_STATUS', enabled: false });
                    sendResponse({ success: true, enabled: false });
                }).catch((error) => {
                    console.error('[Background] Failed to close offscreen:', error);
                    // 即使關閉失敗也要通知分頁
                    broadcastToAllTabs({ type: 'GESTURE_CONTROL_STATUS', enabled: false });
                    sendResponse({ success: true, enabled: false });
                });
            }
            
            return true; // 保持 sendResponse 可用
            
        case 'GESTURE_DETECTED':
            // 來自 offscreen document 的手勢
            currentGesture = message.gesture;
            console.log('[Background] Received gesture:', message.gesture, 'position:', message.position, 'isEnabled:', isEnabled);
            if (isEnabled) {
                forwardGestureToActiveTab(message.gesture, message.position);
            }
            sendResponse({ success: true });
            break;
            
        case 'OFFSCREEN_READY':
            console.log('[Background] Offscreen document ready');
            isEnabled = true;
            broadcastToAllTabs({ type: 'GESTURE_CONTROL_STATUS', enabled: true });
            break;
            
        case 'OFFSCREEN_ERROR':
            console.error('Offscreen error:', message.error);
            isEnabled = false;
            break;
            
        case 'OFFSCREEN_STOPPED':
            console.log('Offscreen document stopped');
            break;

        case 'STOP_GESTURE_DETECTION':
            isEnabled = false;
            currentGesture = 'none';
            chrome.runtime.sendMessage({ type: 'STOP_DETECTION' }).catch(() => {});
            closeOffscreenDocument();
            broadcastToAllTabs({ type: 'GESTURE_CONTROL_STATUS', enabled: false });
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
async function forwardGestureToActiveTab(gesture: string, position?: { x: number; y: number }) {
    try {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        if (!activeTab?.id) {
            return;
        }
        
        // 檢查是否是特殊頁面
        if (activeTab.url && (
            activeTab.url.startsWith('chrome://') ||
            activeTab.url.startsWith('chrome-extension://') ||
            activeTab.url.startsWith('edge://') ||
            activeTab.url.startsWith('about:')
        )) {
            return;
        }
        
        // 嘗試發送訊息
        chrome.tabs.sendMessage(activeTab.id, {
            type: 'EXECUTE_GESTURE',
            gesture: gesture,
            position: position
        }).catch(async (error) => {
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
                        gesture: gesture,
                        position: position
                    }).catch(() => {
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
