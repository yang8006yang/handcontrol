import { Camera } from './camera/camera';
import { HandPose } from './models/handpose';
import { GestureRecognizer } from './recognizer/gestureRecognizer';
import { MouseController } from './controller/mouseController';
import { Overlay } from './ui/overlay';

async function main() {
    const statusElement = document.getElementById('status');
    const gestureElement = document.getElementById('gesture');
    
    if (statusElement) statusElement.textContent = '初始化中...';
    
    const camera = new Camera();
    const handPose = new HandPose();
    const gestureRecognizer = new GestureRecognizer();
    const mouseController = new MouseController();
    const overlay = new Overlay();

    // Initialize camera
    if (statusElement) statusElement.textContent = '啟動攝影機...';
    await camera.start();

    // Load hand pose model
    if (statusElement) statusElement.textContent = '載入手勢模型...';
    await handPose.loadModel();

    // Set up gesture recognition
    gestureRecognizer.onGestureRecognized((gesture) => {
        mouseController.handleGesture(gesture);
        overlay.updateGestureDisplay(gesture);
        if (gestureElement) gestureElement.textContent = gesture;
    });

    // Start processing video feed
    if (statusElement) statusElement.textContent = '正在偵測手勢...';
    camera.onFrame(async (frame) => {
        const handPositions = await handPose.predict(frame);
        if (handPositions) {
            gestureRecognizer.recognize(handPositions);
        }
    });

    // Set up UI overlay
    overlay.initialize();
    
    if (statusElement) statusElement.textContent = '運行中';
}

main().catch((error) => {
    console.error('Error initializing the gesture control app:', error);
});