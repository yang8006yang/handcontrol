export class Camera {
    private videoElement: HTMLVideoElement;
    private stream: MediaStream | null;

    constructor(videoElementId?: string) {
        if (videoElementId) {
            const el = document.getElementById(videoElementId) as HTMLVideoElement | null;
            this.videoElement = el || document.createElement('video') as HTMLVideoElement;
        } else {
            // 如果沒提供 id，建立一個 video element 並加入頁面
            this.videoElement = document.createElement('video');
            this.videoElement.id = 'webcam';
            this.videoElement.style.position = 'fixed';
            this.videoElement.style.right = '20px';
            this.videoElement.style.bottom = '20px';
            this.videoElement.style.width = '320px';
            this.videoElement.style.height = '240px';
            this.videoElement.style.border = '2px solid #00ff00';
            this.videoElement.style.borderRadius = '8px';
            this.videoElement.style.zIndex = '1500';
            this.videoElement.muted = true;
            this.videoElement.autoplay = true;
            document.body.appendChild(this.videoElement);
        }
        this.stream = null;
    }

    public async start(): Promise<void> {
        try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                throw new Error('攝影機 API 不支援');
            }
            
            console.log('Requesting camera access...');
            
            this.stream = await navigator.mediaDevices.getUserMedia({ 
                video: { 
                    width: { ideal: 640 },
                    height: { ideal: 480 }
                } 
            });
            
            console.log('Camera stream obtained');
            
            this.videoElement.srcObject = this.stream;
            
            // 等待 metadata 載入或超時
            await Promise.race([
                new Promise<void>((resolve) => {
                    this.videoElement.onloadedmetadata = () => {
                        console.log('Video metadata loaded');
                        resolve();
                    };
                }),
                new Promise<void>((resolve) => setTimeout(() => {
                    console.log('Metadata timeout, continuing anyway');
                    resolve();
                }, 3000))
            ]);
            
            // 確保播放
            try {
                await this.videoElement.play();
                console.log('Camera started successfully');
            } catch (playError) {
                console.warn('Play failed, but stream is active:', playError);
            }
            
        } catch (error) {
            console.error("Error starting the camera: ", error);
            if (error instanceof DOMException) {
                if (error.name === 'NotAllowedError') {
                    throw new Error('請允許攝影機權限才能使用手勢控制');
                } else if (error.name === 'NotFoundError') {
                    throw new Error('找不到攝影機裝置');
                } else {
                    throw new Error('攝影機啟動失敗：' + error.message);
                }
            }
            throw error;
        }
    }

    public stop(): void {
        if (this.stream) {
            const tracks = this.stream.getTracks();
            tracks.forEach(track => track.stop());
            this.stream = null;
        }
    }

    // 新增 onFrame 回呼，定期回傳 video element 以供處理
    public onFrame(callback: (frame: HTMLVideoElement) => void, intervalMs = 100): void {
        let stopped = false;
        const tick = async () => {
            if (stopped) return;
            callback(this.videoElement);
            setTimeout(tick, intervalMs);
        };
        tick();

        // 回傳一個簡單的停止函式（使用時可自行封裝）
        // 例如：const stop = camera.onFrame(...); stop();
    }
}