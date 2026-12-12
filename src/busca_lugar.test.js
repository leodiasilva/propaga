import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import {
  ENDERECO_DO_NOMINATIM,
  FORA_DA_LISTA,
  MENSAGENS,
  NADA_NO_OSM,
  criarBuscaDeLugar,
  esperaAteOProximoPedido,
  lerRespostaDoNominatim,
  normalizar,
  procurarNasLocalidades,
  urlDoNominatim,
} from './busca_lugar.js'

const localidade = (nome, municipio, lon = -61, lat = 2) => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [lon, lat] },
  properties: { nome, municipio, tipo: 'Localidade' },
})

const LOCALIDADES = [
  localidade('Água Boa do Univini', 'Caracaraí', -61.66872, 0.8015),
  localidade('Apiaú', 'Mucajaí', -61.3, 2.6),
  localidade('Santa Rita', 'Rorainópolis', -60.4, 0.9),
  localidade('Santa Rita', 'Caracaraí', -61.5, 1.2),
  localidade('Nova Santa Rita', 'Cantá', -60.5, 2.3),
  localidade('Vila Santarita', 'Bonfim', -59.9, 3.3),
]

// a resposta do Nominatim para "Boa Vista" (formato jsonv2), conferida em 12/12/2026 e resumida aos campos lidos
const RESPOSTA_BOA_VISTA = [
  { lat: '2.8208478', lon: '-60.6719582', addresstype: 'city', name: 'Boa Vista', display_name: 'Boa Vista, Roraima, Região Norte, Brasil' },
  { lat: '3.0121994', lon: '-60.7472700', addresstype: 'city_district', name: 'Boa Vista', display_name: 'Boa Vista, Roraima, Região Norte, Brasil' },
  { lat: '-0.6176677', lon: '-63.3337089', addresstype: 'hamlet', name: 'Boa Vista', display_name: 'Boa Vista, Barcelos, Amazonas, Região Norte, Brasil' },
  { lat: '-0.1558320', lon: '-62.0175748', addresstype: 'hamlet', name: 'Boa Vista', display_name: 'Boa Vista, Caracaraí, Roraima, Região Norte, Brasil' },
]

// um serviço de mentira: nenhum teste usa a rede
const queResponde = (corpo, { ok = true, status = 200 } = {}) => vi.fn(async () => ({ ok, status, json: async () => corpo }))
const queFalha = (nome) =>
  vi.fn(async () => {
    const erro = new Error('falhou')
    erro.name = nome
    throw erro
  })
// um contorno de mentira: tudo a leste de 63°O está em Roraima
const dentro = (lon) => lon > -63

describe('normalizar', () => {
  it('tira acento, maiúscula, pontuação e espaço sobrando', () => {
    expect(normalizar('  Água-Boa do UNIVINI ')).toBe('agua boa do univini')
    expect(normalizar('São João da Baliza')).toBe('sao joao da baliza')
    expect(normalizar('Caçari, Boa Vista')).toBe('cacari boa vista')
  })

  it('aceita vazio e o que não é texto', () => {
    expect(normalizar('')).toBe('')
    expect(normalizar(null)).toBe('')
    expect(normalizar(undefined)).toBe('')
    expect(normalizar(' ,. ')).toBe('')
  })
})

