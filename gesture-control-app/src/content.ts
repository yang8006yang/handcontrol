// Content Script - 注入到所有網頁，執行實際的頁面操作

import { CursorOverlay } from './ui/overlay';

let isGestureControlEnabled = false;
let cursorOverlay: CursorOverlay | null = null;
let virtualCursorX = window.innerWidth / 2;
let virtualCursorY = window.innerHeight / 2;
let isPointerMode = false;

// 監聽來自 background 或 popup 的訊息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.type) {
        case 'GESTURE_CONTROL_STATUS':
            isGestureControlEnabled = message.enabled;
            console.log('[Content] Gesture control status changed:', message.enabled);
            if (message.enabled) {
                // 初始化虛擬游標
                if (!cursorOverlay) {
                    console.log('[Content] Creating new CursorOverlay');
                    cursorOverlay = new CursorOverlay();
                } else {
                    console.log('[Content] CursorOverlay already exists');
                }
            } else {
                // 清理虛擬游標
                if (cursorOverlay) {
                    console.log('[Content] Destroying CursorOverlay');
                    cursorOverlay.destroy();
                    cursorOverlay = null;
                }
                isPointerMode = false;
            }
            sendResponse({ received: true });
            break;

        case 'EXECUTE_GESTURE':
            if (isGestureControlEnabled) {
                handleGesture(message.gesture, message.position);
            }
            sendResponse({ executed: true });
            break;

        case 'BROWSER_ACTION':
            handleBrowserAction(message.action);
            break;
    }

    sendResponse({ success: true });
    return true;
});

// 處理手勢
function handleGesture(gesture: string, position?: { x: number; y: number }) {
    console.log(`[Content] 執行手勢: ${gesture}`, position);
    console.log('[Content] cursorOverlay:', cursorOverlay ? 'exists' : 'null');
    console.log('[Content] isPointerMode:', isPointerMode);

    switch (gesture) {
        case 'pointer':
            console.log('[Content] Handling pointer gesture');
            // 進入 Pointer 模式
            if (!isPointerMode) {
                console.log('[Content] Entering pointer mode');
                isPointerMode = true;
                if (cursorOverlay) {
                    cursorOverlay.show();
                } else {
                    console.error('[Content] cursorOverlay is null!');
                }
            }
            // 更新游標位置
            if (cursorOverlay && position) {
                console.log('[Content] Updating cursor position:', position);
                cursorOverlay.updatePosition(position.x, position.y);
            } else {
                console.warn('[Content] Cannot update position - overlay or position missing');
            }
            break;

        case 'pinch':
            // 在 Pointer 模式下執行點擊
            if (isPointerMode && cursorOverlay) {
                cursorOverlay.simulateClick();
                simulateClickAtCursor();
            }
            break;

        case 'fist':
            // 退出 Pointer 模式
            if (isPointerMode) {
                console.log('[Content] Exit pointer mode');
                isPointerMode = false;
                if (cursorOverlay) {
                    cursorOverlay.hide();
                }
            }
            break;

        case 'swipe-left':
            // 左滑（可以用於其他功能）
            break;

        case 'swipe-right':
            // 右滑（可以用於其他功能）
            break;

        case 'scroll-up':
            console.log('[Content] Scroll up');
            scrollPage(-300);
            break;

        case 'scroll-down':
            console.log('[Content] Scroll down');
            scrollPage(300);
            break;

        case 'open-palm':
            // 可以用來停止或重置
            break;

        case 'fist':
            // 可以用來切換功能
            break;

        case 'point':
            // 精確控制模式
            break;
    }
}

// 處理瀏覽器操作
function handleBrowserAction(action: string) {
    switch (action) {
        case 'scroll-up':
            scrollPage(-300);
            break;

        case 'scroll-down':
            scrollPage(300);
            break;

        case 'back':
            window.history.back();
            break;

        case 'forward':
            window.history.forward();
            break;
    }
}

// 移動虛擬游標
function moveCursor(deltaX: number, deltaY: number) {
    virtualCursorX = Math.max(0, Math.min(window.innerWidth, virtualCursorX + deltaX));
    virtualCursorY = Math.max(0, Math.min(window.innerHeight, virtualCursorY + deltaY));
    
    updateCursorOverlay();
}

// 模擬點擊
function simulateClick(x: number, y: number) {
    const element = document.elementFromPoint(x, y);
    if (element) {
        // 觸發點擊事件
        element.dispatchEvent(new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            clientX: x,
            clientY: y
        }));

        // 視覺回饋
        showClickFeedback(x, y);
    }
}

/**
 * 在虛擬游標位置模擬點擊
 */
function simulateClickAtCursor() {
    const cursor = document.getElementById('gesture-virtual-cursor');
    if (!cursor) return;

    const rect = cursor.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    const element = document.elementFromPoint(x, y);
    if (element) {
        element.dispatchEvent(new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            view: window,
            clientX: x,
            clientY: y
        }));
    }
}

// 顯示點擊回饋動畫
function showClickFeedback(x: number, y: number) {
    const feedback = document.createElement('div');
    feedback.style.cssText = `
        position: fixed;
        left: ${x}px;
        top: ${y}px;
        width: 20px;
        height: 20px;
        border: 2px solid #00ff00;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        pointer-events: none;
        z-index: 999999;
        animation: clickPulse 0.5s ease-out;
    `;
    
    const style = document.createElement('style');
    style.textContent = `
        @keyframes clickPulse {
            0% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
            100% { transform: translate(-50%, -50%) scale(2); opacity: 0; }
        }
    `;
    document.head.appendChild(style);
    document.body.appendChild(feedback);
    
    setTimeout(() => {
        feedback.remove();
        style.remove();
    }, 500);
}

// 滾動頁面
function scrollPage(amount: number) {
    window.scrollBy({
        top: amount,
        behavior: 'smooth'
    });
}

// 顯示游標覆蓋層
function showCursorOverlay() {
    if (cursorOverlay) {
        cursorOverlay.show();
    }
}

// 隱藏游標覆蓋層
function hideCursorOverlay() {
    if (cursorOverlay) {
        cursorOverlay.hide();
    }
}

// 更新游標位置
function updateCursorOverlay() {
    if (cursorOverlay) {
        cursorOverlay.updatePosition(virtualCursorX, virtualCursorY);
    }
}

// 初始化 - 通知 background script 此分頁已準備好
// 向 background 請求當前狀態
chrome.runtime.sendMessage({ type: 'GET_STATUS' }).then((response) => {
    if (response?.enabled) {
        isGestureControlEnabled = true;
        showCursorOverlay();
    }
}).catch(() => {});

// 在頁面上顯示一個小提示表示 content script 已載入
const indicator = document.createElement('div');
indicator.textContent = '🤚';
indicator.style.cssText = `
    position: fixed;
    bottom: 10px;
    right: 10px;
    background: #00ff00;
    color: #000;
    padding: 5px 10px;
    border-radius: 20px;
    font-size: 12px;
    z-index: 999999;
    opacity: 0.7;
`;
document.body.appendChild(indicator);
setTimeout(() => indicator.remove(), 2000);

export {};
