/**
 * 虛擬游標覆蓋層
 * 在頁面上顯示一個可移動的游標，跟隨食指移動
 */
export class CursorOverlay {
    private cursor: HTMLElement | null = null;
    private isVisible = false;

    constructor() {
        this.createCursor();
    }

    /**
     * 創建游標元素
     */
    private createCursor() {
        console.log('[CursorOverlay] Creating cursor...');
        
        // 移除舊的游標
        const oldCursor = document.getElementById('gesture-virtual-cursor');
        if (oldCursor) {
            console.log('[CursorOverlay] Removing old cursor');
            oldCursor.remove();
        }

        // 創建新游標
        this.cursor = document.createElement('div');
        this.cursor.id = 'gesture-virtual-cursor';
        this.cursor.style.cssText = `
            position: fixed;
            width: 30px;
            height: 30px;
            border-radius: 50%;
            background: rgba(0, 123, 255, 0.8);
            border: 3px solid rgba(255, 255, 255, 0.9);
            pointer-events: none;
            z-index: 2147483647;
            transform: translate(-50%, -50%);
            box-shadow: 0 0 15px rgba(0, 123, 255, 0.8);
            display: none;
        `;

        document.body.appendChild(this.cursor);
        console.log('[CursorOverlay] Cursor created and appended to body');
    }

    /**
     * 顯示游標
     */
    show() {
        console.log('[CursorOverlay] Showing cursor');
        if (this.cursor) {
            this.cursor.style.display = 'block';
            this.isVisible = true;
            console.log('[CursorOverlay] Cursor is now visible');
        } else {
            console.error('[CursorOverlay] Cannot show cursor - cursor element is null');
        }
    }

    /**
     * 隱藏游標
     */
    hide() {
        console.log('[CursorOverlay] Hiding cursor');
        if (this.cursor) {
            this.cursor.style.display = 'none';
            this.isVisible = false;
        }
    }

    /**
     * 更新游標位置
     * @param x - 標準化 X 座標 (0-1)
     * @param y - 標準化 Y 座標 (0-1)
     */
    updatePosition(x: number, y: number) {
        if (!this.cursor) {
            console.error('[CursorOverlay] Cannot update position - cursor is null');
            return;
        }
        if (!this.isVisible) {
            console.warn('[CursorOverlay] Cursor is not visible, position update skipped');
            return;
        }

        // 轉換為螢幕座標（鏡像 X 軸）
        const screenX = (1 - x) * window.innerWidth;
        const screenY = y * window.innerHeight;

        this.cursor.style.left = `${screenX}px`;
        this.cursor.style.top = `${screenY}px`;
    }

    /**
     * 模擬點擊效果
     */
    simulateClick() {
        if (!this.cursor) return;

        // 添加點擊動畫
        this.cursor.style.transform = 'translate(-50%, -50%) scale(1.5)';
        this.cursor.style.background = 'rgba(0, 255, 0, 0.8)';

        setTimeout(() => {
            if (this.cursor) {
                this.cursor.style.transform = 'translate(-50%, -50%) scale(1)';
                this.cursor.style.background = 'rgba(0, 123, 255, 0.6)';
            }
        }, 200);
    }

    /**
     * 銷毀游標
     */
    destroy() {
        if (this.cursor) {
            this.cursor.remove();
            this.cursor = null;
        }
    }
}