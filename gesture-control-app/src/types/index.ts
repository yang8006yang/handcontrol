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