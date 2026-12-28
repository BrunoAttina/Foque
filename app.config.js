// Completa o app.json com o que depende da máquina:
// - google-services.json (Firebase, para as notificações de amigos): fica fora do repositório.
//   Sem ele o app funciona, só não recebe notificações de amigos.
// - FOQUE_DEV=1: gera o app de desenvolvimento com outro pacote, que convive com o da Play.
const fs = require('node:fs');
const path = require('node:path');

const FIREBASE = './google-services.json';

module.exports = ({ config }) => {
  const android = { ...config.android };
  if (process.env.FOQUE_DEV === '1') android.package = 'com.brunoattina.foque';
  if (fs.existsSync(path.join(__dirname, FIREBASE))) android.googleServicesFile = FIREBASE;
  return { ...config, android };
};
