// Offscreen document for persistent camera access
import { Camera } from './camera/camera';
import { HandPose } from './models/handpose';
import { GestureRecognizer } from './recognizer/gestureRecognizer';

let camera: Camera | null = null;
let handPose: HandPose | null = null;
let gestureRecognizer: GestureRecognizer | null = null;
let isRunning = false;

let lastGesture = 'none';
let lastGestureTime = 0;
const GESTURE_DEBOUNCE = 300; // ms

// 初始化並開始偵測
async function startDetection() {
    if (isRunning) {
        console.log('[Offscreen] Already running');
        return;
    }
    
    try {
        console.log('[Offscreen] Initializing camera...');
        
        // 清理舊的資源
        if (camera) {
            camera.stop();
            camera = null;
        }
        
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
        
        // 使用 camera.onFrame 來處理每一幀
        camera.onFrame(async (videoElement) => {
            if (!handPose || !gestureRecognizer || !isRunning) return;
            
            try {
                const results = await handPose.predict(videoElement);
                
                if (results && results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
                    const landmarks = results.multiHandLandmarks[0];
                    
                    // 取得食指指尖位置（關鍵點 8）
                    const indexFingerTip = landmarks[8];
                    const position = {
                        x: indexFingerTip.x,
                        y: indexFingerTip.y
                    };
                    
                    // 取得手勢（返回 string[] 陣列）
                    const gestures = await gestureRecognizer.recognize(results);
                    
                    if (gestures && gestures.length > 0) {
                        const gesture = gestures[0]; // 取第一個手勢
                        const now = Date.now();
                        
                        // Pointer 手勢持續發送位置更新（不做防抖動）
                        if (gesture === 'pointer') {
                            console.log('[Offscreen] Pointer at:', position);
                            chrome.runtime.sendMessage({
                                type: 'GESTURE_DETECTED',
                                gesture: gesture,
                                position: position
                            }).catch(() => {});
                            lastGesture = gesture;
                        }
                        // 其他手勢使用防抖動
                        else if (gesture !== lastGesture || now - lastGestureTime > GESTURE_DEBOUNCE) {
                            console.log('[Offscreen] Gesture:', gesture);
                            chrome.runtime.sendMessage({
                                type: 'GESTURE_DETECTED',
                                gesture: gesture,
                                position: position
                            }).catch(() => {});
                            lastGesture = gesture;
                            lastGestureTime = now;
                        }
                    }
                }
            } catch (error) {
                console.error('[Offscreen] Frame processing error:', error);
            }
        }, 50); // 50ms = 20 fps
        
        // 通知 background 已啟動
        chrome.runtime.sendMessage({
            type: 'OFFSCREEN_READY'
        });
        
        console.log('[Offscreen] Detection started successfully');
        
    } catch (error) {
        console.error('[Offscreen] Failed to start detection:', error);
        isRunning = false;
        
        // 清理資源
        if (camera) {
            camera.stop();
            camera = null;
        }
        handPose = null;
        gestureRecognizer = null;
        
        chrome.runtime.sendMessage({
            type: 'OFFSCREEN_ERROR',
            error: String(error)
        }).catch(() => {});
    }
}

// 停止偵測
function stopDetection() {
    console.log('[Offscreen] Stopping detection...');
    isRunning = false;
    
    if (camera) {
        camera.stop();
        camera = null;
    }
    
    handPose = null;
    gestureRecognizer = null;
    
    chrome.runtime.sendMessage({
        type: 'OFFSCREEN_STOPPED'
    }).catch(() => {});
    
    console.log('[Offscreen] Detection stopped');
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

async function processFrame() {
    if (!isRunning || !camera || !handPose) return;

    try {
        const videoElement = camera.getVideoElement();
        const results = await handPose.predict(videoElement);
        
        if (results) {
            const gesture = await gestureRecognizer.recognize(results);
            
            // 獲取食指尖端位置（第8個landmark）
            const indexFingerTip = results.landmarks[8];
            const position = {
                x: indexFingerTip.x,
                y: indexFingerTip.y
            };
            
            const now = Date.now();
            
            // Pointer 手勢持續發送位置更新
            if (gesture === 'pointer') {
                chrome.runtime.sendMessage({
                    type: 'GESTURE_DETECTED',
                    gesture: gesture,
                    position: position
                });
                lastGesture = gesture;
            }
            // 其他手勢使用防抖動
            else if (gesture !== lastGesture || now - lastGestureTime > GESTURE_DEBOUNCE) {
                chrome.runtime.sendMessage({
                    type: 'GESTURE_DETECTED',
                    gesture: gesture,
                    position: position
                });
                lastGesture = gesture;
                lastGestureTime = now;
            }
        }
    } catch (error) {
        console.error('[Offscreen] Frame processing error:', error);
    }

    if (isRunning) {
        setTimeout(processFrame, 50);
    }
}

console.log('Offscreen document loaded');
