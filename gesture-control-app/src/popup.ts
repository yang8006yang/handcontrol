// Popup Script - 擴充功能彈出視窗的主控制邏輯
import { Camera } from './camera/camera';
import { HandPose } from './models/handpose';
import { GestureRecognizer } from './recognizer/gestureRecognizer';

let isEnabled = false;
let camera: Camera | null = null;
let handPose: HandPose | null = null;
let gestureRecognizer: GestureRecognizer | null = null;

const toggleButton = document.getElementById('toggleButton') as HTMLButtonElement;
const statusElement = document.getElementById('status') as HTMLSpanElement;
const gestureElement = document.getElementById('gesture') as HTMLSpanElement;
const loadingElement = document.getElementById('loading') as HTMLDivElement;
const webcamElement = document.getElementById('webcam') as HTMLVideoElement;

// 初始化
async function init() {
    // 讀取儲存的狀態
    const result = await chrome.storage.local.get(['enabled']);
    isEnabled = result.enabled || false;
    updateUI();
    
    // 設定按鈕事件
    toggleButton.addEventListener('click', toggleGestureControl);
}

// 切換手勢控制
async function toggleGestureControl() {
    isEnabled = !isEnabled;
    
    await chrome.storage.local.set({ enabled: isEnabled });
    
    // 通知 background script
    chrome.runtime.sendMessage({
        type: 'TOGGLE_GESTURE_CONTROL',
        enabled: isEnabled
    });
    
    if (isEnabled) {
        await startGestureDetection();
    } else {
        stopGestureDetection();
    }
    
    updateUI();
}

// 開始手勢偵測
async function startGestureDetection() {
    try {
        statusElement.textContent = '啟動中...';
        
        // 初始化攝影機
        camera = new Camera('webcam');
        await camera.start();
        loadingElement.style.display = 'none';
        webcamElement.style.display = 'block';
        
        // 設置 canvas 用於繪製骨架
        const canvas = document.getElementById('canvas') as HTMLCanvasElement;
        const canvasCtx = canvas.getContext('2d')!;
        canvas.width = webcamElement.videoWidth || 640;
        canvas.height = webcamElement.videoHeight || 480;
        canvas.style.display = 'block';
        
        // 載入手勢模型
        handPose = new HandPose();
        await handPose.loadModel();
        
        // 初始化手勢辨識器
        gestureRecognizer = new GestureRecognizer();
        let lastGestureTime = 0;
        const gestureThrottle = 300; // 防抖動：300ms 內只發送一次
        
        gestureRecognizer.onGestureRecognized((gesture) => {
            const now = Date.now();
            if (now - lastGestureTime > gestureThrottle) {
                gestureElement.textContent = gesture;
                lastGestureTime = now;
                
                // 發送手勢到 background script
                chrome.runtime.sendMessage({
                    type: 'GESTURE_DETECTED',
                    gesture: gesture
                }).catch(() => {});
            }
        });
        
        // 開始處理影像
        statusElement.textContent = '運行中 - 可關閉此視窗';
        let frameCount = 0;
        let handDetectedCount = 0;
        camera.onFrame(async (videoElement) => {
            if (handPose && gestureRecognizer && isEnabled) {
                const results = await handPose.predict(videoElement);
                frameCount++;
                
                // 清空 canvas
                canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
                
                if (results) {
                    handDetectedCount++;
                    // 繪製手部骨架
                    drawHandLandmarks(canvasCtx, results, canvas.width, canvas.height);
                }
                
                if (frameCount % 30 === 0) {
                    handDetectedCount = 0;
                }
                
                if (results) {
                    await gestureRecognizer.recognize(results);
                }
            }
        }, 50); // 降低到 50ms 提升反應速度
        
    } catch (error) {
        console.error('Error starting gesture detection:', error);
        statusElement.textContent = '錯誤：' + (error as Error).message;
        isEnabled = false;
        updateUI();
    }
}

