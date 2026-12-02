// tools/verificar.mjs — rede de segurança do editor Nebulosa.
// Rode antes de cada commit:   node tools/verificar.mjs
//
// Opções:
//   --gravar-rostos   grava os rostos de referência em tests/golden/rostos-v0.2.0.json.
//                     Só na fase 0, com o editor ainda igual à v0.2.0. Não sobrescreve sem --sobrescrever.
//   --versao X.Y.Z    pasta dos prints (padrão: a primeira versão listada no CHANGELOG.md)
//   --sem-prints      não tira prints (mais rápido)
//   --editor ARQUIVO  testa outro arquivo no lugar de editor/index.html (serve para testar o próprio teste)
//
// Termina com "RESULTADO: PASSOU" (código 0) ou "RESULTADO: FALHOU" (código 1).

import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GOLDEN = path.join(RAIZ, 'tests', 'golden', 'rostos-v0.2.0.json');

// Os 3 DNAs de teste (escolhidos na fase 0 para cobrir partes diferentes do motor).
// O mesmo DNA + arquétipo + edição tem que dar o mesmo rosto em todas as versões do editor.
const DNAS = [
  { codigo: 'AB-3F9C-21E7-P', arquetipo: 'equilibrado', edicao: 'petg', cobre: 'rosto que abre o editor; fundo escuro; pupila desenhada com efeito' },
  { codigo: 'AB-86B0-7A17-K', arquetipo: 'ranzinza', edicao: 'resina', cobre: 'ciclope; fundo claro; efeito no olho e na boca' },
  { codigo: 'AB-B072-B51C-4', arquetipo: 'curioso', edicao: 'resina', cobre: 'terceiro olho (lendário); efeito na boca e na bochecha' },
];
// telas da fase 6b: endereço, nome na migalha, módulo e quantos botões estrela (amarelos) a tela pode ter
// 0.10.1: "Sortear rosto" fica sempre junto do bicho e é a única estrela; o Céu não tem palco, então nenhuma
const TELAS = [
  { r: '/', nome: 'Início', m: 'criar', estrelas: 1 },
  { r: '/rosto', nome: 'Rosto', m: 'grupo', estrelas: 1 },
  ...['olhos', 'pupilas', 'boca', 'bochechas', 'contorno', 'terceiro'].map(p => ({ r: '/rosto/' + p, nome: { olhos: 'Olhos', pupilas: 'Pupilas', boca: 'Boca', bochechas: 'Bochechas', contorno: 'Contorno', terceiro: 'Terceiro olho' }[p], m: 'parte', estrelas: 1 })),
  { r: '/rosto/olhos/forma', nome: 'Forma', m: 'formas', estrelas: 1 },
  { r: '/rosto/olhos/cor', nome: 'Cor', m: 'poses', estrelas: 1 },
  { r: '/rosto/olhos/efeitos', nome: 'Efeitos', m: 'formas', estrelas: 1 },
  { r: '/rosto/olhos/animar', nome: 'Animar', m: 'poses', estrelas: 1 },
  { r: '/corpo', nome: 'Corpo', m: 'grupo', estrelas: 1 },
  { r: '/corpo/case', nome: 'Case e cor', m: 'corpo', estrelas: 1 },
  { r: '/corpo/material', nome: 'Material', m: 'corpo', estrelas: 1 },
  { r: '/jeito', nome: 'Jeito de ser', m: 'grupo', estrelas: 1 },
  { r: '/jeito/personalidade', nome: 'Personalidade', m: 'pers', estrelas: 1 },
  { r: '/jeito/emocoes', nome: 'Emoções', m: 'poses', estrelas: 1 },
  { r: '/ceu', nome: 'Céu', m: 'galeria', estrelas: 0 },
  { r: '/especie', nome: 'Regras da espécie', m: 'especie', estrelas: 1 },
  { r: '/testar', nome: 'Testar', m: 'sim', estrelas: 1 },
];
// tablet alvo: XPPen Magic Drawing Pad (3:2). Até o Raphael medir, 1440×960 e 1080×720, deitado e em pé.
const TAMANHOS = [{ w: 1440, h: 900 }, { w: 1024, h: 768 }, { w: 375, h: 812, toque: true }, { w: 768, h: 1024, toque: true },
  { w: 1440, h: 960, toque: true }, { w: 960, h: 1440, toque: true }, { w: 1080, h: 720, toque: true }, { w: 720, h: 1080, toque: true }];

const args = process.argv.slice(2);
const valorArg = nome => { const i = args.indexOf(nome); return i >= 0 ? args[i + 1] : null; };
const GRAVAR = args.includes('--gravar-rostos');
const SEM_PRINTS = args.includes('--sem-prints');
const EDITOR = path.resolve(valorArg('--editor') || path.join(RAIZ, 'editor', 'index.html'));
const VERSAO = valorArg('--versao') || versaoDoChangelog();
const PASTA_PRINTS = path.join(RAIZ, 'tests', 'prints', VERSAO);

let chromium;
try { ({ chromium } = await import('playwright')); } catch {
  console.error('O Playwright não está instalado. Na pasta do projeto, rode:\n  npm install\n  npx playwright install chromium');
  process.exit(1);
}

/* ---------- registro dos resultados ---------- */
const resultados = [];
const errosPagina = []; // erros de console e de script, de todas as páginas abertas
function registrar(nome, ok, detalhes = []) {
  resultados.push({ nome, ok, detalhes });
  console.log(`${ok ? 'OK    ' : 'FALHOU'}  ${nome}`);
  for (const d of detalhes) console.log(`          ${d}`);
}
async function etapa(nome, fn) {
  try { await fn(); } catch (e) { registrar(nome, false, [`erro inesperado: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`]); }
}

/* ---------- utilidades ---------- */
function versaoDoChangelog() {
  try {
    const m = fs.readFileSync(path.join(RAIZ, 'CHANGELOG.md'), 'utf8').match(/^## \[(\d+\.\d+\.\d+)\]/m);
    return m ? m[1] : 'sem-versao';
  } catch { return 'sem-versao'; }
}
const sha256 = txt => crypto.createHash('sha256').update(txt).digest('hex');
const canonico = v => Array.isArray(v) ? `[${v.map(canonico).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${canonico(v[k])}`).join(',')}}`
  : JSON.stringify(v);
const semAcento = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const slug = s => semAcento(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'aba';

// Math.random com semente fixa em todas as páginas de teste: a Galeria e o piscar saem iguais a cada rodada.
// Não afeta o sorteio do DNA (o motor não usa Math.random).
function sementeFixa() {
  let s = 20261130;
  Math.random = function () {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- servidor local (o editor abre por http, como no Live Server e no GitHub Pages) ---------- */
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
};
function abrirServidor() {
  return new Promise(pronto => {
    const srv = http.createServer(async (req, resp) => {
      try {
        const url = new URL(req.url, 'http://local');
        if (url.pathname === '/favicon.ico') { resp.writeHead(204).end(); return; }
        let arq = url.pathname === '/editor/index.html' ? EDITOR : path.normalize(path.join(RAIZ, decodeURIComponent(url.pathname)));
        if (arq !== EDITOR && !arq.startsWith(RAIZ)) { resp.writeHead(403).end(); return; }
        const info = await fsp.stat(arq).catch(() => null);
        if (info && info.isDirectory()) arq = path.join(arq, 'index.html');
        const dados = await fsp.readFile(arq);
        resp.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        resp.end(dados);
      } catch { resp.writeHead(404).end(); }
    });
    srv.listen(0, '127.0.0.1', () => pronto(srv));
  });
}

/* ---------- abrir o editor numa aba limpa (sem localStorage nem IndexedDB) ---------- */
function vigiar(page, rotulo) {
  page.on('console', m => { if (m.type() === 'error') errosPagina.push(`[${rotulo}] console: ${m.text()}`); });
  page.on('pageerror', e => errosPagina.push(`[${rotulo}] erro de script: ${e.message}`));
  page.on('requestfailed', r => {
    const u = r.url();
    if (u.startsWith('blob:') || u.startsWith('data:')) return; // download do save usa blob:
    errosPagina.push(`[${rotulo}] recurso não carregou: ${u} (${r.failure() ? r.failure().errorText : '?'})${/fonts\.(googleapis|gstatic)/.test(u) ? ' — sem internet? as fontes vêm do Google Fonts' : ''}`);
  });
  page.on('dialog', d => (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}));
}
async function abrirEditor(browser, base, tam, rotulo) {
  const ctx = await browser.newContext({ viewport: { width: tam.w, height: tam.h }, deviceScaleFactor: 1, acceptDownloads: true, ...(tam.toque ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript(sementeFixa);
  const page = await ctx.newPage();
  vigiar(page, rotulo);
  await page.goto(`${base}/editor/index.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof drawFace === 'function' && typeof saveSP === 'function', null, { timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  return { ctx, page };
}

/* =====================================================================
   1. Variáveis CSS: todo var(--x) usado tem que estar definido
   ===================================================================== */
