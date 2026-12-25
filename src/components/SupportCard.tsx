"use client";

import { useEffect, useState } from "react";
import { Check, Coffee, Copy, ExternalLink, Heart } from "lucide-react";

export function SupportCard() {
  const supportUrl = process.env.NEXT_PUBLIC_SUPPORT_URL?.trim() || "";
  const pixKey = process.env.NEXT_PUBLIC_PIX_KEY?.trim() || "";
  const hideInApp = process.env.NEXT_PUBLIC_HIDE_SUPPORT_IN_APP !== "false";

  const [inAndroidApp, setInAndroidApp] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!hideInApp) {
      setInAndroidApp(false);
      return;
    }
    const isTwaReferrer = document.referrer.startsWith("android-app://");
    const isAndroidStandalone =
      window.matchMedia("(display-mode: standalone)").matches &&
      /Android/i.test(navigator.userAgent);
    setInAndroidApp(isTwaReferrer || isAndroidStandalone);
  }, [hideInApp]);

  if ((!supportUrl && !pixKey) || inAndroidApp) {
    return null;
  }

  async function handleCopyPix() {
    if (!pixKey) return;
    try {
      await navigator.clipboard.writeText(pixKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <section className="mt-6 rounded-3xl border border-[#F5C518]/30 bg-gradient-to-br from-[#1C1A12] to-[#16181D] p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F5C518]/15 text-[#F5C518]">
            <Heart className="h-5 w-5 fill-[#F5C518]/30" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Apoie o Watchly</h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              O app é 100% gratuito! Se ele te ajuda a acompanhar suas séries, qualquer apoio
              contribui para manter os servidores no ar.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {pixKey && (
            <button
              type="button"
              onClick={handleCopyPix}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F5C518]/50 bg-[#0E0F12] px-3.5 py-2 text-xs font-bold text-[#F5C518] transition-colors hover:bg-[#F5C518]/10"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Chave Pix copiada
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copiar chave Pix
                </>
              )}
            </button>
          )}

          {supportUrl && (
            <a
              href={supportUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5C518] px-4 py-2 text-xs font-bold text-[#0E0F12] transition-colors hover:bg-[#FFD338]"
            >
              <Coffee className="h-3.5 w-3.5" />
              Apoiar projeto
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
