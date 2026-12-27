// Gera loja/capturas/1.png a 6.png com o Chrome instalado. Uso: node loja/gerar-capturas.js [número]
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { PNG } = require('pngjs');

const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const saida = path.join(__dirname, 'capturas');
fs.mkdirSync(saida, { recursive: true });
const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'foque-capturas-'));
const pagina = pathToFileURL(path.join(__dirname, 'captura.html')).href;

for (const n of process.argv[2] ? [Number(process.argv[2])] : [1, 2, 3, 4, 5, 6]) {
  if (!fs.existsSync(path.join(__dirname, 'prints', `${n}.png`))) {
    console.log(n, 'sem print');
    continue;
  }
  const arquivo = path.join(saida, `${n}.png`);
  execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${perfil}`,
    '--window-size=1080,1920', '--virtual-time-budget=2000', `--screenshot=${arquivo}`, `${pagina}?n=${n}`,
  ], { stdio: 'ignore' });
  // PNG de 24 bits, sem transparência, como a Google Play pede.
  const png = PNG.sync.read(fs.readFileSync(arquivo));
  fs.writeFileSync(arquivo, PNG.sync.write(png, { colorType: 2 }));
  console.log(n, `${png.width}x${png.height}`, `${Math.round(fs.statSync(arquivo).size / 1024)} KB`);
}
