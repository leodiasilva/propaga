// A vitrine abre sem o Censipam e sem o Open-Meteo: com a rede bloqueada, um
// evento da vitrine é reconstituído a partir dos dados guardados no repositório
// (public/dados/reconstituicao/pacotes/), com a grade de combustível real do site.
import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { CLASSE } from '../motor/parametros.js'
import { prepararReconstituicao } from './executar.js'
import { reconstituirContinua } from './reconstituir.js'

const lerJson = (caminho) => JSON.parse(readFileSync(new URL(`../../public/dados/${caminho}`, import.meta.url), 'utf8'))
const ID = 7012682 // o menor dos oito eventos da vitrine

describe('vitrine sem rede', () => {
  it('reconstitui o evento 7012682 com o Censipam e o Open-Meteo bloqueados', async () => {
    const bloqueado = vi.fn(async (url) => {
      throw new TypeError(`rede bloqueada: ${url}`)
    })
    vi.stubGlobal('fetch', bloqueado)
    try {
      const pacote = lerJson(`reconstituicao/pacotes/${ID}.json`)
      const aoContinua = vi.fn()
      const r = await prepararReconstituicao(ID, {
        meta: lerJson('combustivel/meta.json'),
        metaRelevo: null,
        baseCombustivel: '/c/',
        baseRelevo: '/r/',
        ajustes: {},
        carregarClasses: async (_m, _b, _c, _l, n) => new Uint8Array(n * n).fill(CLASSE.LAVRADO),
        pacote: async () => pacote,
        calcular: async (entrada, { aoContinua: avisar }) => {
          const resultado = reconstituirContinua(entrada)
          avisar(resultado)
          return resultado
        },
        aoContinua,
      })
      expect(bloqueado).not.toHaveBeenCalled()
      expect(r.guardadoEm).toBe(pacote.gerado)
      expect(r.observacoes.length).toBeGreaterThanOrEqual(3)
      expect(r.climas.length).toBe(pacote.clima.vento.length)
      expect(aoContinua).toHaveBeenCalledOnce()
      const { chegada, horizonteMin } = r.resultado.continua
      expect(horizonteMin).toBeGreaterThan(0)
      expect(chegada.some((m) => Number.isFinite(m) && m >= 0)).toBe(true)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('todo evento da vitrine tem o seu pacote, do próprio evento', () => {
    for (const { id } of lerJson('reconstituicao/vitrine.json').eventos) {
      const pacote = lerJson(`reconstituicao/pacotes/${id}.json`)
      expect(pacote.id).toBe(id)
      expect(pacote.observacoes.length).toBeGreaterThanOrEqual(3)
    }
  })
})