function checarVariaveisCss(html) {
  // tira comentários só de dentro dos <style> (no JavaScript poderia cortar código)
  const limpo = html.replace(/<style[^>]*>([\s\S]*?)<\/style>/gi, (b, css) => b.replace(css, () => css.replace(/\/\*[\s\S]*?\*\//g, '')));
  const usados = new Map();
  for (const m of limpo.matchAll(/var\(\s*--([\w-]+)\s*([,)])/g)) {
    const u = usados.get(m[1]) || { sem: 0, com: 0 };
    if (m[2] === ',') u.com++; else u.sem++;
    usados.set(m[1], u);
  }
  const definidos = new Set();
  for (const m of limpo.matchAll(/(?:^|[;{\s"'`])--([\w-]+)\s*:/g)) definidos.add(m[1]);
  for (const m of limpo.matchAll(/setProperty\(\s*['"`]--([\w-]+)/g)) definidos.add(m[1]);
  const indefinidos = [...usados].filter(([n, u]) => u.sem > 0 && !definidos.has(n)).map(([n]) => `--${n}`);
  const soComReserva = [...usados].filter(([n, u]) => u.sem === 0 && !definidos.has(n)).map(([n]) => `--${n}`);
  const det = [`${usados.size} variáveis usadas, ${definidos.size} definidas`];
  if (soComReserva.length) det.push(`sem definição mas com valor reserva (ok): ${soComReserva.join(', ')}`);
  if (indefinidos.length) det.push(`USADAS SEM DEFINIÇÃO: ${indefinidos.join(', ')}`);
  registrar('Variáveis CSS definidas', indefinidos.length === 0, det);
}

/* =====================================================================
   2. Regras CSS duplicadas (mesmo seletor duas vezes no mesmo nível)
   ===================================================================== */
function regrasCss(css) {
  const regras = [];
  const varrer = (ini, fim, contexto) => {
    let i = ini;
    while (i < fim) {
      const abre = css.indexOf('{', i);
      if (abre < 0 || abre >= fim) break;
      let prof = 1, j = abre + 1;
      while (j < fim && prof) { if (css[j] === '{') prof++; else if (css[j] === '}') prof--; j++; }
      const cab = css.slice(i, abre).trim().replace(/\s+/g, ' ');
      if (/^@(media|supports|layer|container)/.test(cab)) varrer(abre + 1, j - 1, `${contexto}${cab} `);
      else if (!cab.startsWith('@')) regras.push({ contexto: contexto.trim() || '(topo)', seletor: cab });
      i = j;
    }
  };
  varrer(0, css.length, '');
  return regras;
}
function checarCssDuplicado(html) {
  const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const regras = regrasCss(css), vistos = new Map();
  for (const r of regras) { const k = `${r.contexto} ⟶ ${r.seletor}`; vistos.set(k, (vistos.get(k) || 0) + 1); }
  const dup = [...vistos].filter(([, n]) => n > 1).map(([k, n]) => `${k} (${n}×)`);
  registrar('Regras CSS sem duplicata', dup.length === 0, [`${regras.length} regras`, ...dup.map(d => `DUPLICADA: ${d}`)]);
}

/* 2b. Hex solto fora do :root (DESIGN.md: só os tokens; cor nova = token novo) */
function checarHexSolto(html) {
  const blocos = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1].replace(/\/\*[\s\S]*?\*\//g, ''));
  const achados = [];
  for (const css of blocos) {
    const semRoot = css.replace(/:root\s*\{[^}]*\}/g, '');
    for (const m of semRoot.matchAll(/[^{};]*\{[^{}]*#[0-9a-fA-F]{3,8}\b[^{}]*\}/g)) achados.push(m[0].trim().replace(/\s+/g, ' ').slice(0, 90));
  }
  const corpo = html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '');
  for (const m of corpo.matchAll(/style="([^"]*#[0-9a-fA-F]{3,8}\b[^"]*)"/g)) achados.push(`style="${m[1].slice(0, 60)}"`);
  registrar('Sem cor hex solta fora do :root', achados.length === 0, achados.length ? achados.slice(0, 10).map(a => `HEX SOLTO: ${a}`) : ['todas as cores do CSS vêm dos tokens']);
}

/* auditoria de identidade em cada aba (DESIGN.md): caixa alta, "·", seta em botão, amarelo cheio por área, mono fora do DNA */
function auditarDesign() {
  const problemas = [], visto = new Set(), anota = t => { if (!visto.has(t)) { visto.add(t); problemas.push(t); } };
  const visivel = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[hidden]');
  const nome = el => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''} "${(el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30)}"`;
  const hexRgb = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); const n = parseInt(h, 16); return `rgb(${n >> 16 & 255}, ${n >> 8 & 255}, ${n & 255})`; };
  const amarelo = hexRgb(getComputedStyle(document.documentElement).getPropertyValue('--accent').trim());
  const porArea = new Map();
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('script,style,canvas,svg,option') || !visivel(el)) continue;
    const st = getComputedStyle(el);
    const texto = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
    if (texto && st.textTransform === 'uppercase') anota(`caixa alta: ${nome(el)}`);
    if (texto && /\s·\s/.test(texto)) anota(`"·" juntando informação: ${nome(el)}`);
    if (texto && /mono|menlo|consolas|courier/i.test(st.fontFamily) && !el.closest('#code,#stCode,.code,textarea')) anota(`mono fora do DNA: ${nome(el)}`);
    if (el.matches('button,a,[role=button]')) {
      if (/[→←]/.test(el.textContent)) anota(`seta em botão: ${nome(el)}`);
      if (st.backgroundColor === amarelo) {
        const area = el.closest('.grp,.mod,.barra,.top,.stage,.fCanvas,.toast,.ctxBar') || document.body;
        const lista = porArea.get(area) || []; lista.push(el); porArea.set(area, lista);
      }
    }
  }
  for (const [area, lista] of porArea) if (lista.length > 1) anota(`${lista.length} botões amarelos cheios na mesma área (${nome(area).slice(0, 40)}): ${lista.map(b => `"${b.textContent.trim().slice(0, 20)}"`).join(', ')}`);
  return problemas;
}

/* algo saiu da tela de lado? (o body tem overflow-x:clip, então olho elemento por elemento, fora de áreas que rolam de propósito) */
// toque (fase 5b): todo controle visível com 44×44 px ou mais e nenhum texto abaixo de 12 px
function auditarToque() {
  const visivel = el => { if (el.closest('[hidden]')) return false; const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const nome = el => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''} "${(el.textContent || el.getAttribute('aria-label') || el.value || '').trim().slice(0, 18)}"`;
  const pequenos = new Set(), textos = new Set();
  for (const el of document.querySelectorAll('button,select,input,summary,a[href],textarea')) {
    if (el.type === 'hidden' || el.type === 'file' || !visivel(el)) continue;
    const alvo = (el.type === 'checkbox' || el.type === 'radio') && el.closest('label') ? el.closest('label') : el;
    const r = alvo.getBoundingClientRect();
    if (r.width < 43.5 || r.height < 43.5) pequenos.add(`${nome(el)} ${Math.round(r.width)}×${Math.round(r.height)}`);
  }
  for (const el of document.body.querySelectorAll('*')) {
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || !visivel(el)) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize); if (fs < 12) textos.add(`${nome(el)} ${fs}px`);
  }
  return { pequenos: [...pequenos], textos: [...textos] };
}
function auditarLargura() {
  const W = document.documentElement.clientWidth, fora = [];
  const rolaDentro = el => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o !== 'visible') return true; } return false; };
  if (document.documentElement.scrollWidth > W) fora.push(`a página tem ${document.documentElement.scrollWidth} px de largura para ${W} px de tela`);
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('[hidden],script,style') || !el.getClientRects().length || getComputedStyle(el).position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.width && (r.right > W + 1 || r.left < -1) && !rolaDentro(el)) { fora.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''} vai até ${Math.round(r.right)} px`); if (fora.length > 4) break; }
  }
  return fora;
}

/* =====================================================================
   3. Rostos de referência (determinismo)
   O rosto neutro de cada DNA é desenhado pelo próprio motor (drawFace, o mesmo caminho da Galeria
   e dos Favoritos) numa tela fixa de 412×412 px, o tamanho do display do toy. Assim o teste não
   depende do layout, que vai mudar nas fases 3 e 5. Para congelar a animação: tempo t = 0, sem piscar,
   sem balanço, sem física, e performance.now() parado em 0 durante o desenho (os efeitos das formas
   desenhadas de boca e bochecha usam esse relógio). A espécie é a que a página carrega numa aba
   limpa (SPECIES0 + migrações), lida pelo saveSP().
   ===================================================================== */
async function desenharRostos(page) {
  return page.evaluate(dnas => {
    saveSP();
    const SP = JSON.parse(localStorage.getItem('nebulosaSP'));
    performance.now = () => 0;
    try {
      if (performance.now() !== 0) throw new Error('não deu para congelar performance.now()');
      return dnas.map(d => {
        const hex = d.codigo.replace(/^AB-/, '').slice(0, 9).replace('-', '');
        if (fmtCode(hex) !== d.codigo) throw new Error(`código inválido: ${d.codigo}`);
        const ph = phenotype(genome(hex, SP), d.arquetipo, d.edicao, SP, 1);
        const cv = document.createElement('canvas');
        cv.width = cv.height = 412;
        drawFace(cv.getContext('2d'), 412, ph.base, ph, 0, 1, 0, staticMorph(ph));
        return { hex, nivel: ph.tier, fenotipo: JSON.stringify(ph), png: cv.toDataURL('image/png') };
      });
    } finally { delete performance.now; }
  }, DNAS);
}
async function pixelsDiferentes(page, a, b) {
  return page.evaluate(async ([a, b]) => {
    const carregar = src => new Promise((ok, erro) => { const im = new Image(); im.onload = () => ok(im); im.onerror = erro; im.src = src; });
    const [A, B] = await Promise.all([carregar(a), carregar(b)]);
    const w = Math.max(A.width, B.width), h = Math.max(A.height, B.height);
    const px = im => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0); return x.getImageData(0, 0, w, h).data; };
    const da = px(A), db = px(B);
    let n = 0;
    for (let i = 0; i < da.length; i += 4) if (da[i] !== db[i] || da[i + 1] !== db[i + 1] || da[i + 2] !== db[i + 2] || da[i + 3] !== db[i + 3]) n++;
    return { n, total: w * h };
  }, [a, b]);
}
async function checarRostos(browser, base) {
  const nome = GRAVAR ? 'Rostos de referência gravados' : 'Mesmo DNA, mesmo rosto (3 DNAs)';
  const { ctx, page } = await abrirEditor(browser, base, TAMANHOS[0], 'rostos');
  try {
    const rostos = await desenharRostos(page);
    if (GRAVAR) {
      if (fs.existsSync(GOLDEN) && !args.includes('--sobrescrever')) {
        registrar(nome, false, ['tests/golden/rostos-v0.2.0.json já existe. Os rostos de referência são gravados uma vez só (fase 0).', 'Para regravar de propósito, use também --sobrescrever.']);
        return;
      }
      const pwVersao = JSON.parse(fs.readFileSync(path.join(RAIZ, 'node_modules', 'playwright', 'package.json'), 'utf8')).version;
      const dados = {
        descricao: 'Rostos de referência do motor Nebulosa (editor 0.2.3, motor igual ao da v0.2.0, commit 8452816). Gravados uma vez na fase 0 da modernização da interface; toda versão nova do editor tem que desenhar exatamente estes rostos.',
        metodo: 'drawFace(ctx, 412, ph.base, ph, t=0, piscar=1, balanço=0, staticMorph(ph)) numa tela de 412×412 px; sem física; performance.now() congelado em 0 durante o desenho; espécie = a que a página carrega numa aba limpa (SPECIES0 + migrações); sorte = 1.',
        gravadoEm: new Date().toISOString().slice(0, 10),
        navegador: `Chromium ${browser.version()} (Playwright ${pwVersao})`,
        rostos: DNAS.map((d, i) => ({
          codigo: d.codigo, hex: rostos[i].hex, arquetipo: d.arquetipo, edicao: d.edicao, nivel: rostos[i].nivel, cobre: d.cobre,
          fenotipoSha256: sha256(rostos[i].fenotipo), pngSha256: sha256(rostos[i].png), png: rostos[i].png,
        })),
      };
      await fsp.mkdir(path.dirname(GOLDEN), { recursive: true });
      await fsp.writeFile(GOLDEN, JSON.stringify(dados, null, 1) + '\n');
      for (const [i, d] of DNAS.entries()) {
        await fsp.writeFile(path.join(path.dirname(GOLDEN), `rosto-${i + 1}-${d.codigo}.png`), Buffer.from(rostos[i].png.split(',')[1], 'base64'));
      }
      registrar(nome, true, DNAS.map((d, i) => `${d.codigo} · ${d.arquetipo} · ${d.edicao} · ${rostos[i].nivel}: gravado`));
      return;
    }
    if (!fs.existsSync(GOLDEN)) { registrar(nome, false, ['Falta tests/golden/rostos-v0.2.0.json. Grave na fase 0 com --gravar-rostos.']); return; }
    const ref = JSON.parse(await fsp.readFile(GOLDEN, 'utf8'));
    const det = []; let ok = true;
    for (const [i, d] of DNAS.entries()) {
      const r = ref.rostos.find(x => x.codigo === d.codigo && x.arquetipo === d.arquetipo && x.edicao === d.edicao);
      if (!r) { ok = false; det.push(`${d.codigo}: não está no arquivo de referência`); continue; }
      const fenOk = r.fenotipoSha256 === sha256(rostos[i].fenotipo), pngOk = r.png === rostos[i].png;
      if (fenOk && pngOk) { det.push(`${d.codigo} · ${d.arquetipo} · ${d.edicao}: igual`); continue; }
      ok = false;
      const dif = pngOk ? { n: 0, total: 0 } : await pixelsDiferentes(page, r.png, rostos[i].png);
      await fsp.mkdir(PASTA_PRINTS, { recursive: true });
      const arq = path.join(PASTA_PRINTS, `rosto-${i + 1}-MUDOU-${d.codigo}.png`);
      await fsp.writeFile(arq, Buffer.from(rostos[i].png.split(',')[1], 'base64'));
      det.push(`${d.codigo}: MUDOU — fenótipo ${fenOk ? 'igual' : 'DIFERENTE'}, ${dif.n} de ${dif.total} pixels diferentes. Compare tests/golden/rosto-${i + 1}-${d.codigo}.png com ${path.relative(RAIZ, arq)}`);
      if (fenOk) det.push('   (fenótipo igual e só pixels diferentes: pode ser troca da versão do navegador do Playwright)');
    }
    registrar(nome, ok, det);
  } finally { await ctx.close(); }
}

/* =====================================================================
   4. Salvar → recarregar → abrir: formas e poses voltam iguais
   ===================================================================== */
async function checarSave(browser, base) {
  const nome = 'Salvar, recarregar e abrir o save';
  const tmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'nebulosa-verificar-'));
  const espécieDaPagina = page => page.evaluate(() => { saveSP(); return JSON.parse(localStorage.getItem('nebulosaSP')); });
  const MARCA = 'Teste do save (verificar.mjs)';
  try {
    // a) aba 1: abre um save com uma marca (forma renomeada e pose alterada), como trabalho do dia
    const a = await abrirEditor(browser, base, TAMANHOS[0], 'save-1');
    const sp = await espécieDaPagina(a.page);
    const idForma = Object.keys(sp.formas)[0];
    const pose = Object.keys(sp.poses).find(k => k !== 'neutro');
    sp.formas[idForma].nome = MARCA;
    sp.poses[pose].d = { ...(sp.poses[pose].d || {}), eyeW: 0.123 };
    const arqMarcado = path.join(tmp, 'save-com-marca.json');
    await fsp.writeFile(arqMarcado, JSON.stringify(sp));
    await a.page.setInputFiles('#openFileIn', arqMarcado);
    await a.page.waitForFunction(([id, m]) => { saveSP(); const s = JSON.parse(localStorage.getItem('nebulosaSP')); return s.formas[id] && s.formas[id].nome === m; }, [idForma, MARCA], { timeout: 5000 });
    // indicador de salvo (fase 1): abrir → "Salvo"; desfazer → "Mudanças não salvas" e aviso ao fechar; refazer → "Salvo"
    const det = [];
    let ok = true;
    const estado = async () => {
      await a.page.waitForTimeout(700);
      return a.page.evaluate(() => {
        const ev = new Event('beforeunload', { cancelable: true });
        dispatchEvent(ev);
        return { txt: document.querySelector('#salvoTxt').textContent, avisa: ev.defaultPrevented };
      });
    };
    const e1 = await estado();
    await a.page.evaluate(() => document.querySelector('#undo').click());
    const e2 = await estado();
    await a.page.evaluate(() => document.querySelector('#redo').click());
    const e3 = await estado();
    const indicadorOk = /^Salvo/.test(e1.txt) && !e1.avisa && /não salvas/.test(e2.txt) && e2.avisa && /^Salvo/.test(e3.txt) && !e3.avisa;
    if (!indicadorOk) ok = false;
    det.push(`indicador: abrir "${e1.txt}"${e1.avisa ? ' (avisa ao fechar!)' : ''} → desfazer "${e2.txt}"${e2.avisa ? ' + aviso ao fechar' : ' (SEM aviso ao fechar)'} → refazer "${e3.txt}"${indicadorOk ? '' : ' — ERRADO'}`);
    // nome de cópia limpo
    const nomes = await a.page.evaluate(() => [nomeLivre('arqueado (cópia) (cópia)', 'olho'), nomeLivre('Olho arredondado (editável) (cópia)', 'olho'), nomeLivre('Circulo (cópia) 3', 'olho')]);
    const nomesOk = nomes.every(n => !/[()]/.test(n) && n.trim() === n && n.length > 0);
    if (!nomesOk) ok = false;
    det.push(`nomes de cópia: ${nomes.map(n => `"${n}"`).join(', ')}${nomesOk ? '' : ' — AINDA SUJOS'}`);
    // b) salvar com Ctrl+S: baixa o arquivo
    await a.page.locator('body').click({ position: { x: 5, y: 5 } }).catch(() => {});
    const [download] = await Promise.all([
      a.page.waitForEvent('download', { timeout: 5000 }),
      a.page.keyboard.press('Control+s'),
    ]);
    const arqSalvo = path.join(tmp, download.suggestedFilename() || 'save.json');
    await download.saveAs(arqSalvo);
    const e4 = await estado();
    if (!/^Salvo/.test(e4.txt)) { ok = false; det.push(`depois do Ctrl+S o indicador diz "${e4.txt}"`); }
    await a.ctx.close();
    const salvo = JSON.parse(await fsp.readFile(arqSalvo, 'utf8'));
    det.unshift(`Ctrl+S baixou: ${download.suggestedFilename()}`);
    if (!(salvo.formas && salvo.formas[idForma] && salvo.formas[idForma].nome === MARCA && salvo.poses[pose].d.eyeW === 0.123)) {
      ok = false; det.push('o arquivo baixado não tem as mudanças feitas antes de salvar');
    }
    // c) recarregar num navegador limpo (sem localStorage): volta a espécie padrão, sem a marca
    const b = await abrirEditor(browser, base, TAMANHOS[0], 'save-2');
    const padrao = await espécieDaPagina(b.page);
    if (padrao.formas[idForma] && padrao.formas[idForma].nome === MARCA) { ok = false; det.push('a aba limpa já começou com a marca (o teste não provaria nada)'); }
    // d) abrir o save baixado: formas e poses têm que voltar iguais
    await b.page.setInputFiles('#openFileIn', arqSalvo);
    await b.page.waitForFunction(([id, m]) => { saveSP(); const s = JSON.parse(localStorage.getItem('nebulosaSP')); return s.formas[id] && s.formas[id].nome === m; }, [idForma, MARCA], { timeout: 5000 }).catch(() => {});
    const aberto = await espécieDaPagina(b.page);
    await b.ctx.close();
    const formasOk = canonico(aberto.formas) === canonico(salvo.formas), posesOk = canonico(aberto.poses) === canonico(salvo.poses);
    det.push(`formas: ${formasOk ? `iguais (${Object.keys(salvo.formas).length})` : 'DIFERENTES'} · poses: ${posesOk ? `iguais (${Object.keys(salvo.poses).length})` : 'DIFERENTES'}`);
    registrar(nome, ok && formasOk && posesOk, det);
  } finally { await fsp.rm(tmp, { recursive: true, force: true }); }
}

/* contraste (WCAG): texto comum ≥ 4,5:1, texto grande ≥ 3:1; controles desabilitados ficam de fora */
function auditarContraste() {
  const cor = c => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const sobre = (cima, baixo) => ({ r: cima.r * cima.a + baixo.r * (1 - cima.a), g: cima.g * cima.a + baixo.g * (1 - cima.a), b: cima.b * cima.a + baixo.b * (1 - cima.a), a: 1 });
  const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const fundo = el => { const pilha = []; for (let e = el; e; e = e.parentElement) pilha.unshift(e); let c = { r: 255, g: 255, b: 255, a: 1 }; for (const e of pilha) { const b = cor(getComputedStyle(e).backgroundColor); if (b && b.a > 0) c = sobre(b, c); } return c; };
  const ruins = [], vistos = new Set();
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('[hidden],[aria-hidden="true"],canvas,svg,script,style,option') || e.matches(':disabled')) continue;
    const temTexto = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || e.matches('input[type=text],input[type=number],input[type=search],select,textarea');
    if (!temTexto || !e.getClientRects().length) continue;
    const st = getComputedStyle(e);
    if (st.visibility === 'hidden') continue;
    let alfa = 1; for (let x = e; x; x = x.parentElement) alfa *= +getComputedStyle(x).opacity;
    const t = cor(st.color); if (!t) continue; t.a *= alfa;
    const bg = fundo(e), fg = sobre(t, bg);
    const L1 = lum(fg), L2 = lum(bg), razao = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const px = parseFloat(st.fontSize), peso = +st.fontWeight || 400, minimo = px >= 24 || (px >= 18.66 && peso >= 700) ? 3 : 4.5;
    if (razao < minimo) {
      const txt = (e.value || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40), k = `${e.tagName}|${e.className}|${txt}`;
      if (!vistos.has(k)) { vistos.add(k); ruins.push(`"${txt || e.tagName}" ${razao.toFixed(2)}:1 (mínimo ${minimo})`); }
    }
  }
  return ruins;
}

/* foco visível: navegando só com Tab, todo elemento focado mostra um anel */
async function checarFoco(page) {
  await page.locator('body').click({ position: { x: 2, y: 300 } }).catch(() => {});
  const semAnel = [], vistos = new Set();
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab');
    const f = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      const anel = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || (s.boxShadow && s.boxShadow !== 'none');
      return { anel, nome: `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24)}"` };
    });
    if (f && !f.anel && !vistos.has(f.nome)) { vistos.add(f.nome); semAnel.push(f.nome); }
  }
  registrar('Foco visível com Tab', semAnel.length === 0, semAnel.length ? semAnel.map(s => `sem anel de foco: ${s}`) : ['30 passos de Tab, todos com anel de foco']);
}

/* =====================================================================
   Formas (fase 3): abre rápido, nenhuma forma some, ferramentas com atalho, caneta, apagar com desfazer
   ===================================================================== */
async function checarFormas(browser, base) {
  const nome = 'Formas: lista, ferramentas e caneta';
  const { ctx, page } = await abrirEditor(browser, base, TAMANHOS[0], 'formas');
  const contar = () => page.evaluate(() => { saveSP(); return Object.keys(JSON.parse(localStorage.getItem('nebulosaSP')).formas).length; });
  const ferramenta = () => page.evaluate(() => { const b = document.querySelector('.tool[aria-pressed="true"]'); return b ? b.dataset.tool : null; });
  try {
    const det = []; let ok = true;
    const ms = await page.evaluate(() => { const t0 = performance.now(); setMode('formas'); return performance.now() - t0; });
    await page.waitForTimeout(600);
    det.push(`abrir Formas: ${Math.round(ms)} ms${ms > 300 ? ' — DEVAGAR (mais de 300 ms)' : ''}`); if (ms > 300) ok = false;
    // nenhuma forma sumiu da lista: soma das categorias = desenhadas + do sistema
    const c = await page.evaluate(() => {
      saveSP(); const sp = JSON.parse(localStorage.getItem('nebulosaSP')); let soma = 0, sys = 0;
      for (const b of document.querySelectorAll('#fTipo button')) { b.click(); soma += +(document.querySelector('#fCount').textContent.match(/de (\d+)/) || [0, 0])[1]; sys += sysShapes(b.dataset.t).length; }
      document.querySelector('#fTipo button').click();
      return { soma, desenhadas: Object.keys(sp.formas).length, sys };
    });
    const somaOk = c.soma === c.desenhadas + c.sys; if (!somaOk) ok = false;
    det.push(`lista: ${c.soma} formas nas categorias (${c.desenhadas} desenhadas + ${c.sys} do sistema)${somaOk ? '' : ` — FALTAM ${c.desenhadas + c.sys - c.soma}`}`);
    await page.waitForTimeout(300);
    const t = await page.evaluate(() => { const r = document.querySelector('#fList').getBoundingClientRect(); const vis = [...document.querySelectorAll('#fList img.fThumb')].filter(i => { const b = i.getBoundingClientRect(); return b.bottom > r.top && b.top < r.bottom; }); return { vis: vis.length, ok: vis.filter(i => i.getAttribute('src')).length }; });
    if (!t.vis || t.ok < t.vis) ok = false;
    det.push(`miniaturas visíveis desenhadas: ${t.ok} de ${t.vis}`);
    await page.fill('#fBusca', 'zzzz-nada'); await page.waitForTimeout(100);
    const vazio = await page.locator('#fLimpar').count(); await page.fill('#fBusca', '');
    if (!vazio) { ok = false; det.push('busca sem resultado não oferece "Limpar busca"'); }
    // atalhos das ferramentas (foco na tela de desenho)
    await page.locator('#fEd').focus();
    const erradas = [];
    for (const [tecla, f] of [['v', 'sel'], ['p', 'pen'], ['Shift+Equal', 'add'], ['Minus', 'del'], ['c', 'conv'], ['r', 'rot'], ['v', 'sel']]) { await page.keyboard.press(tecla); const at = await ferramenta(); if (at !== f) erradas.push(`${tecla}→${at}`); }
    const s0 = await page.getAttribute('#fSimetria', 'aria-pressed'); await page.keyboard.press('s'); const s1 = await page.getAttribute('#fSimetria', 'aria-pressed');
    if (s0 === s1) erradas.push('S não liga a simetria'); else await page.keyboard.press('Control+z');
    if (erradas.length) ok = false;
    det.push(erradas.length ? `atalhos errados: ${erradas.join(', ')}` : 'atalhos V P + − C R S: ok');
    // caneta: triângulo, Enter fecha; Ctrl+Z desfaz
    const n0 = await contar();
    await page.keyboard.press('p');
    const box = await page.locator('#fEd').boundingBox();
    for (const [fx, fy] of [[0.5, 0.3], [0.7, 0.7], [0.3, 0.7]]) await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
    await page.keyboard.press('Enter'); await page.waitForTimeout(200);
    const n1 = await contar(), depois = await ferramenta();
    await page.keyboard.press('Control+z'); await page.waitForTimeout(200);
    const n2 = await contar();
    const canetaOk = n1 === n0 + 1 && n2 === n0 && depois === 'sel'; if (!canetaOk) ok = false;
    det.push(`caneta: ${n0} → ${n1} formas, volta para Selecionar: ${depois === 'sel' ? 'sim' : 'não'}; Ctrl+Z → ${n2}${canetaOk ? '' : ' — ERRADO'}`);
    // apagar com Desfazer
    const a0 = await contar();
    await page.click('#fDel'); await page.waitForTimeout(150);
    const a1 = await contar(), aviso = await page.textContent('#toastTxt');
    await page.click('#toastAct'); await page.waitForTimeout(200);
    const a2 = await contar();
    const apagarOk = a1 === a0 - 1 && a2 === a0 && /apagada/.test(aviso); if (!apagarOk) ok = false;
    det.push(`apagar forma: ${a0} → ${a1} ("${aviso}") → Desfazer → ${a2}${apagarOk ? '' : ' — ERRADO'}`);
    registrar(nome, ok, det);
  } finally { await ctx.close(); }
}

async function checarPoses(browser, base) {
  const nome = 'Poses: grupos, número, duplo clique e antes/depois';
  const { ctx, page } = await abrirEditor(browser, base, TAMANHOS[0], 'poses');
  // RIG, st e main ficam dentro do bloco do editor: a pose em edição vem do botão de pose ativo
  const delta = k => page.evaluate(k => { saveSP(); const id = document.querySelector('.pose.on').dataset.p; return JSON.parse(localStorage.getItem('nebulosaSP')).poses[id].d[k] || 0; }, k);
  try {
    const det = []; let ok = true;
    await page.evaluate(() => setMode('poses')); await page.waitForTimeout(300);
    const g = await page.evaluate(() => ({ grupos: [...document.querySelectorAll('#poseSliders .pg .pgT')].map(e => e.textContent), sl: document.querySelectorAll('#poseSliders input[type=range]').length, rig: 27, prev: document.querySelectorAll('#prev canvas').length }));
    if (g.grupos.length !== 8 || g.sl !== g.rig || g.prev !== 4) ok = false; // 22 do rig + Rosto inteiro (4) + Efeitos (1), desde 0.12
    det.push(`grupos: ${g.grupos.join(', ')}; ${g.sl} de ${g.rig} controles; prévia com ${g.prev} rostos`);
    // recolher um grupo esconde os controles e continua recolhido ao trocar de pose
    await page.click('.pg[data-g="Boca"] summary');
    await page.click('.pose:not(.on):not([data-p="neutro"])'); await page.waitForTimeout(100);
    const fechado = await page.evaluate(() => !document.querySelector('.pg[data-g="Boca"]').open && !document.querySelector('#pd-mouthW').checkVisibility());
    if (!fechado) ok = false; det.push(`recolher Boca: ${fechado ? 'ok, continua recolhido em outra pose' : 'NÃO recolhe'}`);
    await page.click('.pg[data-g="Boca"] summary');
    // número editável: 25 no campo de largura do olho = +25%
    await page.fill('#pn-eyeW', '25'); await page.press('#pn-eyeW', 'Enter');
    const v1 = await delta('eyeW'), sl1 = await page.inputValue('#pd-eyeW');
    const numOk = Math.abs(v1 - 0.25) < 1e-9 && Math.abs(+sl1 - 0.25) < 1e-9; if (!numOk) ok = false;
    det.push(`digitar 25 em Largura do olho: delta ${v1}, slider ${sl1}${numOk ? '' : ' — ERRADO'}`);
    // duplo clique volta ao zero; Ctrl+Z traz de volta
    await page.dblclick('#pd-eyeW'); const v2 = await delta('eyeW');
    await page.keyboard.press('Control+z'); await page.waitForTimeout(100); const v3 = await delta('eyeW');
    const dblOk = v2 === 0 && Math.abs(v3 - 0.25) < 1e-9; if (!dblOk) ok = false;
    det.push(`duplo clique: ${v2}; Ctrl+Z: ${v3}${dblOk ? '' : ' — ERRADO'}`);
    // segurar "\" mostra o neutro sem mexer no save; soltar volta
    const antesSave = await page.evaluate(() => { saveSP(); return localStorage.getItem('nebulosaSP'); });
    await page.locator('body').focus(); await page.keyboard.down('Backslash');
    const durante = await page.textContent('#poseTitle');
    await page.keyboard.up('Backslash');
    const depois = await page.evaluate(() => { saveSP(); return { pose: document.querySelector('#poseTitle').textContent, igual: localStorage.getItem('nebulosaSP') }; });
    const abOk = /neutro/.test(durante) && /^Emoção: /.test(depois.pose) && depois.igual === antesSave; if (!abOk) ok = false;
    det.push(`segurar \\: "${durante}"; soltar: "${depois.pose}"; save ${depois.igual === antesSave ? 'igual' : 'MUDOU'}`);
    registrar(nome, ok, det);
  } finally { await ctx.close(); }
}

// fase 6: save v2 com emoções em clipes; o save antigo abre e cada pose vira um clipe de 1 quadro igual
async function checarEmocoes(browser, base) {
  const nome = 'Emoções: save antigo migra e clipe toca';
  const { ctx, page } = await abrirEditor(browser, base, TAMANHOS[0], 'emocoes');
  const lerSave = () => page.evaluate(() => { saveSP(); return JSON.parse(localStorage.getItem('nebulosaSP')); });
  try {
    const det = []; let ok = true;
    const antigo = JSON.parse(await fsp.readFile(path.join(RAIZ, 'saves', 'especie-padrao-2026-11-30.json'), 'utf8'));
    await page.setInputFiles('#openFileIn', path.join(RAIZ, 'saves', 'especie-padrao-2026-11-30.json'));
    await page.waitForTimeout(400);
    const sp = await lerSave();
    const ids = Object.keys(antigo.poses), faltam = ids.filter(id => !sp.emocoes || !sp.emocoes[id]);
    const diferentes = ids.filter(id => {
      if (!sp.emocoes || !sp.emocoes[id]) return true;
      const d = {}; for (const arr of Object.values(sp.emocoes[id].faixas)) Object.assign(d, arr[0] ? arr[0].d : {});
      const sem0 = o => JSON.stringify(Object.fromEntries(Object.entries(o).filter(([, v]) => v).sort()));
      return sem0(d) !== sem0(antigo.poses[id].d) || sem0(sp.poses[id].d) !== sem0(antigo.poses[id].d) || JSON.stringify(sp.poses[id].formas || {}) !== JSON.stringify(antigo.poses[id].formas || {});
    });
    const formasIguais = Object.keys(antigo.formas).every(id => JSON.stringify(sp.formas[id]) === JSON.stringify(antigo.formas[id]));
    const migOk = sp.formatoSave === 2 && sp.versaoEspecie === antigo.versaoEspecie && !faltam.length && !diferentes.length && formasIguais; if (!migOk) ok = false;
    det.push(`save antigo: formatoSave ${sp.formatoSave}, ${ids.length - faltam.length} de ${ids.length} emoções viraram clipe${diferentes.length ? `, DIFERENTES: ${diferentes.join(', ')}` : ', todas iguais às poses'}; formas ${formasIguais ? 'iguais' : 'MUDARAM'}; versaoEspecie ${sp.versaoEspecie}`);
    // clipe: Feliz com 1000 ms, sorriso no fim; no meio fica entre o começo e o fim (curva suave: metade)
    await page.evaluate(() => { setMode('poses'); document.querySelector('.pose[data-p="feliz"]').click(); });
    await page.waitForTimeout(200);
    const v0 = +(await page.inputValue('#pn-mouthSmile'));
    await page.fill('#tlDur', '1000'); await page.press('#tlDur', 'Enter');
    const marcar = t => page.evaluate(t => { const s = document.querySelector('#tlScrub'); s.value = t; s.dispatchEvent(new Event('input', { bubbles: true })); }, t);
    await marcar(1000); await page.fill('#pn-mouthSmile', '2'); await page.press('#pn-mouthSmile', 'Enter');
    await marcar(500); const meio = +(await page.inputValue('#pn-mouthSmile'));
    await marcar(0); const comeco = +(await page.inputValue('#pn-mouthSmile'));
    const esperado = v0 + (2 - v0) * 0.5, clipeOk = Math.abs(meio - esperado) < 0.02 && Math.abs(comeco - v0) < 0.001; if (!clipeOk) ok = false;
    det.push(`clipe Feliz 1000 ms: começo ${comeco}, meio ${meio} (esperado ${esperado.toFixed(2)}), fim 2${clipeOk ? '' : ' — ERRADO'}`);
    const sp2 = await lerSave(), q = sp2.emocoes.feliz.faixas.boca;
    const intOk = q.every(x => Number.isInteger(x.t)) && Number.isInteger(sp2.emocoes.feliz.dur) && Math.abs((sp2.poses.feliz.d.mouthSmile || 0) - v0) < 1e-9; if (!intOk) ok = false;
    det.push(`quadros da boca em ${q.map(x => x.t).join(' e ')} ms (inteiros), pose antiga = primeiro quadro: ${intOk ? 'sim' : 'NÃO'}`);
    await page.click('#tlPlay'); await page.waitForTimeout(400); const tocando = await page.textContent('#tlPlay');
    if (tocando !== 'Parar') ok = false; det.push(`Tocar: ${tocando === 'Parar' ? 'tocando' : 'NÃO tocou'}`);
    registrar(nome, ok, det);
  } finally { await ctx.close(); }
}

async function checarNavegacao(browser, base) {
  const nome = 'Navegação: ida e volta, endereço, atalhos e sorteios';
  const { ctx, page } = await abrirEditor(browser, base, TAMANHOS[0], 'nav');
  // posição na tela de um ponto do rosto (unidades de 412, centro em 206)
  const naTela = (fx, fy) => page.evaluate(([fx, fy]) => { const r = document.querySelector('#cv').getBoundingClientRect(), V = viewBox(); return { x: r.left + (fx - 206 - V.x0) / (V.x1 - V.x0) * r.width, y: r.top + (fy - 206 - V.y0) / (V.y1 - V.y0) * r.height }; }, [fx, fy]);
  const onde = () => page.evaluate(() => location.hash);
  const espera = () => page.waitForTimeout(250);
  try {
    const det = []; let ok = true;
    // ida pelos botões: Início → Rosto → Olhos → Forma
    const ida = [];
    await page.click('#trilho [data-ir="/rosto"]'); await espera(); ida.push(await onde());
    await page.click('.escolha[data-ir="/rosto/olhos"]'); await espera(); ida.push(await onde());
    await page.click('#trFer [data-fer="forma"]'); await espera(); ida.push(await onde());
    const idaOk = ida.join(' ') === '#/rosto #/rosto/olhos #/rosto/olhos/forma'; if (!idaOk) ok = false;
    det.push(`ida pelos botões: ${ida.join(' → ')}${idaOk ? '' : ' — ERRADO'}`);
    // volta: botão Voltar, Esc e o voltar do navegador (o mesmo do gesto do Android)
    await page.click('#voltar'); await espera(); const v1 = await onde();
    await page.locator('body').focus(); await page.keyboard.press('Escape'); await espera(); const v2 = await onde();
    await page.evaluate(() => history.back()); await espera(); const v3 = await onde();
    const voltaOk = v1 === '#/rosto/olhos' && v2 === '#/rosto' && v3 === '#/'; if (!voltaOk) ok = false;
    det.push(`volta: Voltar → ${v1}, Esc → ${v2}, voltar do navegador → ${v3}${voltaOk ? '' : ' — ERRADO'}`);
    // migalha pula direto; Pronto volta um nível
    await page.evaluate(() => irRota('/rosto/boca/animar')); await espera();
    await page.click('#migalhas a[data-ir="/rosto"]'); await espera(); const m1 = await onde();
    await page.evaluate(() => irRota('/rosto/boca/animar')); await espera(); await page.click('#pronto'); await espera(); const m2 = await onde();
    const migOk = m1 === '#/rosto' && m2 === '#/rosto/boca'; if (!migOk) ok = false;
    det.push(`migalha "Rosto" → ${m1}; Pronto → ${m2}${migOk ? '' : ' — ERRADO'}`);
    // atalho pelo rosto: no Início, tocar no olho vai para Olhos; no anel do case vai para Corpo
    await page.evaluate(() => irRota('/')); await page.waitForTimeout(400);
    const P = await page.evaluate(() => partesNoPalco());
    const toques = [];
    for (const [esp, fx, fy] of [['#/rosto/olhos', P.olho[0][0] - P.olho[0][2] * 0.6, P.olho[0][1]], ['#/rosto/boca', P.boca[0][0], P.boca[0][1]], ['#/corpo', 206, 206 - 206 - 20]]) {
      await page.evaluate(() => irRota('/')); await page.waitForTimeout(350); const p = await naTela(fx, fy); await page.mouse.click(p.x, p.y); await espera(); const h = await onde(); if (h !== esp) toques.push(`${esp}→${h}`);
    }
    if (toques.length) ok = false; det.push(toques.length ? `tocar no rosto foi para o lugar errado: ${toques.join(', ')}` : 'tocar no rosto: olho → Olhos, boca → Boca, anel do case → Corpo');
    // recarregar mantém o lugar
    await page.evaluate(() => irRota('/rosto/olhos')); await espera();
    await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => typeof aplicarRota === 'function'); await page.waitForTimeout(400);
    const rec = await page.evaluate(() => ({ h: location.hash, modo: document.querySelector('.app').dataset.modo, t: document.querySelector('#parteT').textContent }));
    const recOk = rec.h === '#/rosto/olhos' && rec.modo === 'parte' && rec.t === 'Olhos'; if (!recOk) ok = false;
    det.push(`recarregar em #/rosto/olhos: ${rec.h}, módulo ${rec.modo}, título ${rec.t}${recOk ? '' : ' — PERDEU O LUGAR'}`);
    // Sortear corpo não muda o rosto; Sortear rosto não muda o corpo
    await page.evaluate(() => irRota('/')); await espera();
    const ler = () => page.evaluate(() => ({ dna: document.querySelector('#stCode').textContent, corpo: document.querySelector('#bCode').textContent }));
    const a0 = await ler(); await page.click('#rollCorpo'); await espera(); const a1 = await ler(); await page.click('#roll'); await espera(); const a2 = await ler();
    const sortOk = a1.dna === a0.dna && a1.corpo !== a0.corpo && a2.corpo === a1.corpo && a2.dna !== a1.dna; if (!sortOk) ok = false;
    det.push(`Sortear corpo: DNA ${a1.dna === a0.dna ? 'igual' : 'MUDOU'}, corpo ${a0.corpo} → ${a1.corpo}; Sortear rosto: corpo ${a2.corpo === a1.corpo ? 'igual' : 'MUDOU'}, DNA ${a1.dna} → ${a2.dna}`);
    // atalhos
    await page.locator('body').focus();
    await page.keyboard.press('3'); const k3 = await onde();
    await page.keyboard.press('g'); const kg = await onde(); await page.keyboard.press('g'); const kg2 = await onde();
    await page.keyboard.press('f'); const foco = await page.evaluate(() => document.body.classList.contains('foco'));
    await page.keyboard.press('Escape'); const semFoco = await page.evaluate(() => !document.body.classList.contains('foco'));
    const atOk = k3 === '#/rosto/boca' && kg === '#/ceu' && kg2 === '#/' && foco && semFoco; if (!atOk) ok = false;
    det.push(`atalhos: 3 → ${k3}, G → ${kg}, G de novo → ${kg2}, F esconde ${foco ? 'ok' : 'NÃO'}, Esc mostra ${semFoco ? 'ok' : 'NÃO'}`);
    // todos os controles das abas antigas alcançáveis: cada controle com id aparece em alguma tela
    const vistos = new Set();
    for (const t of TELAS) {
      await page.evaluate(r => irRota(r), t.r); await page.waitForTimeout(120);
      for (const id of await page.evaluate(() => [...document.querySelectorAll('.panel [id]:is(button,input,select,textarea), .stage [id]:is(button,input,select)')].filter(el => el.getClientRects().length && !el.closest('[hidden]')).map(el => el.id))) vistos.add(id);
    }
    const nunca = await page.evaluate(v => [...document.querySelectorAll('.panel [id]:is(button,input,select,textarea), .stage [id]:is(button,input,select)')]
      .filter(el => !v.includes(el.id) && el.type !== 'file' && !el.hidden && !el.closest('#tlKf,#fSysAct,#fTracoRow,[id^=pn-],[id^=pd-]') && el.closest('[data-mode]') && !el.parentElement.closest('[hidden]:not([data-mode])')).map(el => el.id), [...vistos]);
    if (nunca.length) ok = false; det.push(nunca.length ? `controles que nenhuma tela mostra: ${nunca.join(', ')}` : `${vistos.size} controles alcançáveis pelas telas`);
    registrar(nome, ok, det);
  } finally { await ctx.close(); }
}

// app instalável (0.12.1): manifesto válido, ícones existem e o service worker liga
async function checarApp(browser, base) {
  const nome = 'App instalável: manifesto, ícones e service worker';
  const { ctx, page } = await abrirEditor(browser, base, TAMANHOS[0], 'app');
  try {
    const r = await page.evaluate(async () => {
      const href = document.querySelector('link[rel=manifest]')?.href; if (!href) return { erro: 'sem link para o manifesto' };
      const m = await (await fetch(href)).json();
      const icones = await Promise.all((m.icons || []).map(async i => { const resp = await fetch(new URL(i.src, href)); const img = await createImageBitmap(await resp.blob()); return `${i.sizes}=${img.width}x${img.height}${i.purpose === 'maskable' ? ' (máscara)' : ''}`; }));
      const sw = await Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise(ok => setTimeout(() => ok(false), 6000))]);
      return { nome: m.name, display: m.display, start: m.start_url, icones, sw };
    });
    const ok = !r.erro && r.display === 'standalone' && r.start && r.icones.some(i => i.startsWith('192x192=192x192')) && r.icones.some(i => i.startsWith('512x512=512x512')) && r.sw;
    registrar(nome, ok, [r.erro || `"${r.nome}", ${r.display}, início ${r.start}; ícones ${r.icones.join(', ')}; service worker ${r.sw ? 'ligado' : 'NÃO ligou'}`]);
  } finally { await ctx.close(); }
}

