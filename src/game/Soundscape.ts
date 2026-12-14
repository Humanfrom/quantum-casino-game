import type { Outcome } from "../engine/game/round";

export class Soundscape {
  enabled = true;
  private context?: AudioContext;
  private master?: GainNode;
  private hum: OscillatorNode[] = [];

  // Create audio only during a user gesture.
  unlock() {
    if (!this.enabled || !window.AudioContext) return;
    if (!this.context) {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.15;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === "suspended") void this.context.resume();
  }

  toggle() {
    this.enabled = !this.enabled;
    this.unlock();
    if (this.master) this.master.gain.value = this.enabled ? 0.15 : 0;
    this.play("select");
  }

  play(cue: "select" | "deal" | "quantum" | Outcome) {
    if (!this.enabled || !this.context || !this.master) return;
    const notes = {
      stable: [261.63, 329.63, 392, 523.25],
      high: [100, 87, 130],
      low: [220, 165, 110],
      invalid: [165, 110],
      quantum: [440, 659.25, 880],
      deal: [220, 293.66],
      select: [587.33]
    }[cue];
    const context = this.context;
    const duration = cue === "select" ? 0.14 : cue === "high" || cue === "low" ? 2.3 : 0.58;
    notes.forEach((frequency, index) => {
      const start = context.currentTime + index * 0.075;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = cue === "high" ? "triangle" : "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(duration > 1 ? 24 : frequency * 0.96, start + duration);
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime((duration > 1 ? 0.9 : 0.2) / notes.length, start + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.001, start + duration);
      oscillator.connect(envelope);
      envelope.connect(this.master!);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.05);
      oscillator.onended = () => {
        oscillator.disconnect();
        envelope.disconnect();
      };
    });
  }

  setHum(active: boolean) {
    for (const osc of this.hum) osc.stop();
    this.hum = [];
    if (!active || !this.context || !this.master) return;
    for (const hz of [110, 110.64, 220]) {
      const osc = this.context.createOscillator(),
        gain = this.context.createGain();
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0, this.context.currentTime);
      gain.gain.linearRampToValueAtTime(0.15, this.context.currentTime + 1.5);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start();
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      this.hum.push(osc);
    }
  }

  dispose() {
    this.setHum(false);
    void this.context?.close();
  }
}