describe('procurarNasLocalidades', () => {
  it('acha sem acento e sem diferença de maiúsculas', () => {
    expect(procurarNasLocalidades('APIAU', LOCALIDADES)).toEqual([
      { nome: 'Apiaú', descricao: 'município de Mucajaí', ponto: { lon: -61.3, lat: 2.6 }, fonte: 'site' },
    ])
    expect(procurarNasLocalidades('água boa', LOCALIDADES)[0].nome).toBe('Água Boa do Univini')
  })

  it('aceita parte do nome', () => {
    expect(procurarNasLocalidades('univ', LOCALIDADES).map((l) => l.nome)).toEqual(['Água Boa do Univini'])
  })

  it('põe o nome igual primeiro, depois o que começa pelo texto, e mostra o município de cada um', () => {
    const achados = procurarNasLocalidades('santa rita', LOCALIDADES)
    expect(achados.map((l) => `${l.nome}, ${l.descricao}`)).toEqual([
      'Santa Rita, município de Caracaraí',
      'Santa Rita, município de Rorainópolis',
      'Nova Santa Rita, município de Cantá',
    ])
    expect(procurarNasLocalidades('rita', LOCALIDADES).map((l) => l.nome)).toEqual(['Nova Santa Rita', 'Santa Rita', 'Santa Rita', 'Vila Santarita'])
  })

  it('devolve no máximo 5', () => {
    const muitas = Array.from({ length: 9 }, (_, i) => localidade(`Vila ${i}`, 'Cantá'))
    expect(procurarNasLocalidades('vila', muitas)).toHaveLength(5)
    expect(procurarNasLocalidades('vila', muitas, { maximo: 2 })).toHaveLength(2)
  })

  it('não procura pelo município: quem digita o nome da cidade não recebe as localidades dela', () => {
    expect(procurarNasLocalidades('Caracaraí', LOCALIDADES)).toEqual([])
  })

  it('texto vazio, lista vazia e feição sem nome ou sem ponto não dão resultado', () => {
    expect(procurarNasLocalidades('', LOCALIDADES)).toEqual([])
    expect(procurarNasLocalidades('apiau', [])).toEqual([])
    expect(procurarNasLocalidades('apiau', undefined)).toEqual([])
    const quebradas = [{ properties: { nome: 'Apiaú' } }, { geometry: { coordinates: [-61, 2] }, properties: {} }, null]
    expect(procurarNasLocalidades('apiau', quebradas)).toEqual([])
  })

  it('acha as localidades do arquivo que o site publica', () => {
    const { features } = JSON.parse(readFileSync(new URL('../public/dados/territorio/localidades.geojson', import.meta.url), 'utf8'))
    expect(features.length).toBeGreaterThan(100)
    const achados = procurarNasLocalidades('agua boa', features)
    expect(achados[0]).toMatchObject({ nome: 'Água Boa do Univini', descricao: 'município de Caracaraí', fonte: 'site' })
    expect(procurarNasLocalidades('zzzz', features)).toEqual([])
  })
})

describe('urlDoNominatim', () => {
  it('monta a consulta só no Brasil, presa à caixa de Roraima, com até 5 resultados em português', () => {
    const url = new URL(urlDoNominatim('Boa Vista'))
    expect(`${url.origin}${url.pathname}`).toBe(ENDERECO_DO_NOMINATIM)
    expect(Object.fromEntries(url.searchParams)).toEqual({
      format: 'jsonv2',
      q: 'Boa Vista',
      countrycodes: 'br',
      viewbox: '-64.9,5.4,-58.8,-1.7',
      bounded: '1',
      limit: '5',
      'accept-language': 'pt-BR',
    })
  })

  it('codifica acento, "&" e "#" sem quebrar o endereço', () => {
    const texto = 'Avenida São João & Cia #2'
    const url = urlDoNominatim(texto)
    expect(url).not.toContain(' ')
    expect(url).not.toContain('#')
    expect(new URL(url).searchParams.get('q')).toBe(texto)
    expect(new URL(url).searchParams.get('limit')).toBe('5')
  })
})

describe('lerRespostaDoNominatim', () => {
  it('lê nome, descrição curta e ponto da resposta de verdade', () => {
    expect(lerRespostaDoNominatim(RESPOSTA_BOA_VISTA)).toEqual([
      { nome: 'Boa Vista', descricao: 'cidade, Roraima', ponto: { lon: -60.6719582, lat: 2.8208478 }, fonte: 'osm' },
      { nome: 'Boa Vista', descricao: 'distrito, Roraima', ponto: { lon: -60.74727, lat: 3.0121994 }, fonte: 'osm' },
      { nome: 'Boa Vista', descricao: 'povoado, Barcelos, Amazonas', ponto: { lon: -63.3337089, lat: -0.6176677 }, fonte: 'osm' },
      { nome: 'Boa Vista', descricao: 'povoado, Caracaraí, Roraima', ponto: { lon: -62.0175748, lat: -0.155832 }, fonte: 'osm' },
    ])
  })

  it('sem o campo `name`, usa o começo do endereço', () => {
    const [lugar] = lerRespostaDoNominatim([{ lat: '2.8', lon: '-60.7', display_name: 'Avenida das Guianas, Boa Vista, Roraima, Região Norte, Brasil' }])
    expect(lugar).toMatchObject({ nome: 'Avenida das Guianas', descricao: 'Boa Vista, Roraima' })
  })

  it('deixa de fora o item sem coordenada ou sem nome, e corta em 5', () => {
    expect(lerRespostaDoNominatim([{ name: 'Sem ponto', display_name: 'Sem ponto, Roraima' }])).toEqual([])
    expect(lerRespostaDoNominatim([{ lat: '', lon: '', name: 'Vazio' }])).toEqual([])
    expect(lerRespostaDoNominatim([{ lat: 'x', lon: '-60', name: 'Torto' }])).toEqual([])
    expect(lerRespostaDoNominatim([{ lat: '2', lon: '-60' }])).toEqual([])
    const muitos = Array.from({ length: 8 }, (_, i) => ({ lat: '2', lon: '-60', name: `Lugar ${i}` }))
    expect(lerRespostaDoNominatim(muitos)).toHaveLength(5)
  })

  it('resposta fora do formato vira lista vazia', () => {
    expect(lerRespostaDoNominatim(null)).toEqual([])
    expect(lerRespostaDoNominatim({ error: 'x' })).toEqual([])
    expect(lerRespostaDoNominatim('texto')).toEqual([])
  })
})

