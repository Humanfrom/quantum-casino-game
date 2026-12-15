import * as THREE from "three";
import type { Outcome } from "../engine/game/round";
import { atmosphere, photosphere, shield, vertex } from "./plasma";

const smooth = (n: number) => {
  const x = Math.min(1, Math.max(0, n));
  return x * x * (3 - 2 * x);
};

export class Reactor {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-1.72, 1.72, 1.72, -1.72, 0.1, 20);
  private readonly renderer?: THREE.WebGLRenderer;
  private readonly uniforms = {
    time: { value: 0 },
    tint: { value: new THREE.Color() },
    power: { value: 1 },
    radius: { value: 1 },
    field: { value: 1.39 },
    hole: { value: 0 }
  };
  private readonly star: THREE.Mesh;
  private readonly shell: THREE.Mesh;
  private readonly motion = matchMedia("(prefers-reduced-motion: reduce)");
  reduceMotion = false;
  paused = false;
  private outcome: Outcome | null = null;
  private started = 0;
  private frame = 0;
  private last = 0;
  private resize: ResizeObserver;

  constructor(canvas: HTMLCanvasElement) {
    const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
    if (context) {
      this.renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
      this.renderer.setClearColor(0, 0);
      canvas.parentElement!.classList.add("webgl");
    }
    const add = (geometry: THREE.BufferGeometry, fragmentShader: string, additive: boolean) => {
      const material = new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: vertex,
        fragmentShader,
        transparent: additive,
        depthWrite: !additive,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
      });
      const mesh = new THREE.Mesh(geometry, material);
      this.scene.add(mesh);
      return mesh;
    };
    this.camera.position.z = 5;
    this.star = add(new THREE.SphereGeometry(1, 80, 64), photosphere, false);
    add(new THREE.PlaneGeometry(3.44, 3.44), atmosphere, true).position.z = -1.8;
    this.shell = add(new THREE.SphereGeometry(1, 80, 64), shield, true);
    this.resize = new ResizeObserver(() => {
      const size = Math.min(720, Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio)));
      if (size) this.renderer?.setSize(size, size, false);
    });
    this.resize.observe(canvas);
    if (this.renderer) this.frame = requestAnimationFrame(this.render);
  }

  setColor(color: string) {
    // The plasma shaders emit display RGB directly.
    this.uniforms.tint.value.set(color).convertLinearToSRGB();
  }

  setOutcome(outcome: Outcome | null) {
    this.outcome = outcome;
    this.started = performance.now();
  }

  private render = (now: number) => {
    this.frame = requestAnimationFrame(this.render);
    if (this.paused) return;
    const reduced = this.reduceMotion || this.motion.matches;
    if (now - this.last < (reduced ? 150 : 1000 / 40) || document.hidden) return;
    this.last = now;
    const t = reduced ? 5 : Math.max(0, (now - this.started) / 1000);
    const time = reduced ? 0 : now / 1000;
    const transition = smooth(t / 1.65);
    const stable = this.outcome === "stable";
    const high = this.outcome === "high";
    const low = this.outcome === "low" || this.outcome === "invalid";
    const spring = stable && !reduced ? 0.14 * Math.sin(t * 12) * Math.exp(-t * 0.9) + 0.045 * Math.sin(t * 4) : 0;
    const { power, field, radius, hole } = this.uniforms;
    this.uniforms.time.value = time;
    radius.value = low
      ? 1 - 0.75 * transition
      : high
        ? 1 - 0.28 * transition
        : 1 + (stable ? 0.14 * transition : 0) + 0.009 * Math.sin(time * 1.8);
    power.value = low ? 1 - transition : stable ? 1 + transition * 0.45 : 1;
    hole.value = high ? smooth(t / 0.75) : 0;
    field.value = low || high ? 1.39 * (1 - transition) : 1.39 + spring + 0.013 * Math.sin(time * 2);
    this.shell.visible = field.value > 0.02;
    this.shell.scale.setScalar(field.value);
    this.star.scale.setScalar(radius.value);
    this.star.rotation.set(0.16, time * 0.063, -0.32);
    this.renderer?.render(this.scene, this.camera);
  };

  dispose() {
    this.resize.disconnect();
    cancelAnimationFrame(this.frame);
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        obj.material.dispose();
      }
    });
    this.renderer?.dispose();
  }
}
