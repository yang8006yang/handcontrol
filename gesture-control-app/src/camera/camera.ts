class Camera {
    private videoElement: HTMLVideoElement;
    private stream: MediaStream | null;

    constructor(videoElementId: string) {
        this.videoElement = document.getElementById(videoElementId) as HTMLVideoElement;
        this.stream = null;
    }

    public async start(): Promise<void> {
        try {
            this.stream = await navigator.mediaDevices.getUserMedia({ video: true });
            this.videoElement.srcObject = this.stream;
            await this.videoElement.play();
        } catch (error) {
            console.error("Error starting the camera: ", error);
        }
    }

    public stop(): void {
        if (this.stream) {
            const tracks = this.stream.getTracks();
            tracks.forEach(track => track.stop());
            this.stream = null;
        }
    }
}

export default Camera;