// pendente da 0.9 (0.12): rosto inteiro no clipe, força dos efeitos, repouso da forma e miniatura animada
async function checarRepouso(browser, base) {
  const nome = 'Repouso, rosto inteiro e miniatura animada';
  const { ctx, page } = await abrirEditor(browser, base, TAMANHOS[0], 'repouso');
  const ev = f => page.evaluate(f), espera = (ms = 250) => page.waitForTimeout(ms);
  const foto = async () => (await page.locator('#cv').screenshot()).toString('base64');
  const setNum = (k, v) => page.evaluate(([k, v]) => { const n = document.querySelector('#pn-' + k); n.value = v; n.dispatchEvent(new Event('change', { bubbles: true })); }, [k, v]);
  try {
    const det = []; let ok = true;
    // rosto inteiro: com a Vida própria desligada o palco fica parado; mover o rosto muda o desenho, zerar volta igual
    await ev(() => { document.querySelector('#idle').checked = false; irRota('/jeito/emocoes'); }); await espera();
    await page.click('#poses [data-p="feliz"]'); await espera(900);
    const a = await foto(); await setNum('faceX', 40); await setNum('faceR', 0.3); await espera(900); const b = await foto(), r1 = await ev(() => rostoAtual());
    const salvo = await ev(() => { saveSP(); return JSON.parse(localStorage.getItem('nebulosaSP')).emocoes.feliz.faixas.rostoT?.length || 0; });
    await setNum('faceX', 0); await setNum('faceR', 0); await espera(1200); const r2 = await ev(() => rostoAtual());
    const rOk = a !== b && r1.x > 20 && r1.r > 0.1 && Math.abs(r2.x) < 0.5 && Math.abs(r2.r) < 0.01 && salvo > 0; if (!rOk) ok = false;
    det.push(`rosto inteiro: mover ${a !== b ? 'muda' : 'NÃO muda'} o palco (x ${r1.x.toFixed(1)}, giro ${r1.r.toFixed(2)}), zerar volta a x ${r2.x.toFixed(1)}, faixa Rosto inteiro no save com ${salvo} quadro(s)`);
    const fx = await ev(() => !!document.querySelector('#pd-fxForca') && [...document.querySelectorAll('#tl .tlNome')].some(e => e.textContent === 'Efeitos'));
    if (!fx) ok = false; det.push(`força dos efeitos: controle e faixa ${fx ? 'ok' : 'FALTANDO'}`);
    // repouso: na forma do olho do bicho, Respirar vai para o save; passar o mouse anima a miniatura
    await ev(() => irRota('/rosto/olhos/forma')); await espera(500);
    await page.selectOption('#fRepouso', 'respirar'); await espera();
    const rep = await ev(() => { saveSP(); return Object.values(JSON.parse(localStorage.getItem('nebulosaSP')).formas).filter(f => f.repouso === 'respirar').length; });
    await page.hover('#fList .fRow.on'); await espera(300); const anima = await ev(() => !!document.querySelector('#fList canvas.fThumb'));
    await page.mouse.move(2, 2); await espera(150); const parou = await ev(() => !document.querySelector('#fList canvas.fThumb'));
    // com a Vida própria ligada, o palco respira (dois quadros diferentes)
    await ev(() => { document.querySelector('#idle').checked = true; irRota('/'); }); await espera(600);
    const v1 = await foto(); await espera(700); const v2 = await foto();
    const pOk = rep === 1 && anima && parou && v1 !== v2; if (!pOk) ok = false;
    det.push(`repouso: Respirar ${rep === 1 ? 'salvo na forma' : 'NÃO salvo'}, miniatura ${anima ? 'anima' : 'NÃO anima'} no mouse e ${parou ? 'para' : 'NÃO para'} ao sair, palco ${v1 !== v2 ? 'se mexe' : 'parado'}`);
    registrar(nome, ok, det);
  } finally { await ctx.close(); }
}

