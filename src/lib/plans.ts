import type { PlanTier, UserSubscription } from "@/types";

export interface PlanLimits {
  maxCustomLists: number;
  showAds: boolean;
  wrappedExport: boolean;
}

export const PLAN_LIMITS: Record<PlanTier, PlanLimits> = {
  free: {
    maxCustomLists: 3,
    showAds: true,
    wrappedExport: false,
  },
  pro: {
    maxCustomLists: Infinity,
    showAds: false,
    wrappedExport: true,
  },
};

/**
 * While false (Fase Inicial), all users have full free access with no artificial locks.
 * Set NEXT_PUBLIC_PRO_ENFORCED=true only after TMDB commercial license & billing are active.
 */
export function isProEnforcementEnabled(): boolean {
  return process.env.NEXT_PUBLIC_PRO_ENFORCED === "true";
}

export function isProActive(sub: UserSubscription | null | undefined): boolean {
  if (!sub || sub.plan !== "pro") return false;
  if (sub.status !== "active" && sub.status !== "trialing") return false;
  if (sub.current_period_end) {
    return new Date(sub.current_period_end).getTime() > Date.now();
  }
  return true;
}