// 停止手勢偵測
function stopGestureDetection() {
    // 通知 background 停止
    chrome.runtime.sendMessage({
        type: 'STOP_GESTURE_DETECTION'
    }).catch(() => {});
    
    // 清理 popup 的資源
    if (camera) {
        camera.stop();
        camera = null;
    }
    
    handPose = null;
    gestureRecognizer = null;
    
    webcamElement.style.display = 'none';
    loadingElement.style.display = 'block';
    loadingElement.textContent = '已停止';
    
    gestureElement.textContent = '無';
    statusElement.textContent = '未啟動';
}

// 更新 UI
function updateUI() {
    if (isEnabled) {
        toggleButton.textContent = '停止手勢控制';
        toggleButton.className = 'toggle-button active';
    } else {
        toggleButton.textContent = '啟動手勢控制';
        toggleButton.className = 'toggle-button inactive';
        statusElement.textContent = '未啟動';
    }
}

// 彈窗關閉時保持手勢偵測運行
window.addEventListener('beforeunload', () => {
    // 不停止攝影機，讓 background 繼續運行
    // 注意：由於瀏覽器限制，popup 關閉後攝影機會被強制停止
    // 用戶需要保持 popup 開啟或使用 offscreen document (Chrome 109+)
});

// 繪製手部關鍵點和骨架
function drawHandLandmarks(ctx: CanvasRenderingContext2D, results: any, width: number, height: number) {
    if (!results || !results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
        return;
    }

    const landmarks = results.multiHandLandmarks[0];
    
    // MediaPipe 手部連線定義（骨架）
    const connections = [
        [0, 1], [1, 2], [2, 3], [3, 4],           // 拇指
        [0, 5], [5, 6], [6, 7], [7, 8],           // 食指
        [0, 9], [9, 10], [10, 11], [11, 12],      // 中指
        [0, 13], [13, 14], [14, 15], [15, 16],    // 無名指
        [0, 17], [17, 18], [18, 19], [19, 20],    // 小指
        [5, 9], [9, 13], [13, 17]                 // 手掌
    ];

    // 繪製連線（骨架）
    ctx.strokeStyle = '#00FF00';
    ctx.lineWidth = 2;
    connections.forEach(([start, end]) => {
        const startPoint = landmarks[start];
        const endPoint = landmarks[end];
        
        ctx.beginPath();
        ctx.moveTo(startPoint.x * width, startPoint.y * height);
        ctx.lineTo(endPoint.x * width, endPoint.y * height);
        ctx.stroke();
    });

    // 繪製關鍵點（節點）
    landmarks.forEach((landmark: any, index: number) => {
        const x = landmark.x * width;
        const y = landmark.y * height;
        
        // 根據不同手指使用不同顏色
        if (index === 0) {
            ctx.fillStyle = '#FF0000'; // 手腕：紅色
        } else if (index <= 4) {
            ctx.fillStyle = '#FF00FF'; // 拇指：紫色
        } else if (index <= 8) {
            ctx.fillStyle = '#00FFFF'; // 食指：青色
        } else if (index <= 12) {
            ctx.fillStyle = '#FFFF00'; // 中指：黃色
        } else if (index <= 16) {
            ctx.fillStyle = '#FFA500'; // 無名指：橙色
        } else {
            ctx.fillStyle = '#FFC0CB'; // 小指：粉色
        }
        
        ctx.beginPath();
        ctx.arc(x, y, index === 0 ? 8 : 5, 0, 2 * Math.PI);
        ctx.fill();
        
        // 繪製指尖編號
        if ([4, 8, 12, 16, 20].includes(index)) {
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '10px Arial';
            ctx.fillText(index.toString(), x + 8, y + 4);
        }
    });
}

// 啟動 - 確保在 DOM 載入後執行
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        init().catch(error => {
            console.error('Gesture control init error:', error);
        });
    });
} else {
    init().catch(error => {
        console.error('Gesture control init error:', error);
    });
}

export {};
