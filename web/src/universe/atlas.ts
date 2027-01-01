/** Two shared pictures drawn once at the start: all the heads, cut from paper, and all the names, lettered by hand. */
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace } from 'three';
import { faceUrl, type Face, type Person } from '../lib/data';

export interface Atlas {
  texture: CanvasTexture;
  columns: number;
  rows: number;
}

const canvas = (width: number, height: number) => {
  const el = document.createElement('canvas');
  el.width = width;
  el.height = height;
  return [el, el.getContext('2d')!] as const;
};

function finish(el: HTMLCanvasElement, columns: number, rows: number): Atlas {
  const texture = new CanvasTexture(el);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  return { texture, columns, rows };
}

const HEAD = 256;

async function picture(face: Face): Promise<HTMLImageElement | null> {
  const img = new Image();
  img.src = faceUrl(face);
  return img.decode().then(() => img, () => null);
}

/** A head with nothing on it, for those without a photo. */
function blank(g: CanvasRenderingContext2D) {
  g.beginPath();
  g.ellipse(HEAD * 0.5, HEAD * 0.46, HEAD * 0.165, HEAD * 0.2, 0.05, 0, Math.PI * 2);
  g.fillStyle = '#f7efdd';
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = '#1c1826';
  g.stroke();
  // A second, looser pass of the pen.
  g.beginPath();
  g.ellipse(HEAD * 0.503, HEAD * 0.462, HEAD * 0.17, HEAD * 0.196, -0.08, 0.6, Math.PI * 1.7);
  g.lineWidth = 2;
  g.stroke();
}

export async function headAtlas(people: Person[], faces: Face[]): Promise<Atlas> {
  const pictures = new Map(await Promise.all(faces.map(async (f) => [f.person, await picture(f)] as const)));
  const columns = 11;
  const rows = Math.ceil(people.length / columns);
  const [sheet, g] = canvas(columns * HEAD, rows * HEAD);
  const [head, h] = canvas(HEAD, HEAD);
  const [edge, e] = canvas(HEAD, HEAD);
  people.forEach((p, i) => {
    for (const c of [h, e]) c.clearRect(0, 0, HEAD, HEAD);
    const img = pictures.get(p.id);
    if (img) h.drawImage(img, 0, 0, HEAD, HEAD);
    else blank(h);
    // The scissors leave a cream edge around the hair.
    e.globalCompositeOperation = 'source-over';
    e.drawImage(head, 0, 0);
    e.globalCompositeOperation = 'source-in';
    e.fillStyle = '#fffaf0';
    e.fillRect(0, 0, HEAD, HEAD);
    const [x, y] = [(i % columns) * HEAD, Math.floor(i / columns) * HEAD];
    g.save();
    g.beginPath();
    g.rect(x, y, HEAD, HEAD);
    g.clip();
    for (let a = 0; a < 20; a++) g.drawImage(edge, x + 6 * Math.cos((a / 20) * Math.PI * 2), y + 6 * Math.sin((a / 20) * Math.PI * 2));
    g.drawImage(head, x, y);
    g.restore();
  });
  return finish(sheet, columns, rows);
}

/** One thing large, on a picture of its own, with the cream edge and some light behind it. `crop` is the part of the source to show, from 0 to 1. */
export async function keepsake(source: string, [left, top, part]: [number, number, number] = [0, 0, 1]): Promise<CanvasTexture> {
  const size = 768;
  const img = new Image();
  img.src = source;
  await img.decode();
  const [sheet, g] = canvas(size, size);
  const [thing, t] = canvas(size, size);
  const [edge, e] = canvas(size, size);
  const room = size * 0.7;
  const w = img.naturalWidth;
  t.drawImage(img, left * w, top * w, part * w, part * w, (size - room) / 2, (size - room) / 2, room, room);
  e.drawImage(thing, 0, 0);
  e.globalCompositeOperation = 'source-in';
  e.fillStyle = '#fffaf0';
  e.fillRect(0, 0, size, size);
  const light = g.createRadialGradient(size / 2, size / 2, size * 0.12, size / 2, size / 2, size / 2);
  light.addColorStop(0, '#ffd98ae0');
  light.addColorStop(0.5, '#ffb84d60');
  light.addColorStop(1, '#ffb84d00');
  g.fillStyle = light;
  g.fillRect(0, 0, size, size);
  for (let a = 0; a < 20; a++) g.drawImage(edge, 9 * Math.cos((a / 10) * Math.PI), 9 * Math.sin((a / 10) * Math.PI));
  g.drawImage(thing, 0, 0);
  return finish(sheet, 1, 1).texture;
}

