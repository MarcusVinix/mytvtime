# Roadmap de Monetização — Watchly

Este documento descreve a estratégia de monetização em fases do **Watchly**, garantindo crescimento rápido na **Fase Inicial** e conformidade total com a **Google Play Payments Policy** e os **termos de uso da API do TMDB**.

---

## Fase Inicial (Atual — 0 a 1.000 usuários)

**Objetivo:** crescer organicamente e publicar na Google Play Store sem atrito.

- **App 100% gratuito:** `NEXT_PUBLIC_PRO_ENFORCED=false` (padrão). Nenhum recurso fica bloqueado.
- **Estrutura pronta no banco:** a tabela `public.user_subscriptions` já está criada no Supabase com **RLS somente leitura** (`SELECT` apenas do próprio usuário; nenhum usuário pode se auto-promover para `pro`).
- **Apoio opcional da comunidade (apenas Web):** para exibir o card discreto **Apoie o Watchly** no Perfil, basta preencher na Vercel:
  - `NEXT_PUBLIC_SUPPORT_URL` (ex.: link do Ko-fi ou Apoia.se)
  - `NEXT_PUBLIC_PIX_KEY` (sua chave Pix)
  - `NEXT_PUBLIC_HIDE_SUPPORT_IN_APP=true` *(padrão — oculta automaticamente dentro do app Android TWA para evitar rejeição na Play Store)*.
  - Se `NEXT_PUBLIC_SUPPORT_URL` e `NEXT_PUBLIC_PIX_KEY` ficarem vazios, o card não é exibido.

---

## Fase 2 — Tração (1.000+ usuários ativos)

**Antes de ativar qualquer cobrança, afiliado ou anúncio:**

1. **Licença Comercial do TMDB (Obrigatório):** o tier gratuito da API do TMDB é apenas **não comercial**. Solicite a licença comercial antes de gerar receita.
2. **Atualizar `/privacidade` e Data Safety no Google Play Console:** declarar coleta de dados de pagamento/assinatura (se aplicável).
3. **Ativar cobrança *Watchly Pro*:**
   - **Na Web (fora da Play Store):** integrar **Stripe** ou **Mercado Pago / Pix** com webhook server-side que valida a assinatura do provedor e atualiza `public.user_subscriptions` usando `SUPABASE_SERVICE_ROLE_KEY`.
   - **No Android (Google Play Store):** integrar **Google Play Billing** (no TWA via *Digital Goods API + Payment Request API*; comissão reduzida de 15% até US\$ 1M/ano).
   - **Ativar enforcement:** definir `NEXT_PUBLIC_PRO_ENFORCED=true` na Vercel.
4. **Limites já definidos em `src/lib/plans.ts`:**
   - **Free:** até 3 listas personalizadas, anúncios discretos, sem *Wrapped*.
   - **Pro:** listas ilimitadas, sem anúncios, selo `PRO` no perfil e *Watchly Wrapped* anual.

---

## Fase 3 — Escala (10.000+ usuários ativos)

- **Links de afiliado no *"Onde assistir"*:** converter provedores elegíveis (ex.: Amazon Associates / Apple Services) em links comissionados.
- **Watchly Wrapped:** resumo anual visual compartilhável para Stories/redes sociais (alavanca viral e benefício *Pro*).
- **Anúncios discretos apenas no plano gratuito:** Google AdSense (na Web) ou Google AdMob (caso migre para Capacitor / React Native).
