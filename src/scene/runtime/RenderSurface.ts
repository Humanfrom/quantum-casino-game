import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { cameraFraming, type CameraView } from "./camera-views";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

/** Owns the GPU surface and framing. Game rules and input do not enter this layer. */
export class RenderSurface {
  readonly renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  readonly reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  private readonly composer: EffectComposer;
  private readonly bloom: UnrealBloomPass;
  private readonly output = new OutputPass();
  private readonly resizeObserver: ResizeObserver;
  private readonly abort = new AbortController();
  private distance = 20;
  private focusZ = 0.65;
  private view: CameraView = "medium";
  private readonly lookAt = new THREE.Vector3(0, 0, 0.65);
  private readonly desiredCamera = new THREE.Vector3();

  constructor(
    private readonly container: HTMLElement,
    contextLost: () => void
  ) {
    this.renderer.setClearColor(0x080f1c);
    // A scene background clears in the render target color space before postprocessing.
    this.scene.background = new THREE.Color(0x080f1c);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.setAttribute("aria-label", "Квантовая лаборатория: экспериментальное поле");
    this.renderer.domElement.setAttribute("role", "img");
    container.append(this.renderer.domElement);
    this.scene.add(new THREE.HemisphereLight(0xdbeeff, 0x15213d, 2.4));
    const light = new THREE.DirectionalLight(0xe8f0ff, 2.5);
    light.position.set(-4, 15, 4);
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    Object.assign(light.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 1, far: 30 });
    light.shadow.normalBias = 0.035;
    light.shadow.bias = -0.0003;
    light.shadow.radius = 3;
    this.scene.add(light);
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.16, 0.35, 1.6);
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.output);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
    this.updateCamera(1);
    this.renderer.domElement.addEventListener(
      "webglcontextlost",
      (event) => {
        event.preventDefault();
        this.renderer.setAnimationLoop(null);
        contextLost();
      },
      { signal: this.abort.signal }
    );
  }

  get width() {
    return Math.max(1, this.container.clientWidth);
  }
  get height() {
    return Math.max(1, this.container.clientHeight);
  }
  setEffects(enabled: boolean) {
    this.bloom.enabled = enabled;
  }

  private resize() {
    this.camera.aspect = this.width / this.height;
    this.updateFraming();
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height);
    this.composer.setSize(this.width, this.height);
  }

  setView(view: CameraView) {
    this.view = view;
    this.updateFraming();
  }

  private updateFraming() {
    const framing = cameraFraming(this.view, this.width, this.height, this.camera.fov);
    this.distance = framing.distance;
    this.focusZ = framing.focusZ;
  }

  updateCamera(delta: number) {
    this.desiredCamera.set(0, this.distance * 0.91, this.distance * 0.414 + this.focusZ);
    const target = new THREE.Vector3(0, 0, this.focusZ);
    if (this.reducedMotion) {
      this.camera.position.copy(this.desiredCamera);
      this.lookAt.copy(target);
    } else {
      const damping = 1 - Math.exp(-delta * 6);
      this.camera.position.lerp(this.desiredCamera, damping);
      this.lookAt.lerp(target, damping);
    }
    this.camera.lookAt(this.lookAt);
    this.camera.updateMatrixWorld();
  }

  render(delta: number) {
    this.composer.render(delta);
  }
  dispose() {
    this.abort.abort();
    this.resizeObserver.disconnect();
    this.renderer.setAnimationLoop(null);
    this.scene.traverse((object) => {
      if (object instanceof THREE.Light) object.dispose();
    });
    this.bloom.dispose();
    this.output.dispose();
    this.composer.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
