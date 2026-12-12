import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CREDITO_DO_OSM } from '../busca_lugar.js'
import { htmlDoCredito, htmlDosResultados, ligarBuscaDeLugar, textoDosResultados } from './busca_lugar_tela.js'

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

describe('ligação com a página', () => {
  it('não faz nada se o bloco da busca não estiver na página', () => {
    expect(ligarBuscaDeLugar({ formulario: null, campo: null, estado: null, lista: null })).toBeNull()
  })

  const pagina = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
  const bloco = pagina.slice(pagina.indexOf('<div class="localizacao">'), pagina.indexOf('id="inicio-estado"'))

  it('a página tem o campo com rótulo, o botão e os lugares da lista, do estado e do crédito', () => {
    expect(bloco).toContain('<form id="busca-lugar"')
    expect(bloco).toContain('<label for="busca-lugar-texto">Buscar um lugar ou endereço</label>')
    expect(bloco).toMatch(/<input id="busca-lugar-texto"[^>]*autocomplete="off"/)
    expect(bloco).toMatch(/<button class="botao botao-leve" type="submit">Buscar<\/button>/)
    for (const id of ['busca-lugar-estado', 'busca-lugar-lista', 'busca-lugar-credito']) expect(bloco).toContain(`id="${id}"`)
    expect(bloco).toMatch(/id="busca-lugar-estado"[^>]*role="status"/)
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
