// Prepara la clave de Firebase (variable FIREBASE_SERVICE_ACCOUNT) para firebase-tools.
// Corrige alteraciones habituales al pegarla (BOM, texto sobrante, saltos de línea reales, base64).
// Si no puede, explica qué falla SIN mostrar nunca el contenido de la clave.
import { createPrivateKey } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const raw = process.env.FIREBASE_SERVICE_ACCOUNT ?? '';
const out = process.argv[2];

const parse = (s) => {
  try {
    const v = JSON.parse(s);
    return v && typeof v === 'object' ? v : null;
  } catch {
    return null;
  }
};
// dentro de una cadena JSON no puede haber saltos de línea reales: se vuelven a escapar
const escapeInStrings = (s) => {
  let res = '';
  let inStr = false;
  let esc = false;
  for (const c of s) {
    if (inStr && !esc && c === '\n') res += '\\n';
    else if (inStr && c === '\r') continue;
    else if (inStr && !esc && c === '\t') res += '\\t';
    else res += c;
    if (esc) esc = false;
    else if (inStr && c === '\\') esc = true;
    else if (c === '"') inStr = !inStr;
  }
  return res;
};
const candidates = (s) => {
  const t = s.replace(/^\uFEFF/, '').trim();
  const cut = t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1);
  return [t, cut, escapeInStrings(cut)];
};

const decoded = Buffer.from(raw, 'base64').toString('utf8');
const key = [...candidates(raw), ...(decoded.includes('{') ? candidates(decoded) : [])].map(parse).find(Boolean);

const fail = (msg) => {
  console.error('ERROR en FIREBASE_SERVICE_ACCOUNT: ' + msg);
  console.error(
    `  (longitud: ${raw.length}, líneas: ${raw.split('\n').length}, empieza por "{": ${raw.trim().startsWith('{')}, acaba en "}": ${raw.trim().endsWith('}')},` +
      ` campos presentes: ${['type', 'project_id', 'private_key_id', 'private_key', 'client_email', 'token_uri'].filter((f) => raw.includes(`"${f}"`)).join(', ') || 'ninguno'})`,
  );
  process.exit(1);
};

if (!raw.trim()) fail('la variable está vacía o no llega al build.');
if (!key) fail('no es un JSON válido ni se ha podido reparar.');
if (key.type !== 'service_account' || !key.client_email || !key.private_key) fail('es un JSON, pero no una clave de cuenta de servicio.');
if (key.project_id !== 'fakeado-2aaf4') fail('la clave es de otro proyecto de Firebase.');
try {
  createPrivateKey(key.private_key);
} catch {
  fail('el JSON es correcto, pero la clave privada está incompleta o alterada.');
}
writeFileSync(out, JSON.stringify(key), { mode: 0o600 });
console.log('Clave de Firebase correcta.');
