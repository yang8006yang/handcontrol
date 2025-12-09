// Content Script - 注入到所有網頁，執行實際的頁面操作

let isGestureControlEnabled = false;
let cursorOverlay: HTMLDivElement | null = null;
let virtualCursorX = window.innerWidth / 2;
let virtualCursorY = window.innerHeight / 2;

// 監聽來自 background 或 popup 的訊息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('Content script received message:', message);

    switch (message.type) {
        case 'GESTURE_CONTROL_STATUS':
            isGestureControlEnabled = message.enabled;
            if (message.enabled) {
                showCursorOverlay();
            } else {
                hideCursorOverlay();
            }
            break;

        case 'EXECUTE_GESTURE':
            if (isGestureControlEnabled) {
                handleGesture(message.gesture);
            }
            break;

        case 'BROWSER_ACTION':
            handleBrowserAction(message.action);
            break;
    }

    sendResponse({ success: true });
    return true;
});

// 處理手勢
function handleGesture(gesture: string) {
    console.log('Handling gesture:', gesture);

    switch (gesture) {
        case 'pinch':
            simulateClick(virtualCursorX, virtualCursorY);
            break;

        case 'swipe-left':
            moveCursor(-100, 0);
            break;

        case 'swipe-right':
            moveCursor(100, 0);
            break;

        case 'swipe-up':
            moveCursor(0, -100);
            scrollPage(-200);
            break;

        case 'swipe-down':
            moveCursor(0, 100);
            scrollPage(200);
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
    if (!cursorOverlay) {
        cursorOverlay = document.createElement('div');
        cursorOverlay.id = 'gesture-cursor-overlay';
        cursorOverlay.style.cssText = `
            position: fixed;
            width: 20px;
            height: 20px;
            border: 2px solid #00ff00;
            border-radius: 50%;
            pointer-events: none;
            z-index: 999999;
            transition: all 0.1s ease;
            box-shadow: 0 0 10px rgba(0, 255, 0, 0.5);
        `;
        document.body.appendChild(cursorOverlay);
    }
    updateCursorOverlay();
    cursorOverlay.style.display = 'block';
}

// 隱藏游標覆蓋層
function hideCursorOverlay() {
    if (cursorOverlay) {
        cursorOverlay.style.display = 'none';
    }
}

// 更新游標位置
function updateCursorOverlay() {
    if (cursorOverlay) {
        cursorOverlay.style.left = `${virtualCursorX}px`;
        cursorOverlay.style.top = `${virtualCursorY}px`;
        cursorOverlay.style.transform = 'translate(-50%, -50%)';
    }
}

// 初始化 - 通知 background script 此分頁已準備好
console.log('✅ Gesture Control Content Script loaded');

// 向 background 請求當前狀態
chrome.runtime.sendMessage({ type: 'GET_STATUS' }).then((response) => {
    if (response?.enabled) {
        isGestureControlEnabled = true;
        showCursorOverlay();
        console.log('✅ Gesture control is already enabled');
    }
}).catch(() => {
    // 忽略錯誤
});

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
