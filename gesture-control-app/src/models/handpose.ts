// 使用真正的 MediaPipe Hands 模型
import { Hands, Results } from '@mediapipe/hands';

export interface HandLandmark {
    x: number;
    y: number;
    z?: number;
}

export interface HandResults {
    multiHandLandmarks?: HandLandmark[][];
    multiHandedness?: Array<{label: string}>;
}

export class HandPose {
    private hands: Hands | null = null;
    private isLoaded: boolean = false;
    private lastResults: Results | any = null;

    constructor() {
        this.isLoaded = false;
    }

    async loadModel(modelPath?: string): Promise<void> {
        console.log('🎯 Loading MediaPipe Hands model...');
        
        this.hands = new Hands({
            locateFile: (file) => {
                // 使用本地路徑（相對於擴充功能根目錄）
                return chrome.runtime.getURL(`@mediapipe/hands/${file}`);
            }
        });

        this.hands.setOptions({
            maxNumHands: 1,
            modelComplexity: 0, // 使用最輕量的模型
            minDetectionConfidence: 0.6,
            minTrackingConfidence: 0.6
        });

        this.hands.onResults((results: Results) => {
            this.lastResults = results;
        });

        await this.hands.initialize();
        this.isLoaded = true;
        console.log('✅ MediaPipe Hands model loaded');
    }

    async predict(frame: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement): Promise<HandResults | null> {
        if (!this.isLoaded || !this.hands) {
            throw new Error("Model not loaded. Please load the model before predicting.");
        }

        // 清空上次結果
        this.lastResults = null;

        // 發送影像到 MediaPipe
        await this.hands.send({ image: frame as HTMLVideoElement });

        // 等待結果（最多 100ms）
        const startTime = Date.now();
        while (!this.lastResults && Date.now() - startTime < 100) {
            await new Promise(resolve => setTimeout(resolve, 10));
        }

        if (!this.lastResults || !this.lastResults.multiHandLandmarks || 
            this.lastResults.multiHandLandmarks.length === 0) {
            return null;
        }

        return {
            multiHandLandmarks: this.lastResults.multiHandLandmarks,
            multiHandedness: this.lastResults.multiHandedness
        };
    }

}