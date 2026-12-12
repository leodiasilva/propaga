"""Acrescenta à vitrine da reconstituição os maiores incêndios de um ano.

A vitrine original (`triagem_sentinel.py` e `montar_vitrine.py`) sorteou eventos
de 300 a 3.000 ha repartidos entre os meses. Aqui a escolha é pelo tamanho: os
maiores eventos do ano no catálogo, na ordem da área, que ainda não estão na
vitrine e que a tela consegue reconstituir (área x passagens até o limite de
`src/reconstituicao/executar.js`). A regra de aceite é a mesma da ADR 0006, sem
mudar nenhum limiar: imagem limpa antes e depois e cicatriz que acompanha o
perímetro. Quem não passa fica de fora, por maior que seja.

Entrada:  public/dados/reconstituicao/catalogo.json
          dados/brutos/censipam/mv_indicadores_queimadas_AAAA-MM.json (fora do git)
Saída:    public/dados/reconstituicao/cicatrizes/<id>.geojson e vitrine.json (acrescenta)
          dados/trabalho/triagem_sentinel/triagem_maiores_<ano>.json (fora do git)

Depois:   node scripts/reconstituicao/montar_pacotes.mjs <ids aceitos>
          python scripts/reconstituicao/montar_imagens.py

Uso:  python scripts/reconstituicao/montar_maiores.py [ano] [quantos candidatos]
"""

import datetime as dt
import glob
import json
import sys
from pathlib import Path

import numpy as np

import montar_vitrine as V
import triagem_sentinel as T

RAIZ = Path(__file__).resolve().parent.parent.parent
PUBLICO = RAIZ / "public" / "dados" / "reconstituicao"
LIMITE_DE_CUSTO = 600_000  # área (ha) x passagens: o mesmo de src/reconstituicao/executar.js


def dia(minutos):
    return (dt.datetime(1970, 1, 1) + dt.timedelta(minutes=minutos)).date().isoformat()


def maiores_do_catalogo(ano, quantos, ja_na_vitrine):
    catalogo = json.loads((PUBLICO / "catalogo.json").read_text(encoding="utf-8"))
    campos = catalogo["campos"]
    eventos = [dict(zip(campos, e)) for e in catalogo["eventos"]]
    do_ano = [e for e in eventos if dia(e["inicio"]).startswith(str(ano)) and e["id"] not in ja_na_vitrine
              and e["areaHa"] * e["observacoes"] <= LIMITE_DE_CUSTO]
    return sorted(do_ano, key=lambda e: -e["areaHa"])[:quantos]


def eventos_dos_arquivos(ids):
    """As passagens de cada evento, juntando os meses que ele atravessa, no formato de `triagem_sentinel.candidatos`."""
    passagens = {i: [] for i in ids}
    for arquivo in sorted(glob.glob(str(T.ORIGEM / "mv_indicadores_queimadas_*.json"))):
        for f in json.load(open(arquivo, encoding="utf-8"))["features"]:
            p = f["properties"]
            if p["id_evento"] in passagens and f["geometry"]:
                passagens[p["id_evento"]].append((p["dt_passagem"], p["area_acumulada_ha"], f["geometry"]))
    eventos = {}
    for id_evento, lista in passagens.items():
        if not lista:
            continue
        # a mesma passagem pode vir em dois arquivos de mês
        lista = sorted({x[0]: x for x in lista}.values(), key=lambda x: x[0])
        pontos = []
        T.percorrer(lista[-1][2]["coordinates"], pontos)
        xs = np.array(pontos)
        eventos[id_evento] = {
            "id": id_evento, "inicio": lista[0][0], "fim": lista[-1][0], "ha": max(x[1] for x in lista), "passagens": len(lista),
            "geometria": lista[-1][2],
            "caixa": [xs[:, 0].min() - 0.02, xs[:, 1].min() - 0.02, xs[:, 0].max() + 0.02, xs[:, 1].max() + 0.02],
        }
    return eventos


def main():
    ano = int(sys.argv[1]) if len(sys.argv) > 1 else 2026
    quantos = int(sys.argv[2]) if len(sys.argv) > 2 else 10
    arquivo_da_vitrine = PUBLICO / "vitrine.json"
    vitrine = json.loads(arquivo_da_vitrine.read_text(encoding="utf-8"))
    ja = {e["id"] for e in vitrine["eventos"]}
    candidatos = maiores_do_catalogo(ano, quantos, ja)
    eventos = eventos_dos_arquivos([c["id"] for c in candidatos])
    print(f"{len(candidatos)} maiores eventos de {ano} fora da vitrine; {len(eventos)} com passagens em disco", flush=True)

    resultados = []
    for n, c in enumerate(candidatos, 1):
        evento = eventos.get(c["id"])
        if not evento:
            r = {"motivo": "sem passagens em disco"}
        else:
            try:
                r = T.avaliar(evento)
            except Exception as erro:  # rede, cena ilegível: segue para o próximo
                r = {"motivo": f"erro: {erro}"}
        r.update({"id": c["id"], "inicio": dia(c["inicio"]), "fim": dia(c["fim"]), "ha": round(c["areaHa"]), "passagens": c["observacoes"]})
        resultados.append(r)
        print(f"[{n}/{len(candidatos)}] {c['id']} {r['inicio']} {r['ha']} ha: "
              f"{'ACEITO' if r.get('aceito') else (r.get('motivo') or 'recusado')} "
              f"{r.get('antes', '')} a {r.get('depois', '')} válidos {r.get('validos', '')} {r.get('limiares', {}).get(str(T.LIMIARES[0]), '')}", flush=True)
    saida = T.SAIDA / f"triagem_maiores_{ano}.json"
    saida.parent.mkdir(parents=True, exist_ok=True)
    saida.write_text(json.dumps(resultados, indent=1, ensure_ascii=False), encoding="utf-8")

    aceitos = [r for r in resultados if r.get("aceito")]
    for r in aceitos:
        geo, area_ha, detectada_ha, cega = V.cicatriz(eventos[r["id"]], r)
        feicao = {"type": "Feature", "geometry": geo,
                  "properties": {"fonte": "sentinel-2", "antes": r["antes"], "depois": r["depois"], "limiar": V.LIMIAR, "validos": r["validos"], "areaHa": area_ha}}
        destino = PUBLICO / "cicatrizes" / f"{r['id']}.geojson"
        destino.write_text(json.dumps({"type": "FeatureCollection", "features": [feicao]}, separators=(",", ":")), encoding="utf-8")
        vitrine["eventos"].append({k: r[k] for k in ("id", "inicio", "fim", "ha", "passagens", "antes", "depois", "validos")})
        print(f"{r['id']}: cicatriz de {area_ha} ha (detectada {detectada_ha:.0f} ha; {100 * cega:.0f}% do perímetro sem imagem), {destino.stat().st_size // 1024} KB", flush=True)
    vitrine["eventos"].sort(key=lambda e: e["inicio"])
    # minificado, como todo .json de public/dados (src/peso.test.js confere)
    arquivo_da_vitrine.write_text(json.dumps(vitrine, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"\n{len(aceitos)} aceitos de {len(resultados)}: {' '.join(str(r['id']) for r in aceitos)}")


if __name__ == "__main__":
    main()