export const LABEL = { width: 512, height: 64 };

export async function nameAtlas(names: string[]): Promise<Atlas & { widths: number[] }> {
  await document.fonts.load('400 40px "Londrina Solid"').catch(() => []);
  const columns = 4;
  const rows = Math.ceil(names.length / columns);
  const [sheet, g] = canvas(columns * LABEL.width, rows * LABEL.height);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  const widths = names.map((name, i) => {
    const [x, y] = [((i % columns) + 0.5) * LABEL.width, (Math.floor(i / columns) + 0.5) * LABEL.height];
    g.font = '400 42px "Londrina Solid"';
    g.letterSpacing = '1.5px';
    const width = g.measureText(name).width;
    if (width > LABEL.width - 20) g.font = `400 ${(42 * (LABEL.width - 20)) / width}px "Londrina Solid"`;
    g.lineWidth = 11;
    g.strokeStyle = '#120f1f';
    g.strokeText(name, x, y);
    g.fillStyle = '#fff6e2';
    g.fillText(name, x, y);
    return Math.min(width, LABEL.width - 20) + 12;
  });
  return { ...finish(sheet, columns, rows), widths };
}

/** One line of big lettering on its own picture, with its width over its height. Words in brackets are smaller than their brackets, or "(" would read as a C. */
export async function banner(text: string, color: string) {
  await document.fonts.load('900 120px "Londrina Solid"').catch(() => []);
  const [, probe] = canvas(1, 1);
  const aside = /^\((.+)\)$/.exec(text.toUpperCase());
  let width = 0;
  const runs = (aside ? ['(', aside[1], ')'] : [text.toUpperCase()]).map((words, i) => {
    const font = `900 ${aside && i === 1 ? 92 : 120}px "Londrina Solid"`;
    probe.font = font;
    probe.letterSpacing = '6px';
    const x = width + 32;
    width += probe.measureText(words).width + (aside && i < 2 ? 8 : 0);
    return { words, font, x };
  });
  const [el, g] = canvas(Math.ceil(width) + 60, 170);
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 30;
  g.strokeStyle = '#1c1826';
  g.fillStyle = color;
  // All the outlines first, so that none of them lies over a letter.
  for (const ink of ['strokeText', 'fillText'] as const) {
    for (const { words, font, x } of runs) {
      g.font = font;
      g.letterSpacing = '6px';
      g[ink](words, x, 90);
    }
  }
  return { ...finish(el, 1, 1), ratio: el.width / el.height };
}

const PROP = 256;

/** Everything people carry, and the few things several share, drawn from SVG with the same cream edge. `cells` says where each one is. */
export async function propAtlas(art: Record<string, { art: string }>, small: boolean): Promise<Atlas & { cells: Map<string, number>; sheet: HTMLCanvasElement }> {
  const names = Object.keys(art);
  const columns = 12;
  const rows = Math.ceil(names.length / columns);
  const size = small ? 160 : PROP;
  const place = names.map((_, i) => [(i % columns) * size, Math.floor(i / columns) * size]);
  const svg = names.map((name, i) => `<svg x="${place[i][0]}" y="${place[i][1]}" width="${size}" height="${size}" viewBox="-4 -4 108 108">${art[name].art}</svg>`).join('');
  const url = URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="${columns * size}" height="${rows * size}">${svg}</svg>`], { type: 'image/svg+xml' }));
  const [ink, h] = canvas(columns * size, rows * size);
  const [edge, e] = canvas(columns * size, rows * size);
  const [sheet, g] = canvas(columns * size, rows * size);
  const img = new Image();
  img.src = url;
  await img.decode().then(() => h.drawImage(img, 0, 0), (error) => console.error('The props could not be drawn', error));
  URL.revokeObjectURL(url);
  e.drawImage(ink, 0, 0);
  e.globalCompositeOperation = 'source-in';
  e.fillStyle = '#fffaf0';
  e.fillRect(0, 0, edge.width, edge.height);
  const r = size * 0.02;
  for (let a = 0; a < 16; a++) g.drawImage(edge, r * Math.cos((a / 8) * Math.PI), r * Math.sin((a / 8) * Math.PI));
  g.drawImage(ink, 0, 0);
  return { ...finish(sheet, columns, rows), cells: new Map(names.map((name, i) => [name, i])), sheet };
}
