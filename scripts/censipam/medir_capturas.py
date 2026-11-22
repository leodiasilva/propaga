"""Mede, nas capturas guardadas do Sentinel-2, em quais eventos a cicatriz se separa do entorno.

Lê os GeoTIFF que `capturar_sentinel2.py` guardou (composição B11, B8A e B4 do
Painel do Fogo, 20 m) e o perímetro de cada evento, e conta a parte dos pixels
com cor de queimado dentro e fora do perímetro. "Cicatriz que se separa" é o
evento com mais de 5% do perímetro queimado e pelo menos o dobro da frequência
de fora. As imagens de antes do início do fogo servem de controle: nelas a
contagem tem de dar zero.

A cor é a de uma imagem de 8 bits já realçada: serve para triagem e para
escolher candidatos, e não substitui olhar a imagem.

Entrada:  dados/brutos/sentinel2_painel/<id>/<passagem>/{swir.tif,captura.json}
Saída:    dados/trabalho/sentinel2_painel/cicatriz_nas_capturas.json (fora do git)

Uso:  python scripts/censipam/medir_capturas.py
Precisa de numpy e rasterio.
"""

import json
from pathlib import Path

import numpy as np
import rasterio
from rasterio.features import rasterize

RAIZ = Path(__file__).resolve().parent.parent.parent
CAPTURAS = RAIZ / "dados" / "brutos" / "sentinel2_painel"
SAIDA = RAIZ / "dados" / "trabalho" / "sentinel2_painel" / "cicatriz_nas_capturas.json"
HA_POR_PIXEL = 0.04  # pixel de 20 m

FAIXAS = [
    ("antes do início (controle)", lambda l: l["dias_apos_inicio"] <= 0),
    ("durante o fogo (até 12 h depois da última detecção)", lambda l: l["dias_apos_inicio"] > 0 and l["dias_apos_fim"] <= 0.5),
    ("0,5 a 2 dias depois", lambda l: 0.5 < l["dias_apos_fim"] <= 2),
    ("2 a 5 dias depois", lambda l: 2 < l["dias_apos_fim"] <= 5),
    ("5 a 8 dias depois", lambda l: 5 < l["dias_apos_fim"] <= 8),
    ("8 a 11 dias depois", lambda l: 8 < l["dias_apos_fim"] <= 11),
    ("mais de 11 dias depois", lambda l: l["dias_apos_fim"] > 11),
]


def medir(pasta):
    captura = json.loads((pasta / "captura.json").read_text(encoding="utf-8"))
    perimetro = json.loads((pasta.parent / "perimetro.geojson").read_text(encoding="utf-8"))["geometry"]
    with rasterio.open(pasta / "swir.tif") as tif:
        r, g, b = tif.read().astype(np.float32)
        dentro = rasterize([(perimetro, 1)], out_shape=(tif.height, tif.width), transform=tif.transform, dtype="uint8").astype(bool)
    sem_imagem = (r + g + b) == 0
    nuvem = np.minimum(np.minimum(r, g), b) > 200  # clara nas três bandas
    valido = ~sem_imagem & ~nuvem
    # os mesmos limiares de sentinel2_painel.py, tirados do evento 7223179
    fogo = (r > 200) & (r - g > 60)
    queimado = valido & ~fogo & ((g - r) / np.maximum(g + r, 1) < 0.03) & (r + g + b < 400)
    validos_dentro, validos_fora = (valido & dentro).sum(), (valido & ~dentro).sum()
    if validos_dentro < 50 or validos_fora < 50:
        return None
    q_dentro = float((queimado & dentro).sum() / validos_dentro)
    q_fora = float((queimado & ~dentro).sum() / validos_fora)
    nuvem_dentro = float((nuvem & dentro).sum() / max(dentro.sum(), 1))
    return {
        "id": captura["id_evento"], "passagem_utc": captura["dt_passagem_utc"], "area_ha": captura["area_ha"],
        "inicio": captura["inicio"], "fim": captura["fim"],
        "dias_apos_inicio": captura["dias_da_imagem_apos_inicio"], "dias_apos_fim": captura["dias_da_imagem_apos_fim"],
        "nuvem_no_perimetro": round(nuvem_dentro, 3),
        "queimado_dentro": round(q_dentro, 3), "queimado_fora": round(q_fora, 3),
        "queimado_dentro_ha": round(float((queimado & dentro).sum()) * HA_POR_PIXEL, 1),
        "frente_acesa_pixels": int((fogo & valido & dentro).sum()),
        "limpo": nuvem_dentro < 0.2,
        "separa": nuvem_dentro < 0.2 and q_dentro > 0.05 and q_dentro > 2 * q_fora,
    }


def main():
    linhas = [m for m in (medir(p.parent) for p in sorted(CAPTURAS.glob("*/*/captura.json"))) if m]
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    SAIDA.write_text(json.dumps(linhas, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(linhas)} capturas medidas")
    for nome, teste in FAIXAS:
        limpos = [l for l in linhas if teste(l) and l["limpo"]]
        separa = sum(1 for l in limpos if l["separa"])
        parte = f"{100 * separa / len(limpos):.0f}%" if limpos else "-"
        print(f"  {nome}: {len(limpos)} sem nuvem; cicatriz que se separa em {separa} ({parte})")
    finais = sorted((l for l in linhas if l["separa"] and l["dias_apos_fim"] > 0.5), key=lambda l: -l["queimado_dentro_ha"])
    print(f"\nCandidatos com imagem depois do fim do fogo: {len(finais)}. Os 15 de maior área queimada:")
    for l in finais[:15]:
        print(f"  {l['id']}: {l['area_ha']:.0f} ha de perímetro, {l['queimado_dentro_ha']:.0f} ha queimados "
              f"({100 * l['queimado_dentro']:.0f}% dentro, {100 * l['queimado_fora']:.0f}% fora), "
              f"imagem {l['dias_apos_fim']:.1f} dia(s) depois do fim")


if __name__ == "__main__":
    main()
