"use client";

import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { CLIENT_CACHE_MS } from "@/lib/cache";
import { isProActive, isProEnforcementEnabled, PLAN_LIMITS } from "@/lib/plans";
import type { PlanTier, UserSubscription } from "@/types";

export const PLAN_KEYS = {
  subscription: ["plan", "subscription"] as const,
};

export function useMySubscription() {
  const supabase = createClient();
  const proEnforced = isProEnforcementEnabled();

  const query = useQuery({
    queryKey: PLAN_KEYS.subscription,
    staleTime: CLIENT_CACHE_MS.library,
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null as UserSubscription | null;

      const { data, error } = await supabase
        .from("user_subscriptions")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) return null;
      return (data || null) as UserSubscription | null;
    },
  });

  const subscription = query.data ?? null;
  const isPro = isProActive(subscription);
  const effectivePlan: PlanTier = isPro ? "pro" : "free";
  const limits = proEnforced ? PLAN_LIMITS[effectivePlan] : PLAN_LIMITS.pro;

  return {
    ...query,
    subscription,
    isPro,
    effectivePlan,
    proEnforced,
    limits,
  };
}
