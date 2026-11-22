"""Utilidades do produto de fogo do GOES-East (ABI L2 FDC) para Roraima.

A grade fixa do ABI é a mesma para o GOES-16 e o GOES-19 na posição leste
(longitude de projeção -75°): ângulos de varredura x e y, em radianos.
Fórmulas da projeção: GOES-R Product Definition and User's Guide (PUG), vol. 3,
seção 4.2.8.
"""

import numpy as np

# 07/04/2025 00:00 UTC: o GOES-19 assume como GOES-East no lugar do GOES-16
TROCA_GOES19 = 1743984000

# recorte do disco inteiro (linhas, colunas) que cobre Roraima com cerca de
# 50 km de margem: lat de -2,1 a 5,9, lon de -65,5 a -58,3
JANELA = (2385, 2835, 3225, 3630)

# códigos da máscara do FDC (atributo flag_meanings do arquivo)
FOGO = (10, 11, 12, 13, 14, 30, 31, 32, 33, 34)  # sem os de baixa probabilidade
FOGO_BAIXA = (15, 35)
LIMPO = 100  # processado, sem fogo
NUVEM_MIN, NUVEM_MAX = 200, 245


def latlon_da_grade(x, y, projecao):
    """Latitude e longitude (graus) do centro de cada pixel de uma grade x × y."""
    H = projecao["perspective_point_height"] + projecao["semi_major_axis"]
    req = projecao["semi_major_axis"]
    rpol = projecao["semi_minor_axis"]
    lon0 = np.radians(projecao["longitude_of_projection_origin"])
    xx, yy = np.meshgrid(x, y)
    a = np.sin(xx) ** 2 + np.cos(xx) ** 2 * (np.cos(yy) ** 2 + (req**2 / rpol**2) * np.sin(yy) ** 2)
    b = -2 * H * np.cos(xx) * np.cos(yy)
    c = H**2 - req**2
    rs = (-b - np.sqrt(b**2 - 4 * a * c)) / (2 * a)
    sx = rs * np.cos(xx) * np.cos(yy)
    sy = -rs * np.sin(xx)
    sz = rs * np.cos(xx) * np.sin(yy)
    lat = np.degrees(np.arctan((req**2 / rpol**2) * sz / np.sqrt((H - sx) ** 2 + sy**2)))
    lon = np.degrees(lon0 - np.arctan(sy / (H - sx)))
    return lat, lon
