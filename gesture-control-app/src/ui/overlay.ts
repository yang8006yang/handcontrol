export class Overlay {
    private overlayElement: HTMLElement;

    constructor() {
        this.overlayElement = document.createElement('div');
        this.overlayElement.style.position = 'absolute';
        this.overlayElement.style.top = '0';
        this.overlayElement.style.left = '0';
        this.overlayElement.style.width = '100%';
        this.overlayElement.style.height = '100%';
        this.overlayElement.style.pointerEvents = 'none';
        this.overlayElement.style.zIndex = '1000';
        document.body.appendChild(this.overlayElement);
    }

    public initialize(): void {
        // 可放置初始化 UI 的額外設定
        this.clear();
    }

    public updateGestureDisplay(gesture: string): void {
        this.displayGesture(gesture);
    }

    public displayGesture(gesture: string): void {
        this.overlayElement.innerText = `Detected Gesture: ${gesture}`;
        this.overlayElement.style.color = 'white';
        this.overlayElement.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
        this.overlayElement.style.fontSize = '24px';
        this.overlayElement.style.textAlign = 'center';
        this.overlayElement.style.lineHeight = '100vh'; // Center vertically
    }

    public clear(): void {
        this.overlayElement.innerText = '';
    }
}