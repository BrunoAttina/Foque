#!/usr/bin/env node
// Gera assets/sons/peixe.wav: dois "plips" de água, curtos e suaves. `node scripts/gerar-som-peixe.js`
const fs = require('node:fs');
const path = require('node:path');

const TAXA = 44100;
const DURACAO = 0.5;
// Uma gota: o tom sobe rápido e o som some logo.
const GOTAS = [
  { inicio: 0, de: 520, ate: 1150, sobe: 0.07, some: 0.055, volume: 0.5 },
  { inicio: 0.13, de: 700, ate: 1560, sobe: 0.08, some: 0.085, volume: 0.42 },
];

const total = Math.round(TAXA * DURACAO);
const amostras = new Float64Array(total);
for (const g of GOTAS) {
  let fase = 0;
  for (let i = Math.round(g.inicio * TAXA); i < total; i++) {
    const t = i / TAXA - g.inicio;
    const tom = g.de + (g.ate - g.de) * Math.min(1, t / g.sobe);
    fase += (2 * Math.PI * tom) / TAXA;
    const envelope = Math.min(1, t / 0.004) * Math.exp(-t / g.some);
    amostras[i] += g.volume * envelope * (Math.sin(fase) + 0.18 * Math.sin(2 * fase));
  }
}

const dados = Buffer.alloc(44 + total * 2);
dados.write('RIFF', 0);
dados.writeUInt32LE(36 + total * 2, 4);
dados.write('WAVEfmt ', 8);
dados.writeUInt32LE(16, 16);
dados.writeUInt16LE(1, 20); // PCM
dados.writeUInt16LE(1, 22); // mono
dados.writeUInt32LE(TAXA, 24);
dados.writeUInt32LE(TAXA * 2, 28);
dados.writeUInt16LE(2, 32);
dados.writeUInt16LE(16, 34);
dados.write('data', 36);
dados.writeUInt32LE(total * 2, 40);
let pico = 0;
amostras.forEach((a, i) => {
  // Some até o zero no fim, para não estalar.
  const valor = a * Math.min(1, (total - i) / (0.02 * TAXA));
  pico = Math.max(pico, Math.abs(valor));
  dados.writeInt16LE(Math.round(Math.max(-1, Math.min(1, valor)) * 32767), 44 + i * 2);
});
fs.writeFileSync(path.join(__dirname, '..', 'assets', 'sons', 'peixe.wav'), dados);
console.log(`assets/sons/peixe.wav: ${dados.length} bytes, pico ${pico.toFixed(2)}`);
