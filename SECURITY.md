# Segurança

## Como avisar de uma falha

Não abra issue pública nem pull request com os detalhes. Use o relato privado de vulnerabilidade do GitHub:

1. Abra a aba **Security** do repositório.
2. Escolha **Report a vulnerability**.
3. Conte o que encontrou, como repetir e o que pode acontecer.

Atalho: <https://github.com/leodiasilva/propaga/security/advisories/new>

Só quem mantém o repositório lê o relato, e a resposta chega por ele mesmo. Não cole no relato a chave, a senha ou o dado pessoal que você encontrou: diga onde está.

## O que conta como falha aqui

- **Segredo no repositório.** Chave, senha, token, ou endereço e usuário de servidor em qualquer arquivo ou no histórico do git.
- **Abuso do serviço de envio.** Um jeito de mandar mensagem sem a linha de aviso de uso do Propaga, de passar do limite de pedidos ou do teto diário, ou de usar o serviço a partir de outro site.
- **Vazamento de dado de quem usa.** Telefone, e-mail ou localização do aparelho guardados, registrados ou enviados a quem não deveria receber.
- **Código de terceiros rodando na página.** Um texto vindo de uma fonte de dados que consiga rodar código no navegador de quem abre a demo.

Erro de projeção não é falha de segurança. O modelo tem limites conhecidos, descritos no [README](README.md#como-foi-conferido). Para esse caso, abra uma [issue](https://github.com/leodiasilva/propaga/issues/new/choose).

## O que o projeto já faz

- **Nenhuma chave no site.** A demo é um site estático: não usa variável de ambiente nem chave de API, e lê só fontes públicas.
- **Chaves só nos segredos do serviço de envio.** O envio direto do aviso passa por um serviço pequeno, publicado à parte (`servico-envio/`). As chaves ficam nos segredos desse serviço, fora do repositório e fora do site.
- **O serviço de envio tem travas.** Ele só atende pedidos vindos de uma lista de sites permitidos, limita os pedidos por IP, tem um teto de envios por dia e só aceita texto que traga a linha de aviso de uso do Propaga. As travas e o limite de cada uma estão em [servico-envio/LEIAME.md](servico-envio/LEIAME.md).
- **O destino do aviso não é guardado.** O telefone ou e-mail informado serve só para aquele envio. O site não o guarda no navegador, e o serviço não o grava nem registra. O provedor da mensagem recebe o destino e o texto para fazer a entrega e segue as regras dele.
- **A localização não é guardada.** O site só pede a localização quando a pessoa toca no botão, e não a guarda. Ela vira o ponto da simulação, como um clique no mapa: não vem para o Propaga, mas o navegador consulta as fontes públicas de dados (como a previsão do tempo) para esse ponto.
- **Arquivos de segredo ficam fora do git.** O `.gitignore` barra `.env` e `.dev.vars`. Os arquivos de exemplo (`.env.example` e `servico-envio/.dev.vars.example`) não levam valor real.

## Limites conhecidos

O endereço do serviço de envio é público, porque o navegador de quem usa o site precisa dele. As travas reduzem o abuso, mas nenhuma delas é autenticação: fora do navegador, a origem do pedido pode ser forjada, e quem copiar a linha de aviso consegue mandar outro texto junto. Se houver abuso, o serviço pode ser desligado, e a demo volta sozinha para os botões que abrem o WhatsApp e o e-mail da própria pessoa.

## Versão atendida

Só a versão publicada: o branch `main` e a [demo](https://leodiasilva.github.io/propaga/).
