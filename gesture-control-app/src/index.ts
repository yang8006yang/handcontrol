import { Camera } from './camera/camera';
import { HandPose } from './models/handpose';
import { GestureRecognizer } from './recognizer/gestureRecognizer';
import { MouseController } from './controller/mouseController';
import { Overlay } from './ui/overlay';

async function main() {
    const camera = new Camera();
    const handPose = new HandPose();
    const gestureRecognizer = new GestureRecognizer();
    const mouseController = new MouseController();
    const overlay = new Overlay();

    // Initialize camera
    await camera.start();

    // Load hand pose model
    await handPose.loadModel();

    // Set up gesture recognition
    gestureRecognizer.onGestureRecognized((gesture) => {
        mouseController.handleGesture(gesture);
        overlay.updateGestureDisplay(gesture);
    });

    // Start processing video feed
    camera.onFrame(async (frame) => {
        const handPositions = await handPose.predict(frame);
        gestureRecognizer.recognize(handPositions);
    });

    // Set up UI overlay
    overlay.initialize();
}

main().catch((error) => {
    console.error('Error initializing the gesture control app:', error);
});