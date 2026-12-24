"use client";

import { useState } from "react";
import { CheckCircle2, Flag, Loader2, X } from "lucide-react";
import { useReportContent } from "@/lib/queries/useSocial";
import type { ReportReason } from "@/types";

const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: "spam", label: "Spam ou propaganda" },
  { value: "harassment", label: "Assédio ou ofensas" },
  { value: "hate_speech", label: "Discurso de ódio" },
  { value: "spoiler_abuse", label: "Spoiler sem marcação" },
  { value: "other", label: "Outro motivo" },
];

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  targetType: "comment" | "user";
  targetCommentId?: string | null;
  targetUserId?: string | null;
  targetLabel: string;
}

export function ReportModal({
  open,
  onClose,
  targetType,
  targetCommentId = null,
  targetUserId = null,
  targetLabel,
}: ReportModalProps) {
  const reportContent = useReportContent();
  const [reason, setReason] = useState<ReportReason>("spam");
  const [details, setDetails] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await reportContent.mutateAsync({
        targetType,
        targetCommentId,
        targetUserId,
        reason,
        details,
      });
      setDone(true);
      setTimeout(() => {
        setDone(false);
        setDetails("");
        setReason("spam");
        onClose();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao enviar denúncia.");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-[#2A2E3A] bg-[#16181D] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-amber-400" />
            <h3 className="text-base font-bold text-white">
              Denunciar {targetType === "comment" ? "comentário" : "usuário"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-xs text-zinc-400">
          Alvo: <strong className="text-zinc-200">{targetLabel}</strong>
        </p>

        {done ? (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center">
            <CheckCircle2 className="mx-auto mb-2 h-7 w-7 text-emerald-400" />
            <p className="text-sm font-semibold text-emerald-200">
              Denúncia enviada para moderação. Obrigado!
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-400">Motivo</label>
              <div className="space-y-1.5">
                {REPORT_REASONS.map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                      reason === opt.value
                        ? "border-[#F5C518] bg-[#F5C518]/10 text-[#F5C518]"
                        : "border-[#262A34] bg-[#0E0F12] text-zinc-300 hover:border-zinc-600"
                    }`}
                  >
                    <input
                      type="radio"
                      name="report-reason"
                      value={opt.value}
                      checked={reason === opt.value}
                      onChange={() => setReason(opt.value)}
                      className="accent-[#F5C518]"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Detalhes (opcional)
              </label>
              <textarea
                rows={2}
                maxLength={500}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Descreva rapidamente o problema..."
                className="w-full rounded-xl border border-[#2A2E3A] bg-[#0E0F12] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#F5C518]"
              />
            </div>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#2A2E3A] px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={reportContent.isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-[#0E0F12] hover:bg-amber-400 disabled:opacity-50"
              >
                {reportContent.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Enviar denúncia
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
