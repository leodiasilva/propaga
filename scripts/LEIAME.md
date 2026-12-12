# Scripts

Estes scripts preparam os dados da demo, ajustam e conferem o motor, e conferem o site publicado.

**A demo não precisa deles para rodar.** Os dados prontos estão em `public/dados/`.

Os scripts em Node são os arquivos `.mjs`. Os scripts em Python pedem as bibliotecas de [requirements.txt](requirements.txt). Cada script começa com um comentário que diz o que ele faz.

## Nesta pasta

| Arquivo | O que faz |
|---|---|
| `baixar_*.py` | Baixam os dados das fontes públicas para pastas de trabalho, que ficam fora do git |
| `preparar_*.py` | Preparam os arquivos que a demo e a calibração leem: grade de combustível, relevo, território, infraestrutura, queimadas e derrubada datadas, e a camada de Risco de Fogo |
| `compactar_visao.mjs` | Regrava a imagem do uso do solo (`visao.png`) com paleta, sem mudar nenhum pixel, para a página abrir com menos bytes. Roda depois do `preparar_combustivel.py` |
| `requirements.txt` | Bibliotecas dos scripts em Python |

## Subpastas

| Pasta | O que tem |
|---|---|
| [calibracao/](calibracao/LEIAME.md) | Monta os casos reais, mede o erro do avanço e ajusta o motor. Tem um inventário próprio |
| `acompanhamento/` | Grava a cada hora a projeção dos fogos ativos e confere depois com as detecções de fogo que vieram |
| `censipam/` | Guarda o retrato de reserva dos fogos de agora e estuda as imagens Sentinel-2 e as detecções do Painel do Fogo |
| `reconstituicao/` | Monta o catálogo, a vitrine e os pacotes do modo Incêndios passados, e mede a reconstituição |
| `reproducao/` | Refaz os números publicados da validação a partir das tabelas de [docs/reproducao/](../docs/reproducao/LEIAME.md) |
| `goes/` | Baixa e resume o produto de fogo do satélite GOES-East nos casos longos da calibração |
| `gpu/` | Cópia do motor em PyTorch, para pesquisa, com um teste de paridade contra o motor do navegador ([pesquisa](../docs/pesquisa/motor-gpu.md)) |
| `gee/` | Script para o Google Earth Engine que exporta as cicatrizes mensais de fogo do MapBiomas |
| `site/` | Confere se o site publicado pode ser lido por um rastreador: `npm run conferir:rastreio` |

## Testes

Os arquivos `*.test.mjs` rodam junto com `npm test`, sem rede.

## Onde ler mais

- [docs/dados/fontes.md](../docs/dados/fontes.md): as fontes de dados, com licença e atribuição
- [docs/pesquisa/calibracao.md](../docs/pesquisa/calibracao.md): como o motor foi ajustado e testado
- [docs/arquitetura.md](../docs/arquitetura.md): o que cada arquivo faz
