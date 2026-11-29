/**
 * Gera docs/reproducao/manifesto.json: inventário dos dados de trabalho,
 * dos brutos e dos públicos do Propaga, com tamanhos, datas e SHA-256.
 *
 * Uso (a partir da raiz do projeto):
 *   node scripts/reproducao/gerar_manifesto.mjs
 *
 * Saída:
 *   - docs/reproducao/manifesto.json, com { geradoEm, node, trabalho, brutos,
 *     publicos, pastasPublicas }, listas em ordem alfabética.
 *   - Resumo no terminal: itens e tamanho em MB de cada grupo, e os arquivos
 *     que falharam ao ler (nesse caso o código de saída é 1).
 *
 * Regras:
 *   - dados/trabalho: só arquivos diretos, sem log_* nem *.png, e sem o
 *     resultado do teste exploratório da ADR 0005 (combate*), que não faz
 *     parte do projeto.
 *   - dados/brutos: uma linha por subpasta (exceto combate), sem hash e sem
 *     abrir conteúdo; a pasta combate não é listada nem percorrida.
 *   - public/dados: hash em todos os arquivos, exceto relevo/ e combustivel/,
 *     que entram só como totais por pasta.
 *   - Caminhos sempre relativos à raiz, com barra /.
 *
 * Criado em 29/11/2026. Só módulos nativos do Node.
 */
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const MB = 1024 * 1024;
const falhas = [];

const porChave = (chave) => (a, b) => (a[chave] < b[chave] ? -1 : a[chave] > b[chave] ? 1 : 0);
const rel = (caminho) => relative(RAIZ, caminho).split(sep).join('/');
const iso = (ms) => (ms === null ? null : new Date(ms).toISOString());

async function sha256(arquivo) {
  const h = createHash('sha256');
  for await (const pedaco of createReadStream(arquivo)) h.update(pedaco);
  return h.digest('hex');
}

async function listarRecursivo(dir) {
  const saida = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) saida.push(...(await listarRecursivo(p)));
    else if (e.isFile()) saida.push(p);
  }
  return saida;
}

// 1. dados/trabalho: arquivos diretos, com hash
async function itensTrabalho() {
  const dir = join(RAIZ, 'dados', 'trabalho');
  const itens = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (!e.isFile()) continue;
    const nome = e.name;
    if (nome.startsWith('log_') || nome.startsWith('combate') || nome.toLowerCase().endsWith('.png')) continue;
    const p = join(dir, nome);
    try {
      const st = await stat(p);
      itens.push({
        nome,
        tamanhoBytes: st.size,
        modificadoEm: iso(st.mtimeMs),
        sha256: await sha256(p),
      });
    } catch (err) {
      falhas.push({ grupo: 'trabalho', caminho: rel(p), erro: err.message });
    }
  }
  return itens.sort(porChave('nome'));
}

// 2. dados/brutos: uma linha por subpasta, sem hash
async function itensBrutos() {
  const dir = join(RAIZ, 'dados', 'brutos');
  const itens = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name === 'combate') continue;
    const pasta = join(dir, e.name);
    let arquivos = [];
    try {
      arquivos = await listarRecursivo(pasta);
    } catch (err) {
      falhas.push({ grupo: 'brutos', caminho: rel(pasta), erro: err.message });
      continue;
    }
    let tamanhoBytes = 0;
    let maisAntigo = null;
    let maisRecente = null;
    for (const f of arquivos) {
      try {
        const st = await stat(f);
        tamanhoBytes += st.size;
        if (maisAntigo === null || st.mtimeMs < maisAntigo) maisAntigo = st.mtimeMs;
        if (maisRecente === null || st.mtimeMs > maisRecente) maisRecente = st.mtimeMs;
      } catch (err) {
        falhas.push({ grupo: 'brutos', caminho: rel(f), erro: err.message });
      }
    }
    itens.push({
      nome: e.name,
      arquivos: arquivos.length,
      tamanhoBytes,
      modificadoMaisAntigoEm: iso(maisAntigo),
      modificadoMaisRecenteEm: iso(maisRecente),
    });
  }
  return itens.sort(porChave('nome'));
}

