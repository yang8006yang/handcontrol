export class MouseController {
    private cursorPosition: { x: number; y: number };

    constructor() {
        this.cursorPosition = { x: 0, y: 0 };
    }

    public handleGesture(gesture: string): void {
        console.log(`Handling gesture: ${gesture}`);
        
        switch (gesture) {
            case 'pinch':
                this.click();
                break;
            case 'swipe-left':
                this.moveCursor(this.cursorPosition.x - 50, this.cursorPosition.y);
                break;
            case 'swipe-right':
                this.moveCursor(this.cursorPosition.x + 50, this.cursorPosition.y);
                break;
            case 'swipe-up':
                this.moveCursor(this.cursorPosition.x, this.cursorPosition.y - 50);
                break;
            case 'swipe-down':
                this.moveCursor(this.cursorPosition.x, this.cursorPosition.y + 50);
                break;
            case 'point':
                // 可以用來移動游標到手指位置
                break;
            default:
                break;
        }
    }

    public moveCursor(x: number, y: number): void {
        this.cursorPosition.x = x;
        this.cursorPosition.y = y;
        this.updateCursorPosition();
    }

    public click(): void {
        this.simulateClick();
    }

    private updateCursorPosition(): void {
        // Logic to update the cursor position on the screen
        const cursorEvent = new MouseEvent('mousemove', {
            clientX: this.cursorPosition.x,
            clientY: this.cursorPosition.y,
        });
        document.dispatchEvent(cursorEvent);
    }

    private simulateClick(): void {
        // Logic to simulate a mouse click
        const clickEvent = new MouseEvent('click', {
            clientX: this.cursorPosition.x,
            clientY: this.cursorPosition.y,
        });
        document.dispatchEvent(clickEvent);
    }
}