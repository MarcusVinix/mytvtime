"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, Compass, Film, ListVideo, Tv, User, Users } from "lucide-react";
import { SetupBanner } from "./SetupBanner";
import { ReleaseNotifications } from "./ReleaseNotifications";

const DESKTOP_NAV = [
  { href: "/series", label: "Séries", icon: Tv },
  { href: "/filmes", label: "Filmes", icon: Film },
  { href: "/calendario", label: "Calendário", icon: Calendar },
  { href: "/amigos", label: "Amigos", icon: Users },
  { href: "/listas", label: "Listas", icon: ListVideo },
  { href: "/explorar", label: "Explorar", icon: Compass },
  { href: "/perfil", label: "Perfil", icon: User },
];

const MOBILE_NAV = [
  { href: "/series", label: "Séries", icon: Tv },
  { href: "/filmes", label: "Filmes", icon: Film },
  { href: "/calendario", label: "Calendário", icon: Calendar },
  { href: "/explorar", label: "Explorar", icon: Compass },
  { href: "/perfil", label: "Perfil", icon: User },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#0E0F12] text-[#F5F6F8]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-[#232630] bg-[#121419] md:flex">
        <div className="flex items-center justify-between px-5 py-6">
          <Link href="/series" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5C518] text-[#0E0F12] font-black shadow-lg shadow-[#F5C518]/20">
              <Tv className="h-5 w-5" strokeWidth={2.5} />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-white">
                Watch<span className="text-[#F5C518]">ly</span>
              </span>
              <p className="text-[11px] text-zinc-400">Suas séries & filmes</p>
            </div>
          </Link>
          <ReleaseNotifications />
        </div>

        <nav className="mt-2 flex-1 space-y-1 px-3">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-[#F5C518] text-[#0E0F12]"
                    : "text-zinc-400 hover:bg-[#1C1F27] hover:text-white"
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-[#232630] px-5 py-4 text-[11px] text-zinc-500">
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            <Link href="/privacidade" className="hover:text-[#F5C518]">
              Privacidade
            </Link>
            <Link href="/termos" className="hover:text-[#F5C518]">
              Termos
            </Link>
            <Link href="/excluir-conta" className="hover:text-red-400">
              Excluir conta
            </Link>
          </div>
          <p className="leading-snug text-zinc-600">
            Este produto usa a API do TMDB, mas não é endossado ou certificado pelo TMDB.
          </p>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#232630] bg-[#0E0F12]/90 px-4 py-3 backdrop-blur-md md:hidden">
        <Link href="/series" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F5C518] text-[#0E0F12]">
            <Tv className="h-4 w-4" strokeWidth={2.5} />
          </div>
          <span className="text-base font-extrabold tracking-tight text-white">
            Watch<span className="text-[#F5C518]">ly</span>
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/amigos"
            className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              pathname.startsWith("/amigos")
                ? "bg-[#F5C518] text-[#0E0F12]"
                : "border border-[#262A34] bg-[#16181D] text-zinc-300"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Amigos
          </Link>
          <Link
            href="/listas"
            className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              pathname.startsWith("/listas")
                ? "bg-[#F5C518] text-[#0E0F12]"
                : "border border-[#262A34] bg-[#16181D] text-zinc-300"
            }`}
          >
            <ListVideo className="h-3.5 w-3.5" />
            Listas
          </Link>
          <ReleaseNotifications />
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-5 md:pl-64 md:pr-8 md:pb-12 md:pt-8">
        <SetupBanner />
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[#232630] bg-[#121419]/95 backdrop-blur-lg md:hidden">
        <div className="grid grid-cols-5">
          {MOBILE_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-medium transition-colors ${
                  active ? "text-[#F5C518]" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
