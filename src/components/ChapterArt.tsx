import {useEffect, useRef} from 'react';
import type {Residue} from '../lib/api';

// Concept illustrations for the reading room. Structural plates use local Cα coordinates.
type Pen = CanvasRenderingContext2D;
type Hue = readonly [string, string, string];
type Bead = {x: number, y: number, z: number, r: number, hue: Hue};
const aqua: Hue = ['#d5ffff', '#52e0e4', '#16739d'];
const lilac: Hue = ['#eeeaff', '#b2a5ff', '#5157be'];
const apricot: Hue = ['#fff6dc', '#ffb298', '#bd627c'];
const sky: Hue = ['#dcf9ff', '#7fb7ff', '#2d57ab'];
const hues = [aqua, lilac, apricot, sky];

function generator(seed: number) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function mist(p: Pen, x: number, y: number, radius: number, color: string) {
  const bloom = p.createRadialGradient(x, y, 0, x, y, radius);
  bloom.addColorStop(0, color);
  bloom.addColorStop(1, color.slice(0, 7) + '00');
  p.fillStyle = bloom;
  p.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function line(p: Pen, from: number[], to: number[], color: string, width: number) {
  p.beginPath();
  p.moveTo(from[0], from[1]);
  p.lineTo(to[0], to[1]);
  p.strokeStyle = color;
  p.lineWidth = width;
  p.stroke();
}

function pearl(p: Pen, x: number, y: number, r: number, hue: Hue) {
  const shine = p.createRadialGradient(x - r * .3, y - r * .42, r * .05, x, y, r);
  shine.addColorStop(0, '#fff');
  shine.addColorStop(.24, hue[0]);
  shine.addColorStop(.54, hue[1]);
  shine.addColorStop(.85, hue[2]);
  shine.addColorStop(1, hue[0]);
  p.fillStyle = shine;
  p.beginPath();
  p.arc(x, y, r, 0, Math.PI * 2);
  p.fill();
}

function field(p: Pen, warm: boolean) {
  const random = generator(24113);
  p.fillStyle = '#0b1533';
  p.fillRect(0, 0, 900, 600);
  mist(p, 690, 0, 530, warm ? '#ee917b8f' : '#845cd58d');
  mist(p, 45, 458, 575, '#2178a3a6');
  mist(p, 440, 260, 410, '#3c60b773');
  // Fine caustic strands and suspended motes give each plate the same depth.
  p.globalCompositeOperation = 'screen';
  for (let i = 0; i < 72; i++) {
    p.beginPath();
    p.moveTo(-10, 438 + i * 2);
    p.bezierCurveTo(180, 170 + i * 8, 715, 670 - i * 12, 915, 195 - i * 2);
    p.strokeStyle = i % 6 ? '#94b9ff0c' : '#abc9ff27';
    p.lineWidth = i % 6 ? .75 : 1;
    p.stroke();
  }
  for (let i = 0; i < 1380; i++) {
    const x = 900 * random(), y = 600 * random(), r = random() ** 5 * 2 + .35;
    if (i < 38) mist(p, x, y, random() * 19 + 5, i % 3 ? '#7bc6ff40' : '#ffdeba3c');
    p.fillStyle = i % 4 === 0 ? '#ffe6c8a1' : '#becfff82';
    p.beginPath();
    p.arc(x, y, r, 0, 2 * Math.PI);
    p.fill();
  }
  p.globalCompositeOperation = 'source-over';
}

function doubleHelix(p: Pen) {
  const random = generator(21);
  const beads: Bead[] = [];
  p.save();
  p.translate(450, 292);
  p.rotate(-.52);
  const at = (t: number, side: number) => {
    const phase = t * .015 + .8 + side * Math.PI;
    const spread = 119 + Math.cos(t * .007) * 13;
    const z = Math.sin(phase);
    return [t + 25 * z, Math.cos(phase) * spread + 28 * Math.sin(t * .009), z];
  };
  p.lineCap = 'round';
  for (let t = -620, i = 0; t < 620; t += 33, i++) {
    const a = at(t, 0), b = at(t, 1);
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const hue = i % 3 ? aqua : lilac;
    line(p, a, b, '#03092d67', 15);
    line(p, a, m, hue[1] + 'ab', 9);
    line(p, b, m, apricot[1] + 'bb', 9);
    line(p, [a[0], a[1] - 2], [b[0], b[1] - 2], '#fff8ef96', 2.4);
    pearl(p, m[0], m[1], 3, apricot);
  }
  for (const side of [0, 1]) {
    const hue = side ? aqua : apricot;
    for (let t = -620; t <= 620; t += 2) {
      const [x, y, z] = at(t, side);
      if (t % 10 === 0) mist(p, x, y, 36 + 18 * z, hue[1] + '20');
      if (t % 4 === 0) beads.push({x, y, z, hue, r: 9.5 + 4 * z});
      for (let i = 0; i < 5; i++) {
        const offset = (random() - .5) * (i < 3 ? 34 : 88);
        beads.push({x: x + (random() - .5) * 31, y: y + offset, z: z + .1,
          r: .6 + random() ** 2 * (i < 3 ? 5 : 2.6), hue: i ? hue : lilac});
      }
    }
  }
  for (const {x, y, z, r, hue} of beads.sort((a, b) => a.z - b.z)) {
    p.globalAlpha = Math.min(1, .82 + z * .27);
    pearl(p, x, y, r, hue);
  }
  p.restore();
}

function spectrum(p: Pen, watermark: boolean) {
  const colors = [aqua, lilac, apricot, sky];
  p.save();
  p.translate(450, 290);
  p.rotate(watermark ? -.37 : -.17);
  p.globalCompositeOperation = 'screen';
  for (let layer = 0; layer < 4; layer++) {
    const hue = colors[layer];
    for (let i = 0; i < 46; i++) {
      p.beginPath();
      for (let x = -575; x <= 575; x += 3) {
        const t = i / 45;
        const a = x * .008 + t * 1.85 + layer * 1.72;
        let y = 124 * Math.sin(a) + 56 * Math.cos(1.64 * a - t) + t * 43;
        if (!watermark) {
          const u = x - 370 * Math.round((x - 92 * layer) / 370) - 92 * layer;
          y = 100 + 27 * Math.cos(2 * a) + t * 36 - 299 * Math.exp(-(u * u) / (1100 + i * 25));
        }
        if (x === -575) p.moveTo(x, y);
        else p.lineTo(x, y);
        if (i % 11 === 0 && x % 11 === 1) mist(p, x, y, 18, hue[1] + '36');
      }
      p.strokeStyle = hue[i === 0 ? 0 : 1] + (i % 9 ? '32' : '9a');
      p.lineWidth = i % 9 ? .85 : 1.9;
      p.stroke();
    }
  }
  if (watermark) {
    const random = generator(118);
    for (let i = 0; i <= 72; i++) {
      const x = (i - 36) * 12;
      const y = 57 * Math.sin(x * .015) + 52 * Math.cos(x * .008);
      const d = random() ** 1.4 * 80 + 8;
      line(p, [x, y - d], [x, y + d], i % 2 ? '#87e7ff6e' : '#f6c8fe61', i % 4 ? 3 : 7);
      pearl(p, x, y - d, 2 + random() * 4, hues[i % 4]);
    }
  }
  p.restore();
}

function alignment(p: Pen) {
  p.save();
  p.translate(450, 294);
  p.rotate(-.135);
  p.font = '500 37px Consolas, monospace';
  p.textAlign = 'center';
  p.textBaseline = 'middle';
  ['ACGTACGT', 'ACG-ATGT'].forEach((row, j) => Array.from(row).forEach((c, i) => {
    const x = (i - 3.5) * 99, y = j ? 86 : -86;
    const hue = hues['ACGT'.indexOf(c)] || lilac;
    if (!j) {
      p.setLineDash(i === 3 ? [4, 12] : []);
      line(p, [x, -48], [x, 48], i === 5 || i === 3 ? '#ffc59a' : '#bcf5ff9c', 3);
      p.setLineDash([]);
      if (i === 5) pearl(p, x, 0, 11, apricot);
    }
    if (i) line(p, [x - 62, y], [x - 36, y], '#a8ccff', 2);
    mist(p, x, y, 78, hue[1] + '73');
    if (c !== '-') pearl(p, x, y, 35, hue);
    p.fillStyle = c === '-' ? '#fff' : '#102346';
    p.fillText(c, x, y);
  }));
  p.restore();
}

function layers(p: Pen) {
  p.save();
  p.translate(450, 298);
  for (const [i, title] of ['AlphaFold DB', 'PDB', 'UniProt'].entries()) {
    const y = 142 - 142 * i;
    p.save();
    p.translate(0, y);
    const hue = hues[i];
    mist(p, 0, 0, 240, hue[1] + '67');
    const glass = p.createLinearGradient(-275, -78, 260, 130);
    glass.addColorStop(0, hue[1]);
    glass.addColorStop(.5, hue[2] + '66');
    glass.addColorStop(1, hue[0]);
    p.fillStyle = glass;
    p.beginPath();
    p.moveTo(-300, -2);
    p.lineTo(-36, -108);
    p.lineTo(300, 3);
    p.lineTo(37, 115);
    p.closePath();
    p.fill();
    p.lineWidth = 2;
    p.strokeStyle = hue[0];
    p.stroke();
    for (let k = 0; k < 16; k++) {
      line(p, [-300 + 16.5 * k, -2 - 6.625 * k], [37 + 16.45 * k, 115 - 7 * k], '#fefaff38', 1);
    }
    pearl(p, 37, 115, 8, hue);
    p.rotate(.326);
    p.font = '26px Consolas, monospace';
    p.fillStyle = '#fff';
    p.fillText(title, -211, 65);
    p.restore();
  }
  p.restore();
}

function model(p: Pen, residues: Residue[], confidence: boolean) {
  const points = residues.map(({x, y, z, confidence: score}) => ({
    x: x * .85 - y * .527, y: z, z: x * .527 + y * .85, score,
  }));
  const xs = points.map(q => q.x), ys = points.map(q => q.y), zs = points.map(q => q.z);
  const center = (v: number[]) => (Math.max(...v) + Math.min(...v)) / 2;
  const spread = (v: number[]) => Math.max(...v) - Math.min(...v);
  const scale = Math.min(755 / spread(xs), 485 / spread(ys));
  const cx = center(xs), cy = center(ys), cz = center(zs), dz = spread(zs);
  const beads = points.map(q => {
    const x = 450 + (q.x - cx) * scale, y = 296 + (q.y - cy) * scale;
    const z = (q.z - cz) / dz;
    const hue: Hue = confidence
      ? q.score > 90 ? ['#78c7ff', '#4285f4', '#20509a'] : q.score >= 70 ? aqua
        : q.score >= 50 ? ['#fff6d0', '#f3d35a', '#b1802e'] : ['#ffe5cd', '#ed9260', '#b85943']
      : z < -.14 ? lilac : z > .22 ? apricot : aqua;
    return {x, y, z, hue, r: (confidence ? 8.8 : 16) * (1 + z * .5)};
  });
  // Connect only adjacent residues. Draw distant bonds first so the folds read in depth.
  const segments = beads.slice(1).map((b, i) => ({a: beads[i], b, z: (b.z + beads[i].z) / 2}));
  for (const {a, b, z} of segments.sort((a, b) => a.z - b.z)) {
    p.globalAlpha = .84 + .32 * z;
    line(p, [a.x, a.y], [b.x, b.y], a.hue[2], a.r * 1.3);
    line(p, [a.x, a.y - 2], [b.x, b.y - 2], a.hue[1], a.r * .85);
    line(p, [a.x, a.y - 3], [b.x, b.y - 3], a.hue[0], a.r * .22);
    for (const q of [a, b]) pearl(p, q.x, q.y, q.r, q.hue);
  }
  p.globalAlpha = 1;
}

export default function ChapterArt({topic}: {topic: string}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const p = ref.current?.getContext('2d');
    if (!p) return;
    const controller = new AbortController();
    const draw = (residues?: Residue[]) => {
      p.setTransform(1.6, 0, 0, 1.6, 0, 0);
      field(p, topic === 'watermark' || topic === 'alignment');
      if (residues?.length) model(p, residues, topic === 'plddt');
      else if (topic === 'dna') doubleHelix(p);
      else if (topic === 'alignment') alignment(p);
      else if (topic === 'databases') layers(p);
      else spectrum(p, topic !== 'sequencing');
    };
    if (topic === 'protein' || topic === 'plddt') {
      const id = topic === 'protein' ? 'P02144' : 'P04637';
      fetch('/data/' + id + '.json', {signal: controller.signal})
        .then(r => r.json())
        .then(data => { if (!controller.signal.aborted) draw(data.residues) })
        .catch(() => { if (!controller.signal.aborted) draw() });
    } else draw();
    return () => controller.abort();
  }, [topic]);
  return <canvas className="folio-art" data-topic={topic} width={1440} height={960} ref={ref} aria-hidden="true"/>;
}