// 3. public/dados: hash, exceto relevo/ e combustivel/ (só totais)
const PASTAS_SO_TOTAL = ['relevo', 'combustivel'];

async function itensPublicos() {
  const dir = join(RAIZ, 'public', 'dados');
  const todos = await listarRecursivo(dir);
  const itens = [];
  for (const p of todos) {
    const r = relative(dir, p).split(sep);
    if (PASTAS_SO_TOTAL.includes(r[0])) continue;
    try {
      const st = await stat(p);
      itens.push({ caminho: rel(p), tamanhoBytes: st.size, sha256: await sha256(p) });
    } catch (err) {
      falhas.push({ grupo: 'publicos', caminho: rel(p), erro: err.message });
    }
  }
  return itens.sort(porChave('caminho'));
}

async function pastasPublicas() {
  const saida = [];
  for (const nome of PASTAS_SO_TOTAL) {
    const pasta = join(RAIZ, 'public', 'dados', nome);
    let arquivos = [];
    try {
      arquivos = await listarRecursivo(pasta);
    } catch (err) {
      falhas.push({ grupo: 'pastasPublicas', caminho: rel(pasta), erro: err.message });
      continue;
    }
    let tamanhoBytes = 0;
    for (const f of arquivos) {
      try {
        tamanhoBytes += (await stat(f)).size;
      } catch (err) {
        falhas.push({ grupo: 'pastasPublicas', caminho: rel(f), erro: err.message });
      }
    }
    saida.push({ caminho: rel(pasta), arquivos: arquivos.length, tamanhoBytes });
  }
  return saida.sort(porChave('caminho'));
}

const soma = (lista, campo) => lista.reduce((t, x) => t + x[campo], 0);
const mb = (bytes) => (bytes / MB).toFixed(2);

const trabalho = await itensTrabalho();
const brutos = await itensBrutos();
const publicos = await itensPublicos();
const pastas = await pastasPublicas();

const saida = {
  geradoEm: new Date().toISOString(),
  node: process.version,
  trabalho,
  brutos,
  publicos,
  pastasPublicas: pastas,
};

await mkdir(join(RAIZ, 'docs', 'reproducao'), { recursive: true });
const destino = join(RAIZ, 'docs', 'reproducao', 'manifesto.json');
await writeFile(destino, JSON.stringify(saida, null, 2) + '\n', 'utf8');

const relevo = pastas.find((p) => p.caminho === 'public/dados/relevo');
const combustivel = pastas.find((p) => p.caminho === 'public/dados/combustivel');

console.log('Manifesto gerado em docs/reproducao/manifesto.json');
console.log(`trabalho:       ${trabalho.length} itens, ${mb(soma(trabalho, 'tamanhoBytes'))} MB`);
console.log(`brutos:         ${brutos.length} pastas, ${mb(soma(brutos, 'tamanhoBytes'))} MB`);
console.log(`publicos:       ${publicos.length} arquivos, ${mb(soma(publicos, 'tamanhoBytes'))} MB (com hash)`);
console.log(`relevo:         ${relevo ? relevo.arquivos : 0} arquivos, ${relevo ? mb(relevo.tamanhoBytes) : '0.00'} MB (só total)`);
console.log(`combustivel:    ${combustivel ? combustivel.arquivos : 0} arquivos, ${combustivel ? mb(combustivel.tamanhoBytes) : '0.00'} MB (só total)`);

if (falhas.length > 0) {
  console.log(`\nFalhas de leitura: ${falhas.length}`);
  for (const f of falhas) console.log(`  [${f.grupo}] ${f.caminho}: ${f.erro}`);
  process.exitCode = 1;
} else {
  console.log('\nNenhuma falha de leitura.');
}
