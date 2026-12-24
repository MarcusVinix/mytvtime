import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";

export const metadata = {
  title: "Termos de Uso — Watchly",
};

export default function TermosPage() {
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
            <FileText className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">Termos de Uso</h1>
          <p className="mt-2 text-sm text-zinc-400">
            Ao criar uma conta ou utilizar o <strong className="text-white">Watchly</strong>,
            você concorda com as regras abaixo.
          </p>
        </header>

        <div className="space-y-6 rounded-3xl border border-[#232630] bg-[#16181D] p-6 text-sm leading-relaxed text-zinc-300 sm:p-8">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">1. Sobre o serviço</h2>
            <p>
              O Watchly é um aplicativo para acompanhar séries, doramas, filmes e datas de
              lançamento, além de compartilhar avaliações e comentários com amigos. O Watchly{" "}
              <strong className="text-white">não</strong> oferece streaming, download ou
              hospedagem de vídeos protegidos por direitos autorais.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">
              2. Conteúdo gerado por usuários (UGC) e tolerância zero
            </h2>
            <p>
              Para manter a comunidade segura, aplicamos{" "}
              <strong className="text-white">tolerância zero</strong> a conteúdo abusivo ou
              ilegal. Ao publicar comentários, nome de exibição, @usuário ou biografia, você
              concorda em não publicar:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Spam, propaganda não autorizada ou links maliciosos.</li>
              <li>Assédio, ameaças, bullying ou intimidação.</li>
              <li>Discurso de ódio, discriminação ou incitação à violência.</li>
              <li>Spoilers intencionais sem a marcação apropriada de Spoiler.</li>
              <li>Qualquer conteúdo ilegal ou que viole direitos de terceiros.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">3. Denúncias e bloqueios</h2>
            <p>
              Todo usuário pode <strong className="text-white">denunciar</strong> comentários
              ou perfis que violem estes termos e <strong className="text-white">bloquear</strong>{" "}
              outros usuários diretamente na tela de comentários ou no perfil da pessoa. Ao
              bloquear alguém, os comentários e atividades dessa pessoa deixam de aparecer para
              você imediatamente.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">4. Dados de catálogo (TMDB)</h2>
            <p>
              Metadados, pôsteres, sinopses, elenco, trailers e datas de exibição são obtidos
              por meio da API do TMDB. Este produto usa a API do TMDB, mas não é endossado ou
              certificado pelo TMDB.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">5. Encerramento de conta</h2>
            <p>
              Você pode encerrar e excluir sua conta permanentemente a qualquer momento em{" "}
              <Link href="/excluir-conta" className="font-semibold text-[#F5C518] hover:underline">
                /excluir-conta
              </Link>
              . Contas que violarem estes Termos de Uso poderão ser suspensas ou removidas.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-white">6. Contato</h2>
            <p>
              Dúvidas ou denúncias adicionais podem ser enviadas para{" "}
              <a
                href={`mailto:${contactEmail}`}
                className="font-semibold text-[#F5C518] hover:underline"
              >
                {contactEmail}
              </a>
              .
            </p>
          </section>
        </div>

        <div className="flex flex-wrap gap-4 text-xs text-zinc-400">
          <Link href="/privacidade" className="hover:text-[#F5C518]">
            Política de Privacidade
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
