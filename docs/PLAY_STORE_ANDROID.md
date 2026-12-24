# Guia de Publicação na Google Play Store — Watchly (Android TWA / Bubblewrap)

Este guia descreve o passo a passo completo para empacotar o **Watchly** em um aplicativo Android (`.aab`) usando **Trusted Web Activity (TWA)** via **Bubblewrap** e publicá-lo na **Google Play Store**.

---

## 1. Pré-requisitos

- **Conta de Desenvolvedor Google Play:** taxa única de US\$ 25 em [play.google.com/console](https://play.google.com/console).
- **Domínio HTTPS no ar (Vercel):** já configurado com as rotas públicas obrigatórias:
  - `/manifest.json`
  - `/.well-known/assetlinks.json` (servida dinamicamente por `/api/well-known/assetlinks`)
  - `/privacidade` (Política de Privacidade)
  - `/termos` (Termos de Uso)
  - `/excluir-conta` (Exclusão permanente de conta e dados)
- **Node.js 18+**, **JDK 17** e **Android SDK** (o próprio Bubblewrap oferece baixar e configurar JDK/Android SDK automaticamente na primeira execução).
- **Variáveis de ambiente na Vercel:**
  - `SUPABASE_SERVICE_ROLE_KEY` *(obrigatória para exclusão automática de conta e Push em segundo plano)*
  - `NEXT_PUBLIC_CONTACT_EMAIL` *(seu e-mail de suporte exibido nas páginas legais)*
  - `ANDROID_PACKAGE_NAME` *(padrão: `app.watchly.twa`)*
  - `ANDROID_SHA256_FINGERPRINTS` *(preenchida no Passo 3 abaixo)*

---

## 2. Gerar o Projeto Android e o `.aab` com Bubblewrap

Crie uma pasta **fora** do repositório Next.js (ex.: `C:\Projetos\Watchly-Android`) e execute:

```powershell
mkdir C:\Projetos\Watchly-Android
cd C:\Projetos\Watchly-Android
npx @bubblewrap/cli init --manifest https://SEU-DOMINIO.vercel.app/manifest.json
```

Durante o assistente interativo:
- **Package ID:** `app.watchly.twa` (ou o valor que você definir em `ANDROID_PACKAGE_NAME`).
- **App Name / Launcher Name:** `Watchly`.
- **Keystore:** permita gerar um novo `android.keystore` e **guarde esse arquivo e as senhas em local seguro** (você precisará deles para futuras atualizações do `.aab`).

Depois de inicializar, gere o pacote para envio à Play Store:

```powershell
npx @bubblewrap/cli build
```

Isso criará o arquivo **`app-release-bundle.aab`** pronto para upload no Google Play Console.

---

## 3. Configurar o Digital Asset Links (`assetlinks.json`)

O `assetlinks.json` comprova ao Android que o domínio pertence a você, fazendo o app abrir **em tela cheia sem a barra de endereço do Chrome**.

1. Extraia o SHA-256 da sua keystore local:
   ```powershell
   keytool -list -v -keystore android.keystore -alias android
   ```
   Copie o valor **`SHA256`** (formato `AA:BB:CC:...`).
2. Após enviar o primeiro `.aab` para a Google Play Console, abra:
   **Configuração → Integridade do app → Assinatura de apps (App Signing)** e copie também o **SHA-256 da chave de assinatura do app (App signing key certificate)**.
3. Na **Vercel → Settings → Environment Variables**, adicione os dois valores separados por vírgula em `ANDROID_SHA256_FINGERPRINTS`:
   ```text
   AA:BB:CC:...,11:22:33:...
   ```
4. Faça redeploy na Vercel e confira abrindo:
   `https://SEU-DOMINIO.vercel.app/.well-known/assetlinks.json`

---

## 4. Checklist Obrigatório no Google Play Console

### Conteúdo do App
- **Política de Privacidade:** `https://SEU-DOMINIO.vercel.app/privacidade`
- **Exclusão de Conta:** `https://SEU-DOMINIO.vercel.app/excluir-conta`
- **Acesso ao app (para o revisor do Google):** crie uma conta de teste com séries/comentários preenchidos e informe e-mail + senha em *Acesso ao app*.
- **Classificação de conteúdo:** preencha o questionário marcando que o app possui **interação entre usuários / conteúdo gerado por usuários (comentários)** e **moderação (denunciar e bloquear)**.
- **Segurança dos dados (Data Safety):** declare coleta de:
  - *Informações pessoais:* endereço de e-mail (para conta/autenticação) e nome de usuário/perfil.
  - *Atividade no app:* histórico de episódios/filmes e comentários (UGC).
  - *IDs do dispositivo:* token de notificação Push (opcional).
  - Marque **dados criptografados em trânsito (HTTPS)** e **usuário pode solicitar exclusão de dados**.

### Assets Gráficos Obrigatórios
- **Ícone do app:** `512 × 512 px` PNG (pode usar `public/icon-512.png`).
- **Gráfico de recursos (Banner):** `1024 × 500 px` PNG/JPG.
- **Capturas de tela (Celular):** mínimo de 2 screenshots (ideal 4 a 6) das abas *Séries*, *Calendário*, *Explorar* e *Amigos*.

### Regra de Teste Fechado (Contas Pessoais Novas)
- Contas pessoais criadas após novembro de 2023 precisam manter um **Teste Fechado com no mínimo 12 testadores inscritos por 14 dias consecutivos** antes de liberar a publicação em **Produção**.
- Dica: convide amigos/familiares no link de teste fechado e peça para abrirem o app algumas vezes durante os 14 dias.

---

## 5. Como Atualizar o App Depois de Publicado

- Como o **Watchly** roda em **TWA**, **toda atualização de tela, recurso ou correção enviada via `git push` para a Vercel aparece automaticamente no app Android**, sem precisar gerar novo `.aab` nem passar por nova revisão da Play Store.
- Você só precisa subir um novo `.aab` se alterar o ícone nativo, nome do app, `package_name` ou permissões nativas.