describe('esperaAteOProximoPedido', () => {
  it('espera só o que falta para um pedido por segundo', () => {
    expect(esperaAteOProximoPedido(-Infinity, 5_000)).toBe(0)
    expect(esperaAteOProximoPedido(5_000, 5_300)).toBe(700)
    expect(esperaAteOProximoPedido(5_000, 6_000)).toBe(0)
    expect(esperaAteOProximoPedido(5_000, 9_000)).toBe(0)
    // relógio do aparelho que voltou: nunca mais que um segundo
    expect(esperaAteOProximoPedido(5_000, 1_000)).toBe(1_000)
  })
})

describe('buscar um lugar', () => {
  it('acha na lista do site e não chama o serviço', async () => {
    const buscar = queResponde(RESPOSTA_BOA_VISTA)
    const resultado = await criarBuscaDeLugar({ buscar })({ texto: ' apiaú ', localidades: LOCALIDADES, dentro })
    expect(resultado).toEqual({
      ok: true,
      fonte: 'site',
      lugares: [{ nome: 'Apiaú', descricao: 'município de Mucajaí', ponto: { lon: -61.3, lat: 2.6 }, fonte: 'site' }],
    })
    expect(buscar).not.toHaveBeenCalled()
  })

  it('quando a lista do site não acha, consulta o Nominatim uma vez e fica só com o que cai em Roraima', async () => {
    const buscar = queResponde(RESPOSTA_BOA_VISTA)
    const resultado = await criarBuscaDeLugar({ buscar })({ texto: 'Boa Vista', localidades: LOCALIDADES, dentro })
    expect(buscar).toHaveBeenCalledTimes(1)
    const [url, opcoes] = buscar.mock.calls[0]
    expect(url).toBe(urlDoNominatim('Boa Vista'))
    expect(opcoes.cache).toBe('no-store')
    expect(opcoes.signal).toBeInstanceOf(AbortSignal)
    expect(resultado.ok).toBe(true)
    expect(resultado.fonte).toBe('osm')
    expect(resultado.lugares.map((l) => l.descricao)).toEqual(['cidade, Roraima', 'distrito, Roraima', 'povoado, Caracaraí, Roraima'])
  })

  it('sem o contorno do estado, vale a caixa de Roraima', async () => {
    const longe = [{ lat: '-23.55', lon: '-46.63', name: 'São Paulo', display_name: 'São Paulo, Brasil' }]
    const resultado = await criarBuscaDeLugar({ buscar: queResponde(longe) })({ texto: 'São Paulo' })
    expect(resultado).toEqual({ ok: false, motivo: 'fora', mensagem: MENSAGENS.fora })
    const perto = await criarBuscaDeLugar({ buscar: queResponde(RESPOSTA_BOA_VISTA) })({ texto: 'Boa Vista' })
    expect(perto.lugares).toHaveLength(4)
  })

  it('lugar achado só fora de Roraima: mensagem clara e nenhum resultado', async () => {
    const buscar = queResponde([RESPOSTA_BOA_VISTA[2]])
    const resultado = await criarBuscaDeLugar({ buscar })({ texto: 'Boa Vista', dentro })
    expect(resultado).toEqual({ ok: false, motivo: 'fora', mensagem: MENSAGENS.fora })
  })

  it('nada encontrado', async () => {
    const resultado = await criarBuscaDeLugar({ buscar: queResponde([]) })({ texto: 'lugar que não existe', dentro })
    expect(resultado).toEqual({ ok: false, motivo: 'nada', mensagem: MENSAGENS.nada })
  })

  it('sem conexão: o navegador avisa e nenhum pedido sai; ou o pedido não chega', async () => {
    const buscar = queResponde(RESPOSTA_BOA_VISTA)
    const semRede = await criarBuscaDeLugar({ buscar, conectado: () => false })({ texto: 'Boa Vista', dentro })
    expect(semRede).toEqual({ ok: false, motivo: 'sem-conexao', mensagem: `${FORA_DA_LISTA} ${MENSAGENS['sem-conexao']}` })
    expect(buscar).not.toHaveBeenCalled()
    const naoChega = await criarBuscaDeLugar({ buscar: queFalha('TypeError') })({ texto: 'Boa Vista', dentro })
    expect(naoChega.motivo).toBe('sem-conexao')
  })

  it('sem conexão, a lista do site continua respondendo', async () => {
    const resultado = await criarBuscaDeLugar({ buscar: queFalha('TypeError'), conectado: () => false })({ texto: 'apiau', localidades: LOCALIDADES, dentro })
    expect(resultado.ok).toBe(true)
    expect(resultado.fonte).toBe('site')
  })

  it('a pedido, procura no OpenStreetMap mesmo com o nome na lista do site', async () => {
    const buscar = queResponde(RESPOSTA_BOA_VISTA)
    const procurar = criarBuscaDeLugar({ buscar })
    const comBoaVista = [...LOCALIDADES, localidade('Boa Vista', 'Caracaraí', -62.0, -0.15)]
    const daLista = await procurar({ texto: 'Boa Vista', localidades: comBoaVista, dentro })
    expect(daLista.fonte).toBe('site')
    expect(buscar).not.toHaveBeenCalled()
    const doOsm = await procurar({ texto: 'Boa Vista', localidades: comBoaVista, dentro, soNoNominatim: true })
    expect(buscar).toHaveBeenCalledTimes(1)
    expect(doOsm.fonte).toBe('osm')
    expect(doOsm.lugares[0]).toMatchObject({ nome: 'Boa Vista', descricao: 'cidade, Roraima' })
  })

  it('a pedido e sem conexão, a mensagem não diz que o nome falta na lista', async () => {
    const resultado = await criarBuscaDeLugar({ buscar: queFalha('TypeError'), conectado: () => false })({
      texto: 'apiau',
      localidades: LOCALIDADES,
      dentro,
      soNoNominatim: true,
    })
    expect(resultado).toEqual({ ok: false, motivo: 'sem-conexao', mensagem: MENSAGENS['sem-conexao'] })
  })

  it('a pedido, se o OpenStreetMap não acha nada em Roraima, a mensagem não nega os lugares da lista do site', async () => {
    const semNada = await criarBuscaDeLugar({ buscar: queResponde([]) })({ texto: 'apiau', localidades: LOCALIDADES, dentro, soNoNominatim: true })
    expect(semNada).toEqual({ ok: false, motivo: 'nada', mensagem: NADA_NO_OSM })
    const soFora = await criarBuscaDeLugar({ buscar: queResponde([RESPOSTA_BOA_VISTA[2]]) })({ texto: 'Boa Vista', localidades: LOCALIDADES, dentro, soNoNominatim: true })
    expect(soFora).toEqual({ ok: false, motivo: 'fora', mensagem: NADA_NO_OSM })
    expect(NADA_NO_OSM).not.toBe(MENSAGENS.nada)
    // sem o pedido (a lista do site não achou), as mensagens de sempre
    const semPedido = await criarBuscaDeLugar({ buscar: queResponde([]) })({ texto: 'lugar que não existe', localidades: LOCALIDADES, dentro })
    expect(semPedido.mensagem).toBe(MENSAGENS.nada)
  })

  it('serviço fora do ar: erro do servidor, limite de pedidos ou resposta que não é a esperada', async () => {
    for (const buscar of [
      queResponde(null, { ok: false, status: 503 }),
      queResponde(null, { ok: false, status: 429 }),
      queResponde({ error: 'x' }),
      vi.fn(async () => ({ ok: true, json: async () => JSON.parse('<html>') })),
    ]) {
      const resultado = await criarBuscaDeLugar({ buscar })({ texto: 'Boa Vista', dentro })
      expect(resultado).toEqual({ ok: false, motivo: 'fora-do-ar', mensagem: MENSAGENS['fora-do-ar'] })
    }
  })

  it('tempo-limite: o pedido cortado vira mensagem, não erro', async () => {
    expect((await criarBuscaDeLugar({ buscar: queFalha('TimeoutError') })({ texto: 'Boa Vista', dentro })).motivo).toBe('tempo')
    expect((await criarBuscaDeLugar({ buscar: queFalha('AbortError') })({ texto: 'Boa Vista', dentro })).motivo).toBe('tempo')
  })

  it('o tempo-limite corta de verdade um serviço que não responde', async () => {
    const queNaoResponde = vi.fn((_, { signal }) => new Promise((_, rejeitar) => signal.addEventListener('abort', () => rejeitar(signal.reason))))
    const resultado = await criarBuscaDeLugar({ buscar: queNaoResponde, tempoLimiteMs: 20 })({ texto: 'Boa Vista', dentro })
    expect(resultado).toEqual({ ok: false, motivo: 'tempo', mensagem: MENSAGENS.tempo })
  })

  it('texto vazio ou curto demais não procura em lugar nenhum', async () => {
    const buscar = queResponde(RESPOSTA_BOA_VISTA)
    const procurar = criarBuscaDeLugar({ buscar })
    expect(await procurar({ texto: '   ', localidades: LOCALIDADES })).toEqual({ ok: false, motivo: 'vazio', mensagem: MENSAGENS.vazio })
    expect(await procurar({ texto: undefined })).toMatchObject({ motivo: 'vazio' })
    expect(await procurar({ texto: 'a', localidades: LOCALIDADES })).toEqual({ ok: false, motivo: 'curto', mensagem: MENSAGENS.curto })
    expect(buscar).not.toHaveBeenCalled()
  })

  it('a mesma busca repetida não volta ao serviço', async () => {
    const buscar = queResponde(RESPOSTA_BOA_VISTA)
    const procurar = criarBuscaDeLugar({ buscar })
    const primeira = await procurar({ texto: 'Boa Vista', dentro })
    const segunda = await procurar({ texto: '  boa   vista ', dentro })
    expect(buscar).toHaveBeenCalledTimes(1)
    expect(segunda).toEqual(primeira)
  })

  it('falha não fica guardada: a próxima tentativa consulta de novo', async () => {
    let vez = 0
    const buscar = vi.fn(async () => (++vez === 1 ? { ok: false, status: 503 } : { ok: true, json: async () => RESPOSTA_BOA_VISTA }))
    const procurar = criarBuscaDeLugar({ buscar, esperar: async () => {} })
    expect((await procurar({ texto: 'Boa Vista', dentro })).motivo).toBe('fora-do-ar')
    expect((await procurar({ texto: 'Boa Vista', dentro })).ok).toBe(true)
    expect(buscar).toHaveBeenCalledTimes(2)
  })

  it('no máximo um pedido por segundo ao Nominatim', async () => {
    let relogio = 10_000
    const esperar = vi.fn(async (ms) => {
      relogio += ms
    })
    const buscar = queResponde([])
    const procurar = criarBuscaDeLugar({ buscar, agora: () => relogio, esperar })
    await procurar({ texto: 'primeiro lugar', dentro })
    expect(esperar).not.toHaveBeenCalled()
    relogio += 300
    await procurar({ texto: 'segundo lugar', dentro })
    expect(esperar).toHaveBeenCalledTimes(1)
    expect(esperar).toHaveBeenCalledWith(700)
    relogio += 2_000
    await procurar({ texto: 'terceiro lugar', dentro })
    expect(esperar).toHaveBeenCalledTimes(1)
    expect(buscar).toHaveBeenCalledTimes(3)
  })

  it('as mensagens não mandam ninguém fazer nada no terreno', () => {
    for (const mensagem of Object.values(MENSAGENS)) expect(mensagem).not.toMatch(/evacu|rota de fuga|equipe/i)
  })
})
