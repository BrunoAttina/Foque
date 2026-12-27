// Conta os caracteres de loja/textos.md e confere os limites da Google Play.
// Uso: node loja/conferir-textos.js
const fs = require('fs');
const path = require('path');

const md = fs.readFileSync(path.join(__dirname, 'textos.md'), 'utf8').replace(/\r\n/g, '\n');
const itens = (titulo) =>
  md.split(`## ${titulo}`)[1].split('\n## ')[0].split('\n').filter((l) => /^\d+\. /.test(l)).map((l) => l.replace(/^\d+\. /, ''));
const bloco = (nome) => md.match(new RegExp(`<!-- ${nome} -->\\n([\\s\\S]*?)\\n<!-- /${nome} -->`))[1];

const textos = [
  ...itens('Nome do app').map((t) => ['nome', t, 1, 30]),
  ...itens('Descrição curta').map((t) => ['curta', t, 1, 80]),
  ['completa', bloco('completa'), 1200, 2000],
  ['novidades', bloco('novidades'), 1, 500],
];
for (const [tipo, texto, min, max] of textos) {
  const n = [...texto].length;
  const certo = n >= min && n <= max;
  if (!certo) process.exitCode = 1;
  console.log(certo ? 'ok  ' : 'FORA', String(n).padStart(4), `(${min} a ${max})`, tipo, texto.slice(0, 80).replace(/\n/g, ' '));
}
