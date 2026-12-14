import * as THREE from "three";
import { CARD_ICONS, CARD_RANKS_STR } from "../constants/card.constants";
import type { QuantumCard } from "../engine/game/quantum-card";

const MONO = '"SFMono-Regular", Consolas, monospace';
const canvasTexture = (width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Не удалось создать текстуру состояния.");
  draw(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
};

function frame(ctx: CanvasRenderingContext2D, accent: string) {
  ctx.fillStyle = "#172434";
  ctx.fillRect(0, 0, 384, 552);
  ctx.strokeStyle = "#25374b";
  ctx.lineWidth = 1;
  for (let x = 24; x < 384; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 552);
    ctx.stroke();
  }
  for (let y = 24; y < 552; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(384, y);
    ctx.stroke();
  }
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(13, 13, 358, 526);
  ctx.fillStyle = accent;
  ctx.fillRect(13, 13, 5, 55);
}

export const createBackTexture = () =>
  canvasTexture(384, 552, (ctx) => {
    frame(ctx, "#456483");
    ctx.font = `20px ${MONO}`;
    ctx.fillStyle = "#829db5";
    ctx.fillText("UNOBSERVED STATE", 32, 53);
    ctx.textAlign = "center";
    ctx.font = "104px Georgia, serif";
    ctx.fillStyle = "#7d9fb9";
    ctx.fillText("|ψ〉", 192, 273);
    ctx.font = `22px ${MONO}`;
    ctx.fillStyle = "#526f8b";
    ctx.fillText("P(k) = |αₖ|²", 192, 330);
    ctx.font = `17px ${MONO}`;
    ctx.fillText("СОСТОЯНИЕ СКРЫТО", 192, 482);
  });

export const cardSignature = (card: QuantumCard, faceDown: boolean) =>
  faceDown
    ? "back"
    : `${card.isEntangled}:${card.cards.map((candidate) => `${candidate.suit}-${candidate.rank}`).join()}:${
        card.isEntangled
          ? card
              .getProbabilities()
              .map((p) => p.toFixed(4))
              .join()
          : ""
      }`;

export const createFaceTexture = (card: QuantumCard) =>
  canvasTexture(384, 552, (ctx) => {
    const quantum = card.isEntangled && card.cards.length > 1;
    const accent = quantum ? "#a7a1ef" : "#77bed8";
    frame(ctx, accent);
    ctx.font = `19px ${MONO}`;
    ctx.fillStyle = "#a2b7ca";
    ctx.fillText(`STATE ${card.id.replace("qc-", "").padStart(2, "0")}`, 31, 51);
    ctx.textAlign = "right";
    ctx.fillStyle = accent;
    ctx.font = `17px ${MONO}`;
    ctx.fillText(quantum ? `${card.cards.length} ИСХОДОВ` : "ИЗМЕРЕНО", 350, 51);
    ctx.beginPath();
    ctx.moveTo(31, 71);
    ctx.lineTo(352, 71);
    ctx.strokeStyle = "#3e536c";
    ctx.stroke();
    if (quantum) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#dbdefa";
      ctx.font = "38px Georgia, serif";
      ctx.fillText("P(k) = |αₖ|²", 31, 126);
      ctx.font = `16px ${MONO}`;
      ctx.fillStyle = "#7e96b4";
      ctx.fillText("СУПЕРПОЗИЦИЯ · ∑P = 1", 31, 158);
      const probabilities = card.getProbabilities();
      const rowHeight = Math.min(64, 318 / card.cards.length);
      card.cards.forEach((candidate, index) => {
        const y = 209 + index * rowHeight;
        const probability = probabilities[index] ?? 0;
        ctx.textAlign = "left";
        ctx.font = `bold 31px ${MONO}`;
        ctx.fillStyle = ["Hearts", "Diamonds"].includes(candidate.suit) ? "#edafba" : "#d1e7f0";
        ctx.fillText(`${CARD_RANKS_STR[candidate.rank]}${CARD_ICONS[candidate.suit]}`, 32, y);
        ctx.textAlign = "right";
        ctx.font = `30px ${MONO}`;
        ctx.fillStyle = "#c4c0fc";
        ctx.fillText(`${(probability * 100).toFixed(1)}%`, 350, y);
        ctx.fillStyle = "#2e4058";
        ctx.fillRect(32, y + 12, 318, 5);
        ctx.fillStyle = "#9f99ef";
        ctx.fillRect(32, y + 12, 318 * probability, 5);
      });
    } else {
      const face = card.cards[0];
      const rank = CARD_RANKS_STR[face.rank];
      const suit = CARD_ICONS[face.suit];
      ctx.textAlign = "center";
      ctx.fillStyle = ["Hearts", "Diamonds"].includes(face.suit) ? "#edb1bd" : "#c5e9f3";
      ctx.font = `bold 100px ${MONO}`;
      ctx.fillText(`${rank}${suit}`, 192, 273);
      ctx.fillStyle = "#a4c7db";
      ctx.font = "39px Georgia, serif";
      ctx.fillText(`|${rank}${suit}〉`, 192, 344);
      ctx.font = `25px ${MONO}`;
      ctx.fillStyle = "#86bbd2";
      ctx.fillText("P = 1.000", 192, 422);
      ctx.fillStyle = "#5f829e";
      ctx.font = `16px ${MONO}`;
      ctx.fillText("ОПРЕДЕЛЁННОЕ СОСТОЯНИЕ", 192, 487);
    }
  });

export const createGridTexture = () =>
  canvasTexture(1280, 800, (ctx) => {
    ctx.fillStyle = "#111d2b";
    ctx.fillRect(0, 0, 1280, 800);
    for (let x = 0; x <= 1280; x += 32) {
      ctx.strokeStyle = x % 160 === 0 ? "#263c51" : "#1a2b3d";
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 800);
      ctx.stroke();
    }
    for (let y = 0; y <= 800; y += 32) {
      ctx.strokeStyle = y % 160 === 0 ? "#263c51" : "#1a2b3d";
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1280, y);
      ctx.stroke();
    }
    ctx.font = `12px ${MONO}`;
    ctx.fillStyle = "#46627b";
    for (let x = 160; x < 1280; x += 160) ctx.fillText(String(x / 160).padStart(2, "0"), x + 6, 25);
  });

export const createLabelTexture = (text: string, color = "#85a9c6") =>
  canvasTexture(1024, 96, (ctx) => {
    ctx.textAlign = "center";
    ctx.font = `500 29px ${MONO}`;
    ctx.fillStyle = color;
    ctx.fillText(text.toUpperCase(), 512, 62);
  });
