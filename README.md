# Pokémon Combo Lab

Aplicação funcional em português para planejar equipes de seis Pokémon e ciclos direcionais de habilidades elementais. React + TypeScript + Vite + Tailwind CSS, sem backend ou autenticação da aplicação.

## Executar

Requer Node.js 22.12+ (validado com Node.js 24).

```powershell
cd 'D:\trabalho\sistema combo poke\pokemon-combo-lab'
npm ci
npm run dev
```

Abra o endereço Local informado pelo Vite. Para gerar a versão estática de produção:

```powershell
npm run build
```

Os arquivos ficam em `dist/` e podem ser servidos em qualquer hospedagem estática.

## Funcionalidades

- Seis espaços, pesquisa por nome ou número com debounce, imagens oficiais, sprites e seleção de variedades e formas cosméticas.
- TM AOE com tipo selecionável no próprio Pokémon do ciclo e na lateral, limitada aos tipos naturais do Pokémon ou forma. Charizard só pode usar Fogo ou Voador. Bloqueios separados de Pokémon e habilidade.
- Botões de trocar e remover em cada Pokémon das visualizações circular e linear.
- Clique na imagem ou no nome do Pokémon do ciclo para abrir formas normais, Mega e sua família evolutiva. O atalho “Formas / Evoluir” continua disponível no ciclo e na lateral. O painel permanece aberto para trocas rápidas. A TM AOE compatível é preservada; mudanças incompatíveis com uma TM bloqueada são impedidas.
- Busca fixa durante a rolagem: encontre um Pokémon e escolha qual das seis posições substituir, configure a TM AOE e confirme. Espaços vazios são priorizados, e bloqueios são preservados.
- Reordenação por drag and drop ou pelos botões de subir/descer de cada card.
- Botão “Organizar por sinergia” no painel do ciclo: testa todas as ordens e maximiza os combos ativos, mantendo os mesmos Pokémon, formas, TMs AOE e bloqueios. Em empate, prefere a maior sequência contínua e a ordem mais próxima da atual. Se não houver ciclo perfeito, aplica a melhor ordem possível e informa o limite alcançado. Também funciona com espaços vazios.
- Visualizações circular e linear, com as seis conexões, reações direcionais e indicadores em tempo real.
- Sugestões de tipos que continuam a sequência, com indicação dos que permitem um ciclo completo mantendo as demais habilidades, inclusive com reordenação.
- Pokémon sugeridos consultados por tipo natural na PokéAPI, com paginação e escolha manual livre.
- Busca exata de rotas mínimas com e sem Normal, confirmação antes de aplicar uma composição e aplicação individual de habilidades.
- Preenchimento de espaços vazios com Pokémon reais, sem repetir os já escolhidos na aplicação automática.
- Persistência no localStorage, compartilhamento da composição por URL e validação dos dados importados.
- Catálogo pesquisável das reações e guia de uso.
- Tratamento de falhas de rede, timeout, cache em memória e compartilhamento de requisições simultâneas. Falhas transitórias têm uma nova tentativa automática; recomendações preservam resultados válidos quando um Pokémon falha e reutilizam páginas já carregadas ao alternar os tipos de TM.

## Organização

```text
src/
  components/       Interface, montador, visualizações, busca e diálogos
  domain/
    elements.ts     Fonte única tipada das regras e nomes de reações
    solver.ts       Grafo, análise, sugestões e otimização exata
    solver.worker.ts Busca em Web Worker para preservar a resposta da interface
    solver.test.ts  Testes das regras e do algoritmo
    types.ts        Modelos compartilhados
  hooks/            Ciclo de vida da análise assíncrona
  services/         Integração com PokéAPI e cache
  utils/            Equipe inicial, validação, persistência e links
scripts/
  verify-browser.mjs  Verificação funcional com Chrome e Playwright
```

## Algoritmo e significado de “mínimo”

A matriz contém 51 reações elementais e 34 transições especiais de Normal, totalizando **85 arestas dirigidas**. Não há arestas de um tipo para ele mesmo, inclusive Normal → Normal. Normal → outro tipo é Echo; outro tipo → Normal é Reverb.

O algoritmo usa backtracking com orçamento crescente de alterações, poda por limite inferior e memoização de estados sem solução. Ele esgota os orçamentos menores antes de retornar rotas; limitar a exibição a cinco opções por modo não antecipa o término da busca pela solução ótima. O sexto elemento é sempre validado contra o primeiro.

O mínimo exibido conta **habilidades previamente definidas que precisam mudar**, mantendo os Pokémon atuais. Reordenar a equipe ou preencher habilidades vazias não conta como alteração. Os tipos naturais de cada Pokémon limitam os domínios da busca, junto com os bloqueios de habilidade. Quando não existe ciclo com esses Pokémon, o planejador informa a impossibilidade; é possível substituí-los usando a pesquisa ou recomendações. Uma TM AOE bloqueada impede substituir o Pokémon por outro que não possua o tipo equipado.

Equipes antigas salvas ou compartilhadas com TMs de tipos não naturais são migradas ao carregar: a TM passa ao primeiro tipo natural, e apenas seu bloqueio incompatível é removido. Os Pokémon e os demais bloqueios são mantidos.

A busca fixa o primeiro integrante como âncora para eliminar rotações equivalentes. Uma assinatura canônica elimina outras duplicatas visuais; o ciclo invertido não é considerado automaticamente equivalente. A opção “Com Normal” exige ao menos um Normal; “Sem Normal” exclui esse tipo.

O caso Fada + Elétrico + Terra + Pedra + Água não admite solução preservando essas cinco habilidades e adicionando somente uma sexta. O teste verifica essa impossibilidade e uma solução com uma mudança mínima.

## Verificação

```powershell
npm test
npm run build
```

Os testes unitários verificam todos os 324 pares possíveis de tipos, a contagem de 85 transições, os nomes das reações, Normal, incompatibilidades, o exemplo oficial, lacunas, sugestões, bloqueios, rotações e otimização mínima.

Para os fluxos no navegador, deixe `npm run dev` em execução e, em outro terminal, execute:

```powershell
npm run test:e2e
node scripts/verify-editing.mjs
```

Esse script usa o Google Chrome instalado e a PokéAPI real. Para outro servidor, defina `TEST_BASE_URL`. Ele verifica montagem, bloqueios, otimização, confirmação, compartilhamento, persistência, drag and drop, busca, formas, preenchimento automático, catálogo, visualização linear, cinco tamanhos de tela e falha de rede. Não precisa baixar um navegador adicional.

## Dados e limites

Dados de Pokémon: [PokéAPI v2](https://pokeapi.co/docs/v2/). A equipe inicial é um exemplo conhecido com imagens do repositório oficial de sprites da PokéAPI. Todas as buscas, recomendações e formas consultam a API pública. O grafo de combos é local e continua funcionando quando a API está indisponível; buscar novos Pokémon exige rede.

A PokéAPI informa tipos naturais e formas, que definem quais tipos de TM AOE cada Pokémon pode equipar. As reações continuam sendo regras locais. O indicador 6/6 mede compatibilidade teórica: cooldowns, duração das marcas e restrições específicas de combate não foram fornecidos e não são simulados.

A equipe é salva neste navegador; limpar os dados do navegador remove esse salvamento. O link compartilhado contém uma cópia da equipe e dos bloqueios, sem depender de servidor. O tamanho do link é de alguns kilobytes.

Pokémon e nomes relacionados pertencem aos respectivos titulares. Este é um projeto de fã sem afiliação à Nintendo, Game Freak ou The Pokémon Company.