// fase 7: paleta Ctrl+K, painel de atalhos (?), histórico de desfazer, travar no sorteio e Galeria Céu
async function checarExtras(browser, base) {
  const nome = 'Extras: paleta, atalhos, histórico, travas e Céu';
  const { ctx, page } = await abrirEditor(browser, base, TAMANHOS[0], 'extras');
  const ev = f => page.evaluate(f), espera = (ms = 200) => page.waitForTimeout(ms);
  try {
    const det = []; let ok = true;
    // paleta: Ctrl+K abre, "boca" + Enter vai para Boca, Esc fecha
    await page.locator('body').focus(); await page.keyboard.press('Control+k'); await espera(100);
    const aberta = await ev(() => document.querySelector('#paleta').open);
    await page.keyboard.type('boca'); await espera(100); await page.keyboard.press('Enter'); await espera();
    const foi = await ev(() => location.hash), fechou = await ev(() => !document.querySelector('#paleta').open);
    await page.click('#buscar'); await page.keyboard.type('zzqq'); await espera(100);
    const vazio = await ev(() => !document.querySelector('#palVazio').hidden); await page.keyboard.press('Escape'); await espera(100);
    const palOk = aberta && foi === '#/rosto/boca' && fechou && vazio && await ev(() => !document.querySelector('#paleta').open); if (!palOk) ok = false;
    det.push(`paleta: Ctrl+K ${aberta ? 'abre' : 'NÃO abre'}, "boca" + Enter → ${foi}, busca sem resultado ${vazio ? 'avisa' : 'NÃO avisa'}${palOk ? '' : ' — ERRADO'}`);
    // atalhos: ? abre a lista gerada do código
    await page.locator('body').focus(); await page.keyboard.press('Shift+Slash'); await espera(100);
    const at = await ev(() => ({ open: document.querySelector('#atalhos').matches(':popover-open'), n: document.querySelectorAll('#atalhosLista dt').length, k: [...document.querySelectorAll('#atalhosLista kbd')].some(k => k.textContent === 'Ctrl+K') }));
    await page.keyboard.press('Escape'); await espera(100);
    const atOk = at.open && at.n >= 12 && at.k; if (!atOk) ok = false;
    det.push(`atalhos: ? ${at.open ? 'abre' : 'NÃO abre'} a lista com ${at.n} teclas${at.k ? ', inclui Ctrl+K' : ', SEM Ctrl+K'}`);
    // travar: com Boca travada, 5 sorteios mantêm a forma e o código continua real (sem "modificado")
    const forma = () => ev(() => document.querySelector('#parteTem dd').textContent);
    const f0 = await forma(); await page.click('#pTravar'); await espera(100);
    const formas = []; for (let i = 0; i < 5; i++) { await page.click('#roll'); await espera(80); formas.push(await forma()); }
    const st = await ev(() => ({ code: document.querySelector('#stCode').textContent, chip: document.querySelector('#travas').hidden ? '' : document.querySelector('#travas').textContent }));
    await page.click('#travas'); await espera(100); const solto = await ev(() => document.querySelector('#travas').hidden && document.querySelector('#pTravar').getAttribute('aria-pressed') === 'false');
    const trOk = formas.every(f => f === f0) && !/modificado/.test(st.code) && /Boca/.test(st.chip) && solto; if (!trOk) ok = false;
    det.push(`travar Boca: 5 sorteios ${formas.every(f => f === f0) ? 'mantêm' : 'MUDAM'} "${f0}", código ${st.code}${/modificado/.test(st.code) ? ' (NÃO é DNA real)' : ' (DNA real)'}, aviso "${st.chip}", soltar ${solto ? 'ok' : 'FALHOU'}`);
    // histórico: 3 mudanças de emoção aparecem com nome; clicar na mais antiga volta as 3
    await ev(() => irRota('/jeito/emocoes')); await espera(); await page.click('#poses [data-p="feliz"]'); await espera(300);
    const sls = await page.$$('#poseSliders input[type=range]');
    for (const s of sls.slice(0, 3)) { await s.focus(); await page.keyboard.press('ArrowRight'); await espera(60); }
    await page.click('#histBtn'); await espera(100);
    const h1 = await ev(() => [...document.querySelectorAll('#histLista button')].map(b => b.firstChild.textContent));
    await page.click('#histLista [data-h="3"]'); await espera(150);
    const h2 = await ev(() => ({ desfeitos: document.querySelectorAll('#histLista .desfeito').length, undo: document.querySelector('#undo').disabled }));
    await ev(() => document.querySelector('#histPop').hidePopover());
    const hOk = h1.length === 3 && h1.every(t => t && !/^Mudança/.test(t)) && h2.desfeitos === 3 && h2.undo; if (!hOk) ok = false;
    det.push(`histórico: ${h1.length} mudanças (${h1.join(', ')}); voltar até a primeira deixa ${h2.desfeitos} para refazer${hOk ? '' : ' — ERRADO'}`);
    // Céu: lote vira estrelas; cartão abre; acender apaga as outras; Tabela tem linhas; favorito vira constelação
    await ev(() => irRota('/ceu')); await espera(); await page.click('[data-n="100"]'); await espera(700);
    const n = await ev(() => document.querySelectorAll('#ceuEstrelas .estrela').length);
    await ev(() => document.querySelectorAll('#ceuEstrelas .estrela')[3].click()); await espera(100);
    const cartao = await ev(() => !document.querySelector('#ceuCartao').hidden && /PETG|Resina/.test(document.querySelector('#ceuInfo').textContent));
    await page.click('#ceuFixar'); await espera(200); await ev(() => document.querySelectorAll('#ceuEstrelas .estrela')[7].click()); await page.click('#ceuFixar'); await espera(300);
    const linha = await ev(() => !!document.querySelector('#ceuFundo polyline.const'));
    await page.selectOption('#ceuEixos', 'cor'); await espera(500);
    const cor = await ev(() => document.querySelector('#ceuAcender').options[1].value); await page.selectOption('#ceuAcender', cor);
    const apagadas = await ev(() => document.querySelectorAll('.estrela.apagada').length);
    await page.click('#galVista [data-gv="tabela"]'); await espera(100);
    const tab = await ev(() => document.querySelectorAll('#ceuTab tbody tr').length);
    await page.click('#galVista [data-gv="ceu"]');
    const cOk = n >= 100 && cartao && linha && apagadas > 0 && apagadas < n && tab === 8; if (!cOk) ok = false;
    det.push(`Céu: ${n} estrelas, cartão ${cartao ? 'abre' : 'NÃO abre'}, constelação ${linha ? 'ok' : 'FALTA'}, acender "${cor}" apaga ${apagadas}, Tabela de cor com ${tab} linhas${cOk ? '' : ' — ERRADO'}`);
    registrar(nome, ok, det);
  } finally { await ctx.close(); }
}

