export class ParameterAnimator {
  private animationFrameId: number | null = null;
  private startTime: number = 0;
  private running: boolean = false;

  start(
    paramName: string,
    from: number,
    to: number,
    durationMs: number,
    onUpdate: (value: number) => void
  ): void {
    this.stop();
    this.running = true;
    this.startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - this.startTime;
      const t = Math.min(elapsed / durationMs, 1);
      const value = from + (to - from) * t;

      onUpdate(value);

      if (t < 1) {
        this.animationFrameId = requestAnimationFrame(animate);
      } else {
        this.running = false;
        this.animationFrameId = null;
      }
    };

    this.animationFrameId = requestAnimationFrame(animate);
  }

  stop(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.running = false;
  }

  isRunning(): boolean {
    return this.running;
  }
}
