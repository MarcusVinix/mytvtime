import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";

export const metadata = {
  title: "Política de Privacidade — Watchly",
};

export default function PrivacidadePage() {
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "contato@watchly.app";

  return (
    <div className="min-h-screen bg-[#0E0F12] px-4 py-10 text-[#F5F6F8]">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="flex items-center justify-between">
          <Link
            href="/series"
            className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao Watchly
          </Link>
          <span className="text-xs text-zinc-500">Atualizado em dezembro de 2026</span>
        </div>

        <header className="rounded-3xl border border-[#232630] bg-[#16181D] p-6 sm:p-8">
          <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F5C518]/15 text-[#F5C518]">
            <Shield className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            Política de Privacidade
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Esta política explica como o <strong className="text-white">Watchly</strong> coleta,
            usa e protege seus dados, em conformidade com a LGPD (Lei nº 13.709/2018) e as
            diretrizes da Google Play Store.
          </p>
        </header>

        <div className="space-y-6 rounded-3xl border border-[#232630] bg-[#16181D] p-6 text-sm leading-relaxed text-zinc-300 sm:p-8">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">1. Quais dados coletamos</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-zinc-300">
              <li>
                <strong className="text-white">Dados de conta:</strong> e-mail e senha
                criptografada (hash) gerenciados pelo Supabase Auth. Seu e-mail{" "}
                <em>nunca</em> é exibido para outros usuários.
              </li>
              <li>
                <strong className="text-white">Perfil público:</strong> nome de exibição,
                @usuário, biografia opcional e cor do avatar escolhida por você.
              </li>
              <li>
                <strong className="text-white">Histórico de uso:</strong> séries, doramas,
                filmes, episódios marcados como assistidos, avaliações, reações, notas
                pessoais, favoritos e listas personalizadas.
              </li>
              <li>
                <strong className="text-white">Interações sociais e moderação:</strong>{" "}
                amizades, comentários, curtidas, denúncias de conteúdo e usuários bloqueados.
              </li>
              <li>
                <strong className="text-white">Notificações (opcional):</strong> caso você
                ative os alertas de lançamento, armazenamos a assinatura Push técnica do seu
                navegador/dispositivo (`endpoint`, chaves públicas `p256dh` e `auth`).
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">2. Como usamos seus dados</h2>
            <p>
              Usamos os dados exclusivamente para operar as funcionalidades do Watchly:
              sincronizar seu progresso entre dispositivos, exibir estatísticas, recomendar
              próximos lançamentos, habilitar amizades e comentários e manter a segurança da
              comunidade. Não vendemos nem compartilhamos seus dados pessoais para fins
              publicitários.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">3. Serviços de terceiros</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-white">Supabase:</strong> banco de dados PostgreSQL
                com Row Level Security (RLS) e autenticação.
              </li>
              <li>
                <strong className="text-white">TMDB (The Movie Database):</strong> catálogo
                público de séries, filmes, imagens e datas de lançamento. Nenhum dado pessoal
                ou histórico de busca do usuário é enviado com identificação ao TMDB.
              </li>
              <li>
                <strong className="text-white">Vercel:</strong> hospedagem da aplicação web e
                execução do agendamento diário de notificações.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">4. Segurança e retenção</h2>
            <p>
              Toda comunicação ocorre via HTTPS. O acesso às tabelas do banco é restrito por
              regras de segurança em nível de linha (RLS). Notas pessoais e listas privadas
              são visíveis apenas para você; sua biblioteca de séries e filmes é visível
              apenas para amigos aceitos.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">5. Seus direitos (LGPD)</h2>
            <p>Você pode, a qualquer momento e diretamente no aplicativo:</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-white">Exportar seus dados</strong> em formato JSON na
                página <em>Perfil</em>.
              </li>
              <li>
                <strong className="text-white">Excluir sua conta e todos os dados</strong> de
                forma permanente e imediata em{" "}
                <Link href="/excluir-conta" className="font-semibold text-[#F5C518] hover:underline">
                  /excluir-conta
                </Link>{" "}
                ou na seção final do <em>Perfil</em>.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">6. Contato</h2>
            <p>
              Para dúvidas sobre privacidade, solicitações de dados ou suporte, entre em
              contato pelo e-mail:{" "}
              <a
                href={`mailto:${contactEmail}`}
                className="font-semibold text-[#F5C518] hover:underline"
              >
                {contactEmail}
              </a>
              .
            </p>
          </section>

          <section className="border-t border-[#232630] pt-4 text-xs text-zinc-500">
            Este produto usa a API do TMDB, mas não é endossado ou certificado pelo TMDB.
          </section>
        </div>

        <div className="flex flex-wrap gap-4 text-xs text-zinc-400">
          <Link href="/termos" className="hover:text-[#F5C518]">
            Termos de Uso
          </Link>
          <Link href="/excluir-conta" className="hover:text-red-400">
            Excluir minha conta
          </Link>
          <Link href="/login" className="hover:text-white">
            Ir para Login
          </Link>
        </div>
      </div>
    </div>
  );
}
