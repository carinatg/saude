# saúde

App pessoal para planejar o cuidado com a saúde ao longo do ano: consultas, perguntas para o médico, exames, corpo, hábitos, sono e humor, plano alimentar, ciclo, medicamentos, vacinas e ficha de emergência.

Feito só com HTML, CSS e JavaScript, sem frameworks e sem instalar nada.

## Privacidade

Este repositório contém **apenas o código**. Os dados que você registra ficam guardados somente no navegador de cada aparelho (localStorage para textos e números, IndexedDB para PDFs e fotos). Nada é enviado para servidor.

## Como usar

- **No computador:** abra o `index.html` no navegador.
- **No celular:** abra o endereço do GitHub Pages e adicione à tela de início
  - iPhone (Safari): Compartilhar → "Adicionar à Tela de Início"
  - Android (Chrome): menu ⋮ → "Instalar app" ou "Adicionar à tela inicial"

Use sempre pelo ícone da tela de início: assim o app abre sem internet, e o iPhone não apaga os dados.

Cada aparelho guarda os próprios dados. Para levá-los de um aparelho para outro, use **Dados → Exportar** em um e **Importar** no outro (os anexos não vão junto).

## Arquivos

- `index.html`: estrutura e menu
- `style.css`: visual (efeito de vidro, cores, celular)
- `app.js`: lógica de todas as telas
- `manifest.webmanifest`, `service-worker.js` e `icons/`: instalação no celular e uso sem internet

Ao alterar o app, aumente `CACHE_VERSION` em `service-worker.js` para que os celulares baixem a versão nova.
