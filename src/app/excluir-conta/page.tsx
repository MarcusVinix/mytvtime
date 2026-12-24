"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft, CheckCircle2, Loader2, LogIn, Trash2 } from "lucide-react";
import { useCurrentUser } from "@/lib/queries/useLibrary";

export default function ExcluirContaPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: user, isLoading } = useCurrentUser();
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "contato@watchly.app";

  const [confirmation, setConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);

  async function handleDelete(e: React.FormEvent) {
    e.preventDefault();
    if (confirmation.trim().toUpperCase() !== "EXCLUIR") {
      setError('Digite "EXCLUIR" em maiúsculas para confirmar.');
      return;
    }

    setDeleting(true);
    setError(null);
    try {
      const res = await fetch("/api/account/delete", { method: "DELETE" });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Não foi possível excluir sua conta.");
      }

      queryClient.clear();
      setDeleted(true);
      setTimeout(() => {
        router.push("/login");
        router.refresh();
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao excluir conta.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0E0F12] px-4 py-10 text-[#F5F6F8]">
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          href={user ? "/perfil" : "/login"}
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Link>

        <div className="rounded-3xl border border-red-500/30 bg-[#16181D] p-6 sm:p-8">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
              <Trash2 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-white">Excluir Conta — Watchly</h1>
              <p className="text-xs text-zinc-400">
                Solicitação de exclusão permanente de conta e dados associados
              </p>
            </div>
          </div>

          <div className="mb-6 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-200">
            <div className="mb-1.5 flex items-center gap-2 font-bold text-amber-300">
              <AlertTriangle className="h-4 w-4" />
              Atenção: esta ação é irreversível
            </div>
            Ao excluir sua conta, os seguintes dados serão removidos permanentemente e de
            forma imediata dos servidores do Watchly:
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Credenciais de acesso (e-mail e senha) e perfil público (@usuário/bio).</li>
              <li>Séries, doramas, filmes e episódios marcados como assistidos.</li>
              <li>Avaliações, reações, notas pessoais, favoritos e listas personalizadas.</li>
              <li>Amizades, comentários, curtidas, bloqueios e assinaturas de notificação.</li>
            </ul>
          </div>

          {deleted ? (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
              <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-400" />
              <p className="text-sm font-semibold text-emerald-200">
                Sua conta e todos os seus dados foram excluídos permanentemente.
              </p>
            </div>
          ) : isLoading ? (
            <div className="flex items-center justify-center py-8 text-sm text-zinc-400">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#F5C518]" />
              Verificando sessão...
            </div>
          ) : user ? (
            <form onSubmit={handleDelete} className="space-y-4">
              <p className="text-sm text-zinc-300">
                Você está conectado como{" "}
                <strong className="text-white">{user.email}</strong>. Se quiser guardar seu
                histórico antes de sair, faça um{" "}
                <Link href="/perfil" className="text-[#F5C518] hover:underline">
                  Exportar JSON no Perfil
                </Link>
                .
              </p>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Para confirmar, digite <strong className="text-red-300">EXCLUIR</strong>{" "}
                  abaixo:
                </label>
                <input
                  type="text"
                  value={confirmation}
                  onChange={(e) => setConfirmation(e.target.value)}
                  placeholder="EXCLUIR"
                  className="w-full rounded-xl border border-red-500/40 bg-[#0E0F12] px-4 py-3 text-sm text-white placeholder-zinc-600 outline-none focus:border-red-400"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={deleting || confirmation.trim().toUpperCase() !== "EXCLUIR"}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-3 text-sm font-bold text-white transition-colors hover:bg-red-500 disabled:opacity-40"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                Excluir minha conta permanentemente
              </button>
            </form>
          ) : (
            <div className="space-y-4 text-sm text-zinc-300">
              <p>
                Para excluir sua conta imediatamente pelo aplicativo, faça login na sua conta
                Watchly e retorne a esta página (ou acesse <strong>Perfil → Excluir conta</strong>).
              </p>

              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5C518] px-5 py-3 text-sm font-bold text-[#0E0F12] hover:bg-[#FFD338]"
              >
                <LogIn className="h-4 w-4" />
                Entrar na minha conta para excluir
              </Link>

              <p className="border-t border-[#232630] pt-4 text-xs text-zinc-400">
                Não consegue acessar sua conta? Envie uma solicitação pelo e-mail cadastrado
                para{" "}
                <a
                  href={`mailto:${contactEmail}?subject=Exclus%C3%A3o%20de%20conta%20Watchly`}
                  className="font-semibold text-[#F5C518] hover:underline"
                >
                  {contactEmail}
                </a>{" "}
                e removeremos sua conta manualmente em até 7 dias úteis.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-4 text-xs text-zinc-400">
          <Link href="/privacidade" className="hover:text-[#F5C518]">
            Política de Privacidade
          </Link>
          <Link href="/termos" className="hover:text-[#F5C518]">
            Termos de Uso
          </Link>
        </div>
      </div>
    </div>
  );
}