/* =====================================================================
   5. Abas / espaços: cada um abre, sem erro e sem id repetido; prints nos dois tamanhos
   ===================================================================== */
async function checarAbas(browser, base, tam) {
  const nome = `Telas abrem em ${tam.w}×${tam.h}`;
  const { ctx, page } = await abrirEditor(browser, base, tam, `abas-${tam.w}`);
  try {
    // fase 6b: cada tela tem endereço; o teste visita todas e confere o módulo, a migalha e as estrelas
    const abas = TELAS;
    if (!SEM_PRINTS) await fsp.mkdir(PASTA_PRINTS, { recursive: true });
    const det = []; let ok = true;
    const medirContraste = tam === TAMANHOS[0], contraste = [], design = [];
    if (medirContraste) await checarFoco(page);
    for (const [n, aba] of abas.entries()) {
      const errosAntes = errosPagina.length;
      await page.evaluate(r => irRota(r), aba.r);
      await page.waitForTimeout(600);
      const e = await page.evaluate(({ m, nome, estrelas }) => {
        const painel = document.querySelector(`[data-mode="${m}"]`);
        const amarelo = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().replace('#', ''), n = parseInt(amarelo, 16), rgb = `rgb(${n >> 16 & 255}, ${n >> 8 & 255}, ${n & 255})`;
        const cheios = [...document.querySelectorAll('button')].filter(b => b.getClientRects().length && !b.closest('[hidden],[popover]:not(:popover-open)') && getComputedStyle(b).backgroundColor === rgb).map(b => b.textContent.trim().slice(0, 20));
        const aqui = (document.querySelector('#migalhas .mgAqui') || {}).textContent || 'Início';
        const visivel = el => {
          if (!el || el.closest('[hidden]')) return false;
          if (getComputedStyle(el).display === 'contents') return [...el.children].some(visivel); // painel sem caixa própria: vale se algum filho aparece
          return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
        };
        const ids = {};
        for (const el of document.querySelectorAll('[id]')) ids[el.id] = (ids[el.id] || 0) + 1;
        return {
          selecionada: aqui === nome, aqui, cheios, estrelasOk: cheios.length === estrelas, temPainel: !!painel, painelVisivel: visivel(painel),
          idsRepetidos: Object.keys(ids).filter(k => ids[k] > 1), altura: document.documentElement.scrollHeight,
          rolaDeLado: document.documentElement.scrollWidth > innerWidth,
        };
      }, aba);
      const problemas = [];
      if (!e.selecionada) problemas.push(`migalha diz "${e.aqui}"`);
      if (!e.estrelasOk) problemas.push(`${e.cheios.length} botões amarelos na tela (esperado ${aba.estrelas}): ${e.cheios.join(', ')}`);
      if (!e.temPainel) problemas.push('painel não encontrado');
      else if (!e.painelVisivel) problemas.push('painel não ficou visível');
      if (e.idsRepetidos.length) problemas.push(`ids repetidos: ${e.idsRepetidos.join(', ')}`);
      if (errosPagina.length > errosAntes) problemas.push(`${errosPagina.length - errosAntes} erro(s) no console`);
      const fora = await page.evaluate(auditarLargura);
      if (fora.length) problemas.push(`sai da tela de lado: ${fora.join('; ')}`);
      if (tam.toque) {
        const t = await page.evaluate(auditarToque);
        if (t.pequenos.length) problemas.push(`alvo menor que 44×44: ${t.pequenos.slice(0, 6).join('; ')}${t.pequenos.length > 6 ? ` e mais ${t.pequenos.length - 6}` : ''}`);
        if (t.textos.length) problemas.push(`texto abaixo de 12 px: ${t.textos.slice(0, 6).join('; ')}${t.textos.length > 6 ? ` e mais ${t.textos.length - 6}` : ''}`);
        if (aba.m !== 'galeria' && aba.m !== 'formas') {
          const livre = await page.evaluate(() => { const d = document.querySelector('#device'); d.scrollIntoView({ block: 'center' }); const r = d.getBoundingClientRect(), el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(el && el.closest('#device')); });
          if (!livre) problemas.push('palco coberto');
        }
      }
      if (aba.m === 'formas' && !tam.toque && e.altura > tam.h + 1) problemas.push('Formas tem que caber na tela sem rolar a página');
      if (medirContraste) for (const p of await page.evaluate(auditarDesign)) design.push(`${aba.nome}: ${p}`);
      if (problemas.length) ok = false;
      det.push(`${aba.nome}: ${problemas.length ? problemas.join('; ') : 'ok'} · altura da página ${e.altura} px`);
      if (medirContraste) for (const r of await page.evaluate(auditarContraste)) contraste.push(`${aba.nome}: ${r}`);
      if (!SEM_PRINTS) await page.screenshot({ path: path.join(PASTA_PRINTS, `${String(n + 1).padStart(2, '0')}-${slug(aba.nome)}-${tam.w}x${tam.h}.png`), animations: 'disabled', caret: 'hide' });
    }
    // só olhar as abas não pode mudar a espécie (senão o indicador acusaria "não salvo" à toa)
    const fim = await page.evaluate(() => { saveSP(); const el = document.querySelector('#salvoTxt'); return el ? el.textContent : null; });
    if (fim === null) { ok = false; det.push('indicador de salvo (#salvoTxt) não encontrado'); }
    else if (/não salvas/.test(fim)) { ok = false; det.push(`depois de só olhar as abas, o indicador diz "${fim}": alguma aba está mudando a espécie`); }
    else det.push(`indicador depois de passar por todas as abas: "${fim}"`);
    registrar(nome, ok, det);
    if (medirContraste) registrar('Identidade (DESIGN.md): sem caixa alta, sem "·", sem seta em botão, um amarelo por área, mono só no DNA', design.length === 0, design.length ? design.slice(0, 20) : ['todas as abas seguem as regras']);
    if (medirContraste) registrar('Contraste do texto (4,5:1; grande 3:1)', contraste.length === 0, contraste.length ? contraste.slice(0, 25).concat(contraste.length > 25 ? [`... e mais ${contraste.length - 25}`] : []) : ['todo texto visível de todas as abas passa']);
    // versão na tela = versão do CHANGELOG
    if (tam === TAMANHOS[0]) {
      const naTela = await page.evaluate(() => { const el = document.querySelector('#versao'); return el ? el.textContent.trim() : null; });
      const doLog = versaoDoChangelog();
      registrar('Versão na tela igual ao CHANGELOG', naTela === `v${doLog}`, [`na tela: ${naTela === null ? '(não encontrada)' : naTela} · CHANGELOG: ${doLog}`]);
    }
  } finally { await ctx.close(); }
}

