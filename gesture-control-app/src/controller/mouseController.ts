export class MouseController {
    private cursorPosition: { x: number; y: number };

    constructor() {
        this.cursorPosition = { x: 0, y: 0 };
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