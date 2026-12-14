import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { CARD_HEIGHT, CARD_WIDTH, DECK_POSITION, type CardPlacement, type PickTarget, type Point3 } from "./layout";
import { cardSignature, createFaceTexture } from "./textures";

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export class CardVisual {
  readonly root = new THREE.Group();
  readonly body: THREE.Mesh;
  readonly face: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  readonly aura: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  readonly shimmer: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  placement: CardPlacement;
  quantum = false;
  signature = "";
  target: PickTarget | null = null;
  retiringAt = 0;
  private texture: THREE.Texture | null = null;
  private readonly basePosition = new THREE.Vector3();
  private from = new THREE.Vector3();
  private to = new THREE.Vector3();
  private fromAngle = 0;
  private toAngle = 0;
  private start = 0;
  private duration = 0;
  private arc = 0;
  private flip = false;
  private lift = 0;
  private size = 1;
  private readonly backTexture: THREE.Texture;

  constructor(placement: CardPlacement, backTexture: THREE.Texture) {
    this.placement = placement;
    this.backTexture = backTexture;
    this.root.rotation.order = "YXZ";
    const body = new THREE.Mesh(
      new RoundedBoxGeometry(CARD_WIDTH, 0.065, CARD_HEIGHT, 3, 0.045),
      new THREE.MeshStandardMaterial({ color: 0x425670, roughness: 0.72, metalness: 0.12 })
    );
    body.castShadow = true;
    this.body = body;
    this.root.add(body);
    const geometry = new THREE.PlaneGeometry(CARD_WIDTH - 0.025, CARD_HEIGHT - 0.025);
    this.face = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.03 }));
    this.face.rotation.x = -Math.PI / 2;
    this.face.position.y = 0.034;
    this.root.add(this.face);
    const back = new THREE.Mesh(geometry.clone(), new THREE.MeshStandardMaterial({ map: backTexture, roughness: 0.7 }));
    back.rotation.x = Math.PI / 2;
    back.position.y = -0.034;
    this.root.add(back);

    this.aura = new THREE.Mesh(
      new THREE.PlaneGeometry(CARD_WIDTH * 1.6, CARD_HEIGHT * 1.45),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uStrength: { value: 0 }, uColor: { value: new THREE.Color(0x68e6cd) } },
        vertexShader:
          "varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
        fragmentShader: `varying vec2 vUv; uniform float uTime; uniform float uStrength; uniform vec3 uColor;
        void main(){vec2 p=abs(vUv-.5);float d=max(p.x*.82,p.y);float glow=exp(-pow((d-.32)*18.,2.));
        float pulse=.82+.18*sin(uTime*2.);gl_FragColor=vec4(uColor,glow*uStrength*pulse*.55);}`
      })
    );
    this.aura.rotation.x = -Math.PI / 2;
    this.aura.position.y = -0.025;
    this.root.add(this.aura);
    this.shimmer = new THREE.Mesh(
      geometry.clone(),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 } },
        vertexShader:
          "varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
        fragmentShader: `varying vec2 vUv; uniform float uTime;
        void main(){float sweep=pow(max(0.,1.-abs(fract(vUv.y*.65-uTime*.13)-.5)*9.),3.);
        float edge=pow(abs(vUv.x-.5)*2.,7.);gl_FragColor=vec4(.35,.95,.85,(sweep*.08+edge*.11));}`
      })
    );
    this.shimmer.rotation.x = -Math.PI / 2;
    this.shimmer.position.y = 0.036;
    this.root.add(this.shimmer);
    this.applyAppearance(placement);
    this.basePosition.copy(DECK_POSITION);
    this.root.position.copy(DECK_POSITION);
  }

  applyAppearance(placement: CardPlacement) {
    const signature = cardSignature(placement.card, placement.faceDown);
    if (signature !== this.signature) {
      this.texture?.dispose();
      this.texture = placement.faceDown ? null : createFaceTexture(placement.card);
      this.face.material.map = this.texture ?? this.backTexture;
      this.quantum = placement.card.isEntangled && !placement.faceDown;
      this.face.material.emissive.set(this.quantum ? 0x67729b : 0x223b50);
      this.face.material.emissiveMap = this.quantum ? this.texture : null;
      this.face.material.emissiveIntensity = this.quantum ? 0.28 : 0.12;
      this.face.material.needsUpdate = true;
      this.shimmer.visible = this.quantum;
      this.signature = signature;
    }
    this.placement = placement;
    const edge = this.body.material as THREE.MeshStandardMaterial;
    edge.color.set(placement.attackReady ? 0x5ba78c : 0x425670);
    edge.emissive.set(placement.attackReady ? 0x16382b : 0x000000);
    edge.emissiveIntensity = placement.attackReady ? 0.3 : 0;
    this.target =
      placement.interactive && placement.zone !== "discard"
        ? { kind: placement.zone === "hand" ? "hand" : "slot", playerId: placement.playerId, index: placement.index }
        : null;
  }

  moveTo(
    position: Point3,
    angle: number,
    time: number,
    options: { duration?: number; delay?: number; arc?: number; flip?: boolean } = {}
  ) {
    if (
      this.to.distanceToSquared(new THREE.Vector3(position.x, position.y, position.z)) < 0.00001 &&
      this.toAngle === angle &&
      !options.flip
    )
      return;
    this.from.copy(this.basePosition);
    this.to.set(position.x, position.y, position.z);
    this.fromAngle = this.root.rotation.y;
    this.toAngle = angle;
    this.start = time + (options.delay ?? 0);
    this.duration = options.duration ?? 0.65;
    this.arc = options.arc ?? 0.55;
    this.flip = options.flip ?? false;
  }

  get busyUntil() {
    return this.start + this.duration;
  }

  update(time: number, delta: number, hovered: boolean, reducedMotion: boolean) {
    const progress = this.duration === 0 ? 1 : THREE.MathUtils.clamp((time - this.start) / this.duration, 0, 1);
    const t = reducedMotion ? 1 : easeOut(progress);
    this.basePosition.lerpVectors(this.from, this.to, t);
    this.basePosition.y += reducedMotion ? 0 : Math.sin(progress * Math.PI) * this.arc;
    const selected = this.placement.selected;
    const desiredLift = selected ? 0.4 : hovered ? 0.16 : 0;
    const smooth = 1 - Math.exp(-delta * (reducedMotion ? 60 : 13));
    this.lift = THREE.MathUtils.lerp(this.lift, desiredLift, smooth);
    this.root.position.copy(this.basePosition);
    this.root.position.y += this.lift;
    this.root.position.z -= selected ? 0.12 : 0;
    this.root.rotation.y = THREE.MathUtils.lerp(this.fromAngle, this.toAngle, t);
    this.root.rotation.x = selected ? -0.075 : 0;
    this.root.rotation.z = this.flip && !reducedMotion ? Math.sin(progress * Math.PI) * Math.PI : 0;
    const desiredSize = this.placement.scale * (selected ? 1.06 : hovered ? 1.025 : 1);
    this.size = THREE.MathUtils.lerp(this.size, desiredSize, smooth);
    this.root.scale.setScalar(this.size);
    this.aura.material.uniforms.uTime.value = time;
    this.aura.material.uniforms.uStrength.value = selected
      ? 1.3
      : hovered
        ? 0.8
        : this.placement.attackReady
          ? 0.6
          : this.quantum
            ? 0.3
            : 0;
    this.aura.material.uniforms.uColor.value.set(
      selected ? 0x7cc9ed : this.placement.attackReady ? 0x6edca8 : this.quantum ? 0x9d9aef : 0x7fa6c4
    );
    this.shimmer.material.uniforms.uTime.value = time;
  }

  dispose() {
    this.texture?.dispose();
    this.root.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => material.dispose());
      }
    });
    this.root.removeFromParent();
  }
}
