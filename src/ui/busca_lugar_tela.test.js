import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { CREDITO_DO_OSM, MENSAGENS } from '../busca_lugar.js'
import { TEXTO_PROCURANDO, htmlDoCredito, htmlDosResultados, ligarBuscaDeLugar, textoDosResultados } from './busca_lugar_tela.js'

const lugar = (nome, descricao, fonte = 'site') => ({ nome, descricao, ponto: { lon: -61, lat: 2 }, fonte })

describe('lista de lugares encontrados', () => {
  it('desenha um botão por lugar, com o nome e o município ou a descrição', () => {
    const html = htmlDosResultados([lugar('Apiaú', 'município de Mucajaí'), lugar('Boa Vista', 'cidade, Roraima', 'osm')])
    expect(html.match(/<li>/g)).toHaveLength(2)
    expect(html.match(/<button type="button"/g)).toHaveLength(2)
    expect(html).toContain('data-indice="0"')
    expect(html).toContain('data-indice="1"')
    expect(html).toContain('<b>Apiaú</b>')
    expect(html).toContain('<span>município de Mucajaí</span>')
    expect(html).toContain('<span>cidade, Roraima</span>')
  })

  it('escapa o que vem de fora antes de entrar na página', () => {
    const html = htmlDosResultados([lugar('<img src=x onerror=alert(1)>', '"Rua" & <b>Cia</b>', 'osm')])
    expect(html).not.toContain('<img')
    expect(html).not.toContain('<b>Cia</b>')
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
    expect(html).toContain('&quot;Rua&quot; &amp; &lt;b&gt;Cia&lt;/b&gt;')
  })

  it('sem descrição, mostra só o nome; sem lugar, não desenha nada', () => {
    expect(htmlDosResultados([lugar('Apiaú', '')])).not.toContain('<span>')
    expect(htmlDosResultados([])).toBe('')
    expect(htmlDosResultados(undefined)).toBe('')
  })
})

describe('frase acima da lista', () => {
  it('diz quantos lugares vieram e de onde', () => {
    expect(textoDosResultados({ fonte: 'site', lugares: [lugar('Apiaú', '')] })).toBe(
      '1 lugar encontrado na lista de lugares do site. Escolha um para simular um fogo começando ali.',
    )
    expect(textoDosResultados({ fonte: 'osm', lugares: [lugar('a', ''), lugar('b', ''), lugar('c', '')] })).toBe(
      '3 lugares encontrados no serviço de busca do OpenStreetMap. Escolha um para simular um fogo começando ali.',
    )
  })
})

describe('crédito do OpenStreetMap', () => {
  it('acompanha só os resultados que vieram do Nominatim', () => {
    expect(htmlDoCredito('osm')).toContain(CREDITO_DO_OSM)
    expect(htmlDoCredito('osm')).toContain('href="https://www.openstreetmap.org/copyright"')
    expect(htmlDoCredito('osm')).toContain('rel="noopener noreferrer"')
    expect(htmlDoCredito('site')).toBe('')
    expect(htmlDoCredito(undefined)).toBe('')
  })
})

// uma página de mentira, só com o que a ligação usa: os testes rodam sem navegador
function elemento(extra = {}) {
  const ouvintes = {}
  const classes = new Set()
  const atributos = {}
  return {
    hidden: true,
    disabled: false,
    innerHTML: '',
    textContent: '',
    value: '',
    classList: { toggle: (classe, liga) => (liga ? classes.add(classe) : classes.delete(classe)), contains: (classe) => classes.has(classe) },
    setAttribute: (nome, valor) => (atributos[nome] = valor),
    removeAttribute: (nome) => delete atributos[nome],
    getAttribute: (nome) => atributos[nome] ?? null,
    addEventListener: (tipo, ouvinte) => (ouvintes[tipo] = ouvinte),
    disparar: (tipo, evento = {}) => ouvintes[tipo]?.(evento),
    blur: () => {},
    ...extra,
  }
}

function pagina({ procurar, aoEscolher = vi.fn(), dentro = () => null } = {}) {
  const enviar = elemento()
  const partes = {
    formulario: elemento({ querySelector: () => enviar }),
    campo: elemento(),
    estado: elemento(),
    lista: elemento(),
    credito: elemento(),
    botaoDoOsm: elemento(),
  }
  const aoBuscar = vi.fn()
  const ligacao = ligarBuscaDeLugar({ ...partes, localidades: () => ['localidades da página'], dentro, aoBuscar, aoEscolher, procurar })
  const enviarFormulario = () => partes.formulario.disparar('submit', { preventDefault: vi.fn() })
  const escolher = (indice) => partes.lista.disparar('click', { target: { closest: () => ({ dataset: { indice: String(indice) } }) } })
  // a busca é assíncrona: deixa as promessas pendentes terminarem
  const assentar = () => new Promise((resolver) => setTimeout(resolver, 0))
  return { ...partes, enviar, aoBuscar, aoEscolher, ligacao, enviarFormulario, escolher, assentar }
}

