# Configuração do Firebase (passo a passo)

Roteiro para deixar o Rodei funcionando. Faça na ordem. Tempo estimado: 30 a 45 minutos.

## 1. Criar o projeto

1. Acesse <https://console.firebase.google.com> e clique em **Criar projeto**.
2. Nome: `rodei` (o ID gerado, por exemplo `rodei-1a2b3`, será usado abaixo).
3. Google Analytics: pode desativar.

## 2. Ativar o plano Blaze (pague conforme o uso)

Cloud Functions agendadas (lembretes) e, desde 2024, o bucket do Cloud Storage
exigem o plano Blaze. Para uma usuária, o uso fica dentro da cota gratuita.

1. No menu inferior esquerdo, **Fazer upgrade** > **Blaze** e vincule uma conta de faturamento.
2. Crie um **alerta de orçamento** (ex.: R$ 10/mês) em Google Cloud Console > Faturamento > Orçamentos e alertas.
   O alerta avisa por e-mail; ele não bloqueia gastos.

## 3. Registrar o app da Web

1. Visão geral do projeto > ícone **</>** (Web). Apelido: `Rodei PWA`. Não marque o Firebase Hosting.
2. Copie o objeto `firebaseConfig` mostrado e cole os valores em [`js/firebase/config.js`](../js/firebase/config.js).
3. Em [`.firebaserc`](../.firebaserc), troque `COLE_AQUI_O_ID_DO_PROJETO` pelo ID do projeto.

Esses valores não são secretos: quem protege os dados são as regras de segurança.

## 4. Authentication (login)

1. **Build > Authentication > Começar**.
2. Aba **Método de login**: ative **E-mail/senha**.
3. Aba **Usuários > Adicionar usuário**: crie a conta da cliente (e-mail e uma senha provisória).
   Ela pode trocar depois pelo "Esqueci a senha".
4. Aba **Configurações > Domínios autorizados**: adicione `antonioava.github.io`.

## 5. Firestore (banco de dados)

1. **Build > Firestore Database > Criar banco de dados**.
2. Local: sugestão `southamerica-east1 (São Paulo)`. **Não dá para mudar depois.**
3. Comece no **modo de produção** (tudo bloqueado). As regras do repositório são publicadas no passo 9.

## 6. Storage (fotos dos cupons)

1. **Build > Storage > Começar**.
2. Local: **`us-central1`** (região sem custo de armazenamento até a cota gratuita).
3. Modo de produção. As regras do repositório são publicadas no passo 9.

## 7. Cloud Messaging (lembretes)

1. Configurações do projeto (engrenagem) > aba **Cloud Messaging**.
2. Em **Configuração da Web > Certificados push da Web**, clique em **Gerar par de chaves**.
3. Copie a chave e cole em `vapidKey` em [`js/firebase/config.js`](../js/firebase/config.js).

## 8. Instalar a Firebase CLI (no seu computador)

Precisa do Node.js 22 ou mais novo.

```bash
npm install -g firebase-tools
firebase login
cd rodeiapp          # pasta do repositório
```

## 9. Publicar regras, índices e Cloud Functions

```bash
firebase deploy --only firestore:rules,firestore:indexes,storage

cd functions
npm install
cd ..
firebase deploy --only functions
```

Na primeira publicação das Functions o Firebase pode pedir para ativar APIs
(Cloud Scheduler, Cloud Build, Artifact Registry). Aceite.

## 10. Liberar a assinatura da cliente (`pagoAte`)

1. Peça para a cliente entrar no app uma vez. Isso cria o documento `users/{uid}`.
2. Em **Authentication > Usuários**, copie o **UID** dela.
3. Em **Firestore > users > {UID}**, adicione o campo:
   - nome: `pagoAte`
   - tipo: **timestamp**
   - valor: dia do vencimento às **00:00** (horário de Brasília).

Regra aplicada: depois de `pagoAte` ela tem 5 dias de folga. Passado isso, não registra
viagens nem abastecimentos novos, mas continua vendo e baixando os relatórios antigos.
A cada pagamento via Pix, atualize a data. O app não consegue alterar esse campo.

## 11. Publicar o app no GitHub Pages

1. No GitHub: **Settings > Pages**.
2. Source: **Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. O app fica em `https://antonioava.github.io/rodeiapp/`.

Opcional, mais segurança: no Google Cloud Console > APIs e serviços > Credenciais, restrinja a
chave de API do navegador a referenciadores `https://antonioava.github.io/*`.

## 12. Instalar no iPhone da cliente

1. Abra `https://antonioava.github.io/rodeiapp/` no **Safari**.
2. Botão **Compartilhar > Adicionar à Tela de Início**.
3. Abra o Rodei **pelo ícone** da Tela de Início e faça login.
4. Em **Ajustes > Ativar lembretes**, toque e permita as notificações.

Sem o passo 2 as notificações não funcionam no iPhone (exige iOS 16.4 ou mais novo).

## Testar localmente (opcional)

```bash
npx serve .          # ou: python3 -m http.server 8000
firebase emulators:start
```
