import { HandLandmark } from '../models/handpose';

export interface Gesture {
    name: string;
    confidence: number;
}

export interface HandPosition {
    x: number;
    y: number;
    z: number;
}

export interface CameraSettings {
    width: number;
    height: number;
    fps: number;
}

// MediaPipe 手部資料
export interface HandData {
    landmarks: HandLandmark[];
    handedness: string; // 'Left' or 'Right'
}

// 手勢類型
export type GestureType = 'pinch' | 'swipe-left' | 'swipe-right' | 'swipe-up' | 'swipe-down' | 'open-palm' | 'fist' | 'point' | 'pointer' | 'none';