const DA_LISTA = { ok: true, fonte: 'site', lugares: [lugar('Boa Vista', 'município de Caracaraí')] }
const DO_OSM = { ok: true, fonte: 'osm', lugares: [lugar('Boa Vista', 'cidade, Roraima', 'osm'), lugar('Boa Vista', 'distrito, Roraima', 'osm')] }

describe('ligação com a página', () => {
  it('não faz nada se o bloco da busca não estiver na página', () => {
    expect(ligarBuscaDeLugar({ formulario: null, campo: null, estado: null, lista: null })).toBeNull()
  })

  it('não procura nada ao ligar nem ao digitar: só no envio do formulário', async () => {
    const procurar = vi.fn(async () => DA_LISTA)
    const p = pagina({ procurar })
    p.campo.value = 'Boa Vista'
    p.campo.disparar('input')
    p.campo.disparar('keyup')
    await p.assentar()
    expect(procurar).not.toHaveBeenCalled()
    p.enviarFormulario()
    await p.assentar()
    expect(procurar).toHaveBeenCalledTimes(1)
    expect(procurar).toHaveBeenCalledWith({ texto: 'Boa Vista', localidades: ['localidades da página'], dentro: null, soNoNominatim: false })
  })

  it('o envio não recarrega a página e mostra "Procurando…" com o botão travado até a resposta', async () => {
    let responder
    const procurar = vi.fn(() => new Promise((resolver) => (responder = resolver)))
    const p = pagina({ procurar })
    p.campo.value = 'apiau'
    const evento = { preventDefault: vi.fn() }
    p.formulario.disparar('submit', evento)
    expect(evento.preventDefault).toHaveBeenCalledTimes(1)
    expect(p.aoBuscar).toHaveBeenCalledTimes(1)
    expect(p.estado.textContent).toBe(TEXTO_PROCURANDO)
    expect(p.estado.hidden).toBe(false)
    expect(p.enviar.disabled).toBe(true)
    expect(p.formulario.getAttribute('aria-busy')).toBe('true')
    // um segundo envio enquanto o primeiro não voltou não dispara outra busca
    p.enviarFormulario()
    expect(procurar).toHaveBeenCalledTimes(1)
    responder(DA_LISTA)
    await p.assentar()
    expect(p.enviar.disabled).toBe(false)
    expect(p.formulario.getAttribute('aria-busy')).toBeNull()
    expect(p.lista.hidden).toBe(false)
    expect(p.lista.innerHTML).toContain('<b>Boa Vista</b>')
    expect(p.estado.textContent).toBe('1 lugar encontrado na lista de lugares do site. Escolha um para simular um fogo começando ali.')
  })

  it('com lugares da lista do site, oferece procurar também no OpenStreetMap, sem crédito', async () => {
    const p = pagina({ procurar: vi.fn(async () => DA_LISTA) })
    p.campo.value = 'Boa Vista'
    p.enviarFormulario()
    await p.assentar()
    expect(p.botaoDoOsm.hidden).toBe(false)
    expect(p.credito.hidden).toBe(true)
  })

  it('"Procurar também no OpenStreetMap" manda o texto da busca que está na tela, não o que foi digitado depois', async () => {
    const procurar = vi.fn(async ({ soNoNominatim }) => (soNoNominatim ? DO_OSM : DA_LISTA))
    const p = pagina({ procurar })
    p.campo.value = 'Boa Vista'
    p.enviarFormulario()
    await p.assentar()
    p.campo.value = 'outro texto, ainda não enviado'
    p.botaoDoOsm.disparar('click')
    await p.assentar()
    expect(procurar).toHaveBeenLastCalledWith({ texto: 'Boa Vista', localidades: ['localidades da página'], dentro: null, soNoNominatim: true })
    expect(p.lista.innerHTML).toContain('cidade, Roraima')
    expect(p.botaoDoOsm.hidden).toBe(true)
    expect(p.credito.hidden).toBe(false)
    expect(p.credito.innerHTML).toContain(CREDITO_DO_OSM)
    expect(p.estado.textContent).toMatch(/^2 lugares encontrados no serviço de busca do OpenStreetMap/)
  })

  it('se o OpenStreetMap falhar, os lugares da lista do site continuam na tela', async () => {
    const semRede = { ok: false, motivo: 'sem-conexao', mensagem: MENSAGENS['sem-conexao'] }
    const p = pagina({ procurar: vi.fn(async ({ soNoNominatim }) => (soNoNominatim ? semRede : DA_LISTA)) })
    p.campo.value = 'Boa Vista'
    p.enviarFormulario()
    await p.assentar()
    p.botaoDoOsm.disparar('click')
    await p.assentar()
    expect(p.estado.textContent).toBe(MENSAGENS['sem-conexao'])
    expect(p.estado.classList.contains('alerta')).toBe(true)
    expect(p.lista.hidden).toBe(false)
    expect(p.botaoDoOsm.hidden).toBe(false)
    expect(p.botaoDoOsm.disabled).toBe(false)
  })

  it('falha da busca vira mensagem em destaque, sem lista', async () => {
    const p = pagina({ procurar: vi.fn(async () => ({ ok: false, motivo: 'nada', mensagem: MENSAGENS.nada })) })
    p.campo.value = 'lugar que não existe'
    p.enviarFormulario()
    await p.assentar()
    expect(p.estado.textContent).toBe(MENSAGENS.nada)
    expect(p.estado.classList.contains('alerta')).toBe(true)
    expect(p.lista.hidden).toBe(true)
    expect(p.botaoDoOsm.hidden).toBe(true)
  })

  it('uma busca que quebra não deixa a tela presa em "Procurando…"', async () => {
    const p = pagina({ procurar: vi.fn(async () => Promise.reject(new Error('quebrou'))) })
    p.campo.value = 'apiau'
    p.enviarFormulario()
    await p.assentar()
    expect(p.estado.textContent).toBe(MENSAGENS['fora-do-ar'])
    expect(p.enviar.disabled).toBe(false)
  })

  it('escolher um lugar entrega o ponto e limpa a lista', async () => {
    const p = pagina({ procurar: vi.fn(async () => DO_OSM) })
    p.campo.value = 'Boa Vista'
    p.enviarFormulario()
    await p.assentar()
    p.escolher(1)
    expect(p.aoEscolher).toHaveBeenCalledTimes(1)
    expect(p.aoEscolher).toHaveBeenCalledWith(DO_OSM.lugares[1])
    expect(p.lista.hidden).toBe(true)
    expect(p.lista.innerHTML).toBe('')
    expect(p.credito.hidden).toBe(true)
    expect(p.estado.hidden).toBe(true)
  })

  it('se a simulação não pôde abrir, a lista fica na tela', async () => {
    const p = pagina({ procurar: vi.fn(async () => DA_LISTA), aoEscolher: vi.fn(() => false) })
    p.campo.value = 'Boa Vista'
    p.enviarFormulario()
    await p.assentar()
    p.escolher(0)
    expect(p.aoEscolher).toHaveBeenCalledTimes(1)
    expect(p.lista.hidden).toBe(false)
  })

  it('lugar fora de Roraima pelo contorno que chegou depois: mensagem clara e nada é simulado', async () => {
    let contorno = null
    const p = pagina({ procurar: vi.fn(async () => DA_LISTA), dentro: () => contorno })
    p.campo.value = 'Boa Vista'
    p.enviarFormulario()
    await p.assentar()
    contorno = () => false
    p.escolher(0)
    expect(p.aoEscolher).not.toHaveBeenCalled()
    expect(p.estado.textContent).toBe(MENSAGENS.fora)
  })

  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
  const bloco = html.slice(html.indexOf('<div class="localizacao">'), html.indexOf('id="inicio-estado"'))

  it('a página tem o campo com rótulo, os botões e os lugares da lista, do estado e do crédito', () => {
    expect(bloco).toContain('<form id="busca-lugar"')
    expect(bloco).toContain('<label for="busca-lugar-texto">Buscar um lugar ou endereço</label>')
    expect(bloco).toMatch(/<input id="busca-lugar-texto"[^>]*autocomplete="off"/)
    expect(bloco).toMatch(/<button class="botao botao-leve" type="submit">Buscar<\/button>/)
    for (const id of ['busca-lugar-estado', 'busca-lugar-lista', 'busca-lugar-osm', 'busca-lugar-credito']) expect(bloco).toContain(`id="${id}"`)
    expect(bloco).toMatch(/id="busca-lugar-estado"[^>]*role="status"/)
    expect(bloco).toMatch(/<button id="busca-lugar-osm"[^>]*type="button"[^>]*hidden>/)
  })

  it('o campo não tem `name`: mesmo sem o script, o texto não vai para o endereço da página', () => {
    const campo = bloco.match(/<input id="busca-lugar-texto"[^>]*>/)[0]
    expect(campo).not.toMatch(/\sname=/)
  })

  it('a página diz para onde o texto digitado vai', () => {
    expect(bloco).toContain('procura primeiro na lista de lugares de Roraima do próprio site')
    expect(bloco).toContain('o texto digitado vai ao serviço de busca do OpenStreetMap (Nominatim)')
    expect(bloco).toContain('O texto não é guardado.')
    // e o detalhe "O que sai do aparelho" também fala da busca
    expect(bloco).toMatch(/<details[\s\S]*Nominatim[\s\S]*<\/details>/)
  })
})
