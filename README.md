# API de dados climáticos e geográficos

API REST do trabalho N703. O IBGE fornece municípios e UFs. O Open-Meteo fornece a geocodificação e a previsão diária.

## Executar

Use Node.js. Na pasta do projeto, execute `npm start`. A API usa a porta 3000 e precisa de acesso à internet para consultar os provedores. O projeto usa apenas módulos nativos do Node.js.

| Rota | Resultado |
|---|---|
| `GET /api/v1/clima/Fortaleza` | Município, UF e previsão do dia no horário da cidade |
| `GET /api/v1/cidades/CE?limite=5` | Até cinco municípios em ordem alfabética |
| `GET /api/v1/health` | Estado da API e das integrações com HTTP 200 |

A busca usa o nome completo ou o início do nome, sem distinção de acentos e maiúsculas. Nomes completos têm prioridade. Em caso de empate, a API escolhe por ordem alfabética e depois pelo menor código IBGE. O parâmetro `limite` aceita inteiros de 1 a 100 e tem padrão 10.

As rotas de dados retornam HTTP 400 para entrada inválida, 404 para cidade ou UF ausente e 503 quando a consulta externa falha. O health check usa Fortaleza como consulta de referência e informa `degraded` se uma integração falhar.

## Testes

Execute `npm test`. Os testes exercitam o manipulador das rotas com serviços externos simulados. Para testar com os provedores reais, importe `docs/postman_collection.json` no Postman e rode a API.

## Uso de IA generativa

O ChatGPT auxiliou na interpretação da proposta e Contribuiu a versão inicial do código, dos testes, da documentação e da coleção Postman.
