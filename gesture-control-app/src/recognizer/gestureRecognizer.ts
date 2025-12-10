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
        const indexBent = indexTip.y > indexKnuckle.y;
        const middleBent = middleTip.y > middleKnuckle.y;
        const ringBent = ringTip.y > ringKnuckle.y;
        const pinkyBent = pinkyTip.y > pinkyKnuckle.y;

        const bentFingers = [indexBent, middleBent, ringBent, pinkyBent].filter(b => b).length;
        const straightFingers = 4 - bentFingers;
        
        // 計算拇指和食指的距離（用於 Pinch 和 Fist）
        const thumbIndexDist = this.calculateDistance(thumbTip, indexTip);
        
        // Pinch（捏合）：拇指和食指靠近
        const isPinch = thumbIndexDist < 0.05;
        
        // Fist（握拳）：所有手指都彎曲收攏
        // 方法1: 檢查所有指尖是否接近手掌中心
        const palmCenter = {
            x: (wrist.x + middle.x) / 2,
            y: (wrist.y + middle.y) / 2
        };
        
        const thumbToPalm = this.calculateDistance(thumbTip, palmCenter);
        const indexToPalm = this.calculateDistance(indexTip, palmCenter);
        const middleToPalm = this.calculateDistance(middleTip, palmCenter);
        const ringToPalm = this.calculateDistance(ringTip, palmCenter);
        const pinkyToPalm = this.calculateDistance(pinkyTip, palmCenter);
        
        // 握拳時所有指尖都會接近手掌中心
        const fistThreshold = handSize * 0.8; // 放寬閾值
        const allFingersClose = 
            thumbToPalm < fistThreshold &&
            indexToPalm < fistThreshold &&
            middleToPalm < fistThreshold &&
            ringToPalm < fistThreshold &&
            pinkyToPalm < fistThreshold;
        
        // 握拳必須非常緊密（所有指尖距離手掌都很近），且不能是正在做滾動手勢
        // 使用更嚴格的閾值避免與滾動手勢衝突
        const veryTightFist = allFingersClose && 
            thumbToPalm < fistThreshold * 0.7 && // 拇指必須特別靠近
            indexToPalm < fistThreshold * 0.7;   // 食指必須特別靠近
        
        const isFist = veryTightFist && !isPinch;
        
        // 詳細調試
        if (bentFingers >= 3) {
            console.log(`[GestureRecognizer] Fist check:
                bent: ${bentFingers}/4
                indexBent: ${indexBent}
                handSize: ${handSize.toFixed(3)}
                threshold: ${fistThreshold.toFixed(3)}
                thumbToPalm: ${thumbToPalm.toFixed(3)} (${thumbToPalm < fistThreshold ? '✓' : '✗'})
                indexToPalm: ${indexToPalm.toFixed(3)} (${indexToPalm < fistThreshold ? '✓' : '✗'})
                middleToPalm: ${middleToPalm.toFixed(3)} (${middleToPalm < fistThreshold ? '✓' : '✗'})
                ringToPalm: ${ringToPalm.toFixed(3)} (${ringToPalm < fistThreshold ? '✓' : '✗'})
                pinkyToPalm: ${pinkyToPalm.toFixed(3)} (${pinkyToPalm < fistThreshold ? '✓' : '✗'})
                allClose: ${allFingersClose}
                isPinch: ${isPinch}
                => isFist: ${isFist}`);
        }
        
        // 檢測四指伸直/彎曲（用於滾動）
        const fourFingersStraight = straightFingers >= 3; // 至少3根手指伸直
        const fourFingersBent = bentFingers >= 3; // 至少3根手指彎曲

        // 優先檢查靜態手勢
        
        // Pinch（捏合）：拇指和食指靠近 - 最高優先級
        if (isPinch) {
            return 'pinch';
        }

        // Pointer（指標）：食指伸直，其他手指彎曲 - 高優先級
        if (this.isPointerGesture(landmarks)) {
            return 'pointer';
        }

        // 檢測四指伸直/彎曲的動態變化（用於滾動）- 在 Fist 之前檢查
        const scrollGesture = this.detectScrollGesture(fourFingersStraight, fourFingersBent);
        if (scrollGesture !== 'none') {
            return scrollGesture;
        }

        // Fist（握拳）：所有手指彎曲 - 用於退出游標模式
        // 必須在滾動手勢之後，避免四指動作被誤判為握拳
        if (isFist) {
            return 'fist';
        }

        // 滑動手勢（左右移動）
        const moveThreshold = 1.0;
        const speed = Math.sqrt(moveX * moveX + moveY * moveY);
        
        if (speed > moveThreshold && Math.abs(moveX) > Math.abs(moveY) * 1.5) {
            // 只處理明顯的水平移動
            return moveX > 0 ? 'swipe-right' : 'swipe-left';
        }

        return 'none';
    }

    /**
     * 檢測滾動手勢（四指伸直/彎曲動作）
     */
    private lastFourFingersState: 'straight' | 'bent' | 'none' = 'none';
    private lastStateChangeTime: number = 0;
    
    private detectScrollGesture(fourFingersStraight: boolean, fourFingersBent: boolean): GestureType {
        const now = Date.now();
        const currentState = fourFingersStraight ? 'straight' : fourFingersBent ? 'bent' : 'none';
        
        // 檢測狀態變化
        if (currentState !== this.lastFourFingersState && currentState !== 'none') {
            const timeSinceLastChange = now - this.lastStateChangeTime;
            
            // 防止過於頻繁的觸發（至少間隔 400ms）
            if (timeSinceLastChange > 400) {
                let gesture: GestureType = 'none';
                
                // 從彎曲到伸直 = 向下滾動（四指向上伸展）
                if (this.lastFourFingersState === 'bent' && currentState === 'straight') {
                    gesture = 'scroll-down';
                }
                // 從伸直到彎曲 = 向上滾動（四指向下收縮）
                else if (this.lastFourFingersState === 'straight' && currentState === 'bent') {
                    gesture = 'scroll-up';
                }
                
                this.lastFourFingersState = currentState;
                this.lastStateChangeTime = now;
                return gesture;
            }
        }
        
        // 更新狀態但不觸發手勢
        if (currentState !== 'none') {
            this.lastFourFingersState = currentState;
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
        
        const isPointer = indexStraight && bentCount >= 2 && notPinching;
        
        if (indexStraight || bentCount >= 2) {
            console.log(`[GestureRecognizer] Pointer check - indexStraight:${indexStraight}, bentCount:${bentCount}, notPinching:${notPinching}, isPointer:${isPointer}`);
        }
        
        return isPointer;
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
        
        // 垂直滑動已移除，改用四指手勢
        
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