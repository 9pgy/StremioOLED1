const fs = require('fs');
const path = require('path');
const JavaScriptObfuscator = require('javascript-obfuscator');

const outDir = path.join(__dirname, 'dist');
fs.mkdirSync(outDir, { recursive: true });

for (const { name, target } of [
  { name: 'main.js', target: 'node' },
  { name: 'preload.js', target: 'node' },
  { name: 'bundle.js', target: 'browser' }
]) {
  const code = fs.readFileSync(path.join(__dirname, 'src', name), 'utf8');
  const out = JavaScriptObfuscator.obfuscate(code, {
    compact: true,
    controlFlowFlattening: false,
    deadCodeInjection: false,
    disableConsoleOutput: true,
    identifierNamesGenerator: 'hexadecimal',
    renameGlobals: false,
    selfDefending: false,
    stringArray: true,
    stringArrayEncoding: [],
    stringArrayRotate: true,
    stringArrayShuffle: true,
    stringArrayThreshold: 0.75,
    target
  });
  fs.writeFileSync(path.join(outDir, name), out.getObfuscatedCode(), 'utf8');
}
