// Planes y cuotas. Constantes en código a propósito:
// con 2 planes una tabla `plans` sería abstracción prematura.

export const PLANS = {
  free: { monthlyQuota: 50, maxAlerts: 3 },
  premium: { monthlyQuota: -1, maxAlerts: -1 }, // -1 = ilimitado
};

export const QUOTA_WINDOW_DAYS = 30;

export const isValidPlan = (plan) => Object.hasOwn(PLANS, plan);

export const quotaFor = (plan) => PLANS[plan]?.monthlyQuota ?? PLANS.free.monthlyQuota;

export const maxAlertsFor = (plan) => PLANS[plan]?.maxAlerts ?? PLANS.free.maxAlerts;

export const isUnlimited = (plan) => quotaFor(plan) < 0;

export const isUnlimitedAlerts = (plan) => maxAlertsFor(plan) < 0;