/* =====================================================================
   execução
   ===================================================================== */
const inicio = Date.now();
console.log(`Verificando ${path.relative(RAIZ, EDITOR) || EDITOR} · versão ${VERSAO}${GRAVAR ? ' · GRAVANDO rostos de referência' : ''}\n`);
const html = await fsp.readFile(EDITOR, 'utf8');
checarVariaveisCss(html);
checarCssDuplicado(html);
checarHexSolto(html);

const servidor = await abrirServidor();
const base = `http://127.0.0.1:${servidor.address().port}`;
const browser = await chromium.launch();
try {
  await etapa('Mesmo DNA, mesmo rosto (3 DNAs)', () => checarRostos(browser, base));
  await etapa('Salvar, recarregar e abrir o save', () => checarSave(browser, base));
  await etapa('Formas: lista, ferramentas e caneta', () => checarFormas(browser, base));
  await etapa('Poses: grupos, número, duplo clique e antes/depois', () => checarPoses(browser, base));
  await etapa('Navegação: ida e volta, endereço, atalhos e sorteios', () => checarNavegacao(browser, base));
  await etapa('Emoções: save antigo migra e clipe toca', () => checarEmocoes(browser, base));
  await etapa('Extras: paleta, atalhos, histórico, travas e Céu', () => checarExtras(browser, base));
  await etapa('Repouso, rosto inteiro e miniatura animada', () => checarRepouso(browser, base));
  await etapa('App instalável: manifesto, ícones e service worker', () => checarApp(browser, base));
  for (const tam of TAMANHOS) await etapa(`Telas abrem em ${tam.w}×${tam.h}`, () => checarAbas(browser, base, tam));
  registrar('Console sem erros', errosPagina.length === 0, errosPagina.length ? errosPagina.slice(0, 12) : ['nenhum erro em nenhuma página aberta']);
} finally {
  await browser.close();
  servidor.close();
}

const falhas = resultados.filter(r => !r.ok);
console.log(`\n================ RESUMO · versão ${VERSAO} · ${((Date.now() - inicio) / 1000).toFixed(1)} s ================`);
for (const r of resultados) console.log(`${r.ok ? 'OK    ' : 'FALHOU'}  ${r.nome}`);
if (!SEM_PRINTS) console.log(`\nPrints: ${path.relative(RAIZ, PASTA_PRINTS)}`);
console.log(falhas.length ? `\nRESULTADO: FALHOU (${falhas.map(f => f.nome).join('; ')})` : '\nRESULTADO: PASSOU');
process.exit(falhas.length ? 1 : 0);
