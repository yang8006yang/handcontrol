// Offscreen document for persistent camera access
import { Camera } from './camera/camera';
import { HandPose } from './models/handpose';
import { GestureRecognizer } from './recognizer/gestureRecognizer';

let camera: Camera | null = null;
let handPose: HandPose | null = null;
let gestureRecognizer: GestureRecognizer | null = null;
let isRunning = false;

// 初始化並開始偵測
async function startDetection() {
    if (isRunning) return;
    
    try {
        console.log('[Offscreen] Initializing camera...');
        
        // 初始化攝影機（不傳入 ID，讓它自動創建）
        camera = new Camera();
        await camera.start();
        
        console.log('[Offscreen] Camera started, loading HandPose model...');
        
        // 初始化 HandPose
        handPose = new HandPose();
        await handPose.loadModel();
        
        console.log('[Offscreen] HandPose loaded, initializing gesture recognizer...');
        
        // 初始化手勢辨識器並設置回調
        gestureRecognizer = new GestureRecognizer();
        gestureRecognizer.onGestureRecognized((gesture) => {
            console.log('[Offscreen] Detected gesture:', gesture);
            // 發送手勢到 background
            chrome.runtime.sendMessage({
                type: 'GESTURE_DETECTED',
                gesture: gesture
            }).catch(error => {
                console.error('[Offscreen] Failed to send gesture:', error);
            });
        });
        
        isRunning = true;
        
        console.log('[Offscreen] Starting frame processing...');
        
        // 使用 camera.onFrame 來處理每一幀（與 popup.ts 相同的方式）
        camera.onFrame(async (videoElement) => {
            if (handPose && gestureRecognizer && isRunning) {
                const results = await handPose.predict(videoElement);
                if (results) {
                    await gestureRecognizer.recognize(results);
                }
            }
        }, 50); // 50ms = 20 fps
        
        // 通知 background 已啟動
        chrome.runtime.sendMessage({
            type: 'OFFSCREEN_READY'
        });
        
        console.log('[Offscreen] Detection started successfully');
        
    } catch (error) {
        console.error('[Offscreen] Failed to start detection:', error);
        chrome.runtime.sendMessage({
            type: 'OFFSCREEN_ERROR',
            error: String(error)
        });
    }
}

// 停止偵測
function stopDetection() {
    isRunning = false;
    
    if (camera) {
        camera.stop();
        camera = null;
    }
    
    handPose = null;
    gestureRecognizer = null;
    
    chrome.runtime.sendMessage({
        type: 'OFFSCREEN_STOPPED'
    });
}

// 不再需要 detectLoop，因為使用 camera.onFrame()

// 監聽來自 background 的訊息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('[Offscreen] Received message:', message.type);
    
    switch (message.type) {
        case 'START_DETECTION':
            console.log('[Offscreen] Starting detection...');
            startDetection().then(() => {
                console.log('[Offscreen] Detection started successfully');
                sendResponse({ success: true });
            }).catch((error) => {
                console.error('[Offscreen] Failed to start detection:', error);
                sendResponse({ success: false, error: String(error) });
            });
            return true; // 保持 sendResponse 可用
            
        case 'STOP_DETECTION':
            console.log('[Offscreen] Stopping detection...');
            stopDetection();
            sendResponse({ success: true });
            break;
            
        case 'GET_STATUS':
            sendResponse({ isRunning });
            break;
    }
});

console.log('Offscreen document loaded');
