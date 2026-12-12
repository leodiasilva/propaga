// Endereço do serviço de envio do aviso (a pasta servico-envio/, publicada à
// parte pelo dono do projeto). Vazio: o envio direto fica desligado e a tela usa
// só os botões que abrem o WhatsApp e o e-mail da própria pessoa.
// Aqui entra só o endereço público do serviço, nunca chave nem endereço de servidor:
// o navegador de quem usa o site já vê esse endereço. As chaves ficam nos segredos
// do serviço. Ligado na demo em 12/12/2026 (ADR 0009).
export const URL_DO_SERVICO_DE_ENVIO = 'https://propaga-envio.servico-envio.workers.dev'
