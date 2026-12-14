export class Soundscape {
  enabled = false;
  private context: AudioContext | null = null;
  private master: GainNode | null = null;

  async toggle(): Promise<boolean> {
    if (!this.context) {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.context.destination);
    }
    await this.context.resume();
    this.enabled = !this.enabled;
    if (this.enabled) this.play("select");
    return this.enabled;
  }

  play(cue: "select" | "deal" | "quantum" | "turn" | "win") {
    if (!this.enabled || !this.context || !this.master || this.context.state !== "running") return;
    const notes =
      cue === "win"
        ? [261.63, 329.63, 392, 523.25]
        : cue === "quantum"
          ? [440, 659.25, 880]
          : cue === "turn"
            ? [329.63, 440]
            : cue === "deal"
              ? [220, 293.66]
              : [587.33];
    const context = this.context;
    notes.forEach((frequency, index) => {
      const start = context.currentTime + index * 0.07;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.96, start + 0.3);
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(0.2 / notes.length, start + 0.008);
      envelope.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
      oscillator.connect(envelope);
      envelope.connect(this.master!);
      oscillator.start(start);
      oscillator.stop(start + 0.6);
      oscillator.onended = () => {
        oscillator.disconnect();
        envelope.disconnect();
      };
    });
  }

  dispose() {
    this.enabled = false;
    void this.context?.close();
  }
}
