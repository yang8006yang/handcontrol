import { HandResults, HandLandmark } from '../models/handpose';
import { GestureType, HandData } from '../types';

export class GestureRecognizer {
    private recognizedGestures: string[];
    private callback?: (gesture: string) => void;
    private previousPositions: Map<string, HandLandmark> = new Map();

    constructor() {
        this.recognizedGestures = [];
    }

    // Register a callback for gesture recognition
    public onGestureRecognized(cb: (gesture: string) => void): void {
        this.callback = cb;
    }

    // Expose recognize as a public method
    public async recognize(results: HandResults): Promise<string[]> {
        if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
            return [];
        }

        const gestures: string[] = [];
        
        for (let i = 0; i < results.multiHandLandmarks.length; i++) {
            const landmarks = results.multiHandLandmarks[i];
            const handedness = results.multiHandedness?.[i]?.label || 'Unknown';
            
            const gesture = this.processRecognition({ landmarks, handedness });
            if (gesture !== 'none') {
                gestures.push(gesture);
            }
        }

        this.recognizedGestures = gestures;
        if (gestures.length && this.callback) {
            this.callback(gestures[0]);
        }
        return gestures;
    }

    private lastHandPosition: {x: number, y: number, time: number} | null = null;
    private lastHandSize: number | null = null;

    private processRecognition(handData: HandData): GestureType {
        const { landmarks } = handData;
        
        // 使用真正的 21 個 MediaPipe 關鍵點
        // 0: 手腕, 4: 拇指尖, 8: 食指尖, 12: 中指尖, 16: 無名指尖, 20: 小指尖
        const wrist = landmarks[0];
        const thumb = landmarks[4];
        const index = landmarks[8];
        const middle = landmarks[12];
        const ring = landmarks[16];
        const pinky = landmarks[20];

        // 手掌中心
        const palmX = (wrist.x + middle.x) / 2;
        const palmY = (wrist.y + middle.y) / 2;

        // 手的大小
        const handSize = Math.sqrt(
            Math.pow(middle.x - wrist.x, 2) + 
            Math.pow(middle.y - wrist.y, 2)
        );

        const now = Date.now();
        let moveX = 0, moveY = 0;

        if (this.lastHandPosition) {
            const dt = now - this.lastHandPosition.time;
            if (dt > 0 && dt < 500) {
                moveX = (palmX - this.lastHandPosition.x) / (dt / 1000);
                moveY = (palmY - this.lastHandPosition.y) / (dt / 1000);
            }
        }

        this.lastHandPosition = { x: palmX, y: palmY, time: now };
        this.lastHandSize = handSize;

        // 獲取關鍵點
        const thumbTip = landmarks[4];
        const thumbKnuckle = landmarks[2];
        const indexTip = landmarks[8];
        const indexKnuckle = landmarks[6];
        const middleTip = landmarks[12];
        const middleKnuckle = landmarks[10];
        const ringTip = landmarks[16];
        const ringKnuckle = landmarks[14];
        const pinkyTip = landmarks[20];
        const pinkyKnuckle = landmarks[18];

        // 計算每根手指是否彎曲（指尖低於指節）
        const thumbBent = thumbTip.y > thumbKnuckle.y;
        const indexBent = indexTip.y > indexKnuckle.y;
        const middleBent = middleTip.y > middleKnuckle.y;
        const ringBent = ringTip.y > ringKnuckle.y;
        const pinkyBent = pinkyTip.y > pinkyKnuckle.y;

        const bentFingers = [indexBent, middleBent, ringBent, pinkyBent].filter(b => b).length;
        
        // 計算拇指和食指的距離（用於 Pinch）
        const thumbIndexDist = this.calculateDistance(thumbTip, indexTip);
        
        // Pinch（捏合）：拇指和食指靠近，其他手指可能彎曲或伸直
        const isPinch = thumbIndexDist < 0.05;
        
        // Fist（握拳）：所有手指（包括拇指）都彎曲
        const isFist = bentFingers >= 3 && thumbBent && !isPinch;
        
        // 張開手掌：所有手指都伸直
        const isOpen = !indexBent && !middleBent && !ringBent && !pinkyBent && !thumbBent;

        // 優先檢查靜態手勢（不需要移動）
        
        // Pinch（捏合）：拇指和食指靠近 - 最高優先級
        if (isPinch) {
            return 'pinch';
        }

        // Pointer（指標）：食指伸直，其他手指彎曲 - 高優先級
        if (this.isPointerGesture(landmarks)) {
            return 'pointer';
        }

        // Fist（握拳）：所有手指彎曲
        if (isFist) {
            return 'fist';
        }

        // 張開手掌
        if (isOpen) {
            return 'open-palm';
        }

        // 滑動手勢（需要移動）
        const moveThreshold = 1.5;
        if (Math.abs(moveX) > moveThreshold || Math.abs(moveY) > moveThreshold) {
            if (Math.abs(moveX) > Math.abs(moveY)) {
                return moveX > 0 ? 'swipe-right' : 'swipe-left';
            } else {
                return moveY > 0 ? 'swipe-down' : 'swipe-up';
            }
       }

        return 'none';
    }

    /**
     * 檢測 Pointer 手勢（食指伸直用於控制游標）
     */
    private isPointerGesture(landmarks: HandLandmark[]): boolean {
        // 食指伸直：指尖在指節上方
        const indexStraight = landmarks[8].y < landmarks[6].y;
        
        // 中指、無名指、小指彎曲：指尖在指節下方
        const middleBent = landmarks[12].y > landmarks[10].y;
        const ringBent = landmarks[16].y > landmarks[14].y;
        const pinkyBent = landmarks[20].y > landmarks[18].y;
        
        // 至少有 2 根手指彎曲
        const bentCount = [middleBent, ringBent, pinkyBent].filter(b => b).length;
        
        // 拇指和食指距離不能太近（排除 pinch）
        const thumbTip = landmarks[4];
        const indexTip = landmarks[8];
        const thumbIndexDist = this.calculateDistance(thumbTip, indexTip);
        const notPinching = thumbIndexDist > 0.08;
        
        return indexStraight && bentCount >= 2 && notPinching;
    }

    private isPinch(landmarks: HandLandmark[]): boolean {
        // 拇指尖 (4) 和食指尖 (8) 的距離
        const thumbTip = landmarks[4];
        const indexTip = landmarks[8];
        const distance = this.calculateDistance(thumbTip, indexTip);
        return distance < 0.05; // 閾值可調整
    }

    private isFist(landmarks: HandLandmark[]): boolean {
        // 所有指尖都彎曲（接近手掌）
        const fingerTips = [8, 12, 16, 20]; // 食指、中指、無名指、小指尖
        const palm = landmarks[0]; // 手腕作為參考
        
        return fingerTips.every(tip => {
            const distance = this.calculateDistance(landmarks[tip], palm);
            return distance < 0.15;
        });
    }

    private isOpenPalm(landmarks: HandLandmark[]): boolean {
        // 所有指尖都伸展（遠離手掌）
        const fingerTips = [8, 12, 16, 20];
        const palm = landmarks[0];
        
        return fingerTips.every(tip => {
            const distance = this.calculateDistance(landmarks[tip], palm);
            return distance > 0.2;
        });
    }

    private isPointing(landmarks: HandLandmark[]): boolean {
        // 只有食指伸展，其他指頭彎曲
        const indexTip = landmarks[8];
        const palm = landmarks[0];
        const indexDistance = this.calculateDistance(indexTip, palm);
        
        const otherFingers = [12, 16, 20];
        const othersClose = otherFingers.every(tip => {
            const distance = this.calculateDistance(landmarks[tip], palm);
            return distance < 0.15;
        });
        
        return indexDistance > 0.2 && othersClose;
    }

    private detectSwipe(landmarks: HandLandmark[]): GestureType {
        const indexTip = landmarks[8];
        const key = 'index_tip';
        
        if (!this.previousPositions.has(key)) {
            this.previousPositions.set(key, indexTip);
            return 'none';
        }
        
        const prev = this.previousPositions.get(key)!;
        const deltaX = indexTip.x - prev.x;
        const deltaY = indexTip.y - prev.y;
        
        this.previousPositions.set(key, indexTip);
        
        const threshold = 0.1;
        
        if (Math.abs(deltaX) > threshold) {
            return deltaX > 0 ? 'swipe-right' : 'swipe-left';
        }
        
        if (Math.abs(deltaY) > threshold) {
            return deltaY > 0 ? 'swipe-down' : 'swipe-up';
        }
        
        return 'none';
    }

    private calculateDistance(p1: HandLandmark, p2: HandLandmark): number {
        const dx = p1.x - p2.x;
        const dy = p1.y - p2.y;
        const dz = (p1.z || 0) - (p2.z || 0);
        return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }

    public getRecognizedGestures(): string[] {
        return this.recognizedGestures;
    }

    public clearRecognizedGestures(): void {
        this.recognizedGestures = [];
    }
}