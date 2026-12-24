# MixFy · Frontend V2

O MixFy monta e organiza playlists para o Spotify. A V2 abre em **modo demonstrativo**. O pacote contém o frontend e testes locais. O servidor Python, o serviço de IA e o acesso ao Spotify ainda dependem de implementação externa.

## Executar

Extraia o ZIP e abra um terminal na pasta que contém este README. Com Python 3, execute

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

No Windows também é possível usar `py -3` no lugar de `python3`. Acesse http://127.0.0.1:8000/ e pressione Ctrl+C no terminal para encerrar. Não é preciso compilar ou instalar pacotes. É possível abrir dist/index.html diretamente para conhecer as telas, mas o armazenamento local pode variar com URLs file://.

## Mudanças desde a V1

- Preservamos a logo original, as artes, o tema preto e roxo, o menu recolhível e a estrutura de arquivos estáticos. Removemos o player, seus controles, a importação local, a área Premium e o código relacionado.
- O menu agora reúne Início, Explorar, Mix Manual, Mix Inteligente, Limpar Duplicatas e Minhas Playlists. A busca global encontra músicas, artistas e listas.
- O Mix Manual permite definir quantidades por artista e filtrar por álbuns, EPs, singles e faixas. Marcar faixas restringe o conjunto usado no sorteio. Desmarcar todas as faixas volta a incluir todos os títulos dos tipos habilitados.
- O Mix Inteligente recebe um pedido, artistas opcionais, clima, preferência e total. Na demonstração, somente os artistas e a quantidade influenciam o sorteio. O texto e as preferências serão processados pelo servidor.
- A prévia permite renomear, adicionar, remover, reordenar e gerar uma nova combinação. Gerar novamente substitui as edições de faixas na prévia. As alterações só persistem ao salvar. Os destaques abrem como cópias.
- A limpeza identifica IDs repetidos, indica as posições, mantém a primeira ocorrência e exige confirmação. Atua na biblioteca do MixFy. Gravações diferentes com o mesmo nome permanecem separadas.
- A interface informa carregamento, sucesso, erro e disponibilidade parcial. A lista parcial pode ser salva ou ajustada.

## Experimentar

1. Em Mix Manual, escolha dois artistas. Peça 11 faixas de um e 3 do outro. O exemplo oferece nove por artista e exibe um aviso de insuficiência. Ajuste os filtros e gere novamente.
2. Mude o nome, altere a ordem, remova uma faixa e salve. Reabra em Minhas Playlists.
3. Em Limpar Duplicatas, analise **Trap da semana**. Na amostra inicial, as posições 4, 6 e 8 são cópias. Remover as três deixa cinco faixas.
4. Em Mix Inteligente, digite um pedido e gere uma amostra. Conectar Spotify apenas explica a indisponibilidade. Salvar no Spotify e Abrir no Spotify ficam desativados na demonstração.

Os nomes, lançamentos e associações do catálogo são ilustrativos. A chave local é `mixfy:v2:playlists`. Na primeira utilização, listas compatíveis da V1 em `mixfy:mixes` são lidas na mesma origem e permanecem intactas. A prévia em edição é temporária. Nenhum arquivo musical, credencial ou token é necessário.

## Arquivos

- `dist/index.html` contém a estrutura, a configuração de modo e as referências aos scripts.
- `dist/style.css` define a identidade visual e a adaptação a telas menores.
- `dist/app.js` controla navegação, formulários, prévia e mensagens.
- `dist/api.js` centraliza as chamadas HTTP e o adaptador demonstrativo.
- `dist/assets/` contém os dois arquivos de imagem da V1. A arte de referência é usada em recortes CSS.
- `tests/api.test.cjs` valida o adaptador sem rede. Para executar, use `node tests/api.test.cjs` com Node.js 20 ou superior. Node é opcional para usar o frontend.

## Contrato proposto para a API Python

Sirva o frontend e a API na mesma origem, com prefixo `/api/v1`. Somente depois de disponibilizar o backend, altere `<meta name="mixfy-mode" content="demo">` para `content="api"` em index.html. O servidor estático acima não implementa as rotas. Em modo API, falhas são exibidas sem recorrer aos dados de exemplo.

Envie JSON nos POSTs e retorne JSON nas respostas, exceto no redirecionamento de autorização. Use IDs de texto estáveis. O servidor deve validar a sessão, a propriedade das listas, os dados, as posições e a proteção contra CSRF. Mantenha OAuth, segredos, tokens e interpretação de linguagem natural no servidor. Use cookie de sessão HttpOnly, Secure em HTTPS e SameSite apropriado ao fluxo.

| Método e caminho relativo | Entrada | Resposta |
| --- | --- | --- |
| GET /workspace | Sessão | Objeto com artists, featured, playlists e connected booleano |
| POST /mixes/manual | type, count e artists conforme exemplo | tracks com IDs ordenados e shortages com mensagens de insuficiência |
| POST /mixes/smart | type, prompt, mood, preference, count e artists | Mesmo formato do manual |
| POST /playlists/save | Playlist, sem id ao criar | Playlist completa com id |
| POST /playlists/delete | id | {"deleted":true} |
| POST /duplicates/scan | id e tracks atuais | {"positions":[3,5,7]} com índices a partir de zero |
| POST /duplicates/remove | id, tracks e positions selecionadas | Playlist atualizada. Rejeite listas alteradas durante a análise |
| GET /spotify/connect | Navegação do navegador | Inicia autorização, valida o retorno e redireciona ao MixFy |
| POST /spotify/playlists | Playlist revisada | spotifyUrl com o endereço HTTPS da playlist criada em open.spotify.com/playlist/ID |

Exemplos de objetos do catálogo e dos dois pedidos

```json
{
  "artist": {"id":"a0","name":"Matuê","genre":"Trap","tracks":[{"id":"t0-0","artistId":"a0","artist":"Matuê","title":"Máquina do Tempo","release":"Álbum","collection":"Álbum exemplo"}]},
  "playlist": {"id":"m1","title":"Meu mix","art":0,"artists":["a0"],"tracks":["t0-0"]},
  "manual":{"type":"manual","count":1,"artists":[{"id":"a0","count":1,"releases":["Álbum","EP","Single"],"trackIds":["t0-0"]}]},
  "smart":{"type":"smart","prompt":"Para uma viagem à noite","mood":"Relaxante","preference":"Descobertas","count":15,"artists":[{"id":"a0"}]}
}
```

Inclua em artists todas as faixas referenciadas por featured, playlists e resultados da geração. Cada playlist usa art de 0 a 4. As rotas de geração podem devolver uma lista parcial e mensagens em shortages. Para erros, use códigos HTTP 4xx ou 5xx com um campo message seguro para exibição. O cliente aguarda até 15 segundos por solicitação. A integração com um servidor real precisa ser validada quando estiver disponível.
