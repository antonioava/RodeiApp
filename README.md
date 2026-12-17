# Rodei

PWA de controle de quilometragem e reembolso de combustível. HTML, CSS e JavaScript puro
(sem framework e sem build), hospedado no GitHub Pages, com Firebase (Auth, Firestore,
Storage, Cloud Functions e Cloud Messaging).

**Configuração:** siga [docs/configuracao-firebase.md](docs/configuracao-firebase.md).

## Estrutura

```
rodeiapp/
├── index.html                 # casca do app (telas renderizadas por JS)
├── manifest.webmanifest       # PWA: nome, ícones, cores
├── sw.js                      # service worker: cache offline + notificações
├── .nojekyll                  # GitHub Pages serve os arquivos como estão
├── assets/icons/              # ícones provisórios (trocar pelos definitivos)
├── css/
│   ├── tokens.css             # cores, fonte, tamanhos (verde #0D5A46 + âmbar)
│   ├── base.css
│   └── components.css         # botões, cards, campos, tabbar
├── js/
│   ├── app.js                 # entrada: login, perfil, rotas
│   ├── router.js              # rotas por hash (#/inicio, #/viagem...)
│   ├── firebase/              # config.js (preencher), init.js, auth.js
│   ├── data/
│   │   ├── db.js              # leituras e gravações no Firestore (offline pelo SDK)
│   │   └── fotos.js           # fila offline de fotos + envio ao Storage
│   ├── lib/
│   │   ├── calc.js            # km, litros, custo, consumo médio, resumo do mês
│   │   ├── datas.js           # datas AAAA-MM-DD, entrega, dias úteis, semana
│   │   ├── formato.js         # R$, km, litros, leitura de números com vírgula
│   │   └── imagem.js          # reduz fotos para ~200 KB
│   ├── components/            # calendário compacto, botões de favoritos
│   ├── screens/               # uma tela por arquivo
│   ├── reports/               # PDF e planilha .xlsx
│   └── notifications/push.js  # ativação dos lembretes (FCM)
├── functions/                 # Cloud Function agendada dos lembretes
├── firebase.json, .firebaserc
├── firestore.rules            # acesso só aos próprios dados + bloqueio por pagoAte
├── firestore.indexes.json
├── storage.rules              # fotos só da própria usuária, até 1 MB
└── docs/configuracao-firebase.md
```

## Logomarca

O ícone do Rodei é um "R" desenhado como rota: o ponto de partida embaixo e a perna em âmbar seguindo a estrada.

- `assets/logo/rodei-icone.svg`: original em vetor (também usado como `favicon.svg`)
- `assets/logo/rodei-icone-1024.png`: versão em alta resolução
- `assets/icons/`: ícones do PWA (192, 512, maskable), do iPhone (`apple-touch-icon.png`) e favicon PNG

## Dados (Firestore)

| Caminho | Campos |
|---|---|
| `users/{uid}` | nome, carro {modelo, placa}, kmlPadrao, precoPadrao, tituloRelatorio, diaEntrega, enviarPara, lembretes, favoritos[], viagemEmAndamento, pagoAte, fcmTokens[] |
| `users/{uid}/viagens/{id}` | data (AAAA-MM-DD), de, para, kmIni, kmFim, km, kmPessoal, precoLitro, custoComb, estacionamento, fotoEstacionamento |
| `users/{uid}/abastecimentos/{id}` | data, kmPainel, litros, precoLitro, valor, combustivel, fotoCupom |

Fotos no Storage: `users/{uid}/viagens/{id}.jpg` e `users/{uid}/abastecimentos/{id}.jpg`.

## Etapas

1. **Estrutura, Firebase, regras, lembretes e cálculos** (esta etapa)
2. Nova viagem, chegada e viagem de outro dia (com calendário compacto)
3. Início (valor a receber, troféu de dias, aviso de entrega)
4. Abastecimento e consumo médio
5. Relatório mensal, PDF, planilha e botão Enviar
6. Ajustes e ativação dos lembretes
7. Visual final a partir da demonstração em HTML

## Rodar localmente

Sirva a pasta com qualquer servidor estático (`npx serve .` ou `python3 -m http.server`)
e abra no navegador. Módulos ES não funcionam abrindo o `index.html` direto do disco.
