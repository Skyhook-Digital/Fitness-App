import type { SQLiteDatabase } from '../db/sqlite';
import { setSetting, type Plan } from '../db/queries';

/**
 * Store purchases. Premium is an App Store / Google Play subscription, handled through RevenueCat
 * once the store products exist (see docs/SETUP.md). Until then this is a preview stub that
 * flips the plan on this phone so every Premium page can be tried.
 */
export const PRODUCTS = {
  monthly: { id: 'ironlog_premium_monthly', price: '$9.99', per: 'month' },
  annual: { id: 'ironlog_premium_annual', price: '$59.99', per: 'year', note: 'Save 50%' },
} as const;
export const BASIC_PRICE = '$4.99';

export const storeConnected = false;

export async function buyPremium(db: SQLiteDatabase, _which: keyof typeof PRODUCTS): Promise<Plan> {
  await setSetting(db, 'plan', 'premium');
  return 'premium';
}

export async function restorePurchases(db: SQLiteDatabase): Promise<Plan> {
  void db;
  return 'basic';
}

/** Preview only: go back to Basic to see the locked screens again. */
export async function previewDowngrade(db: SQLiteDatabase) {
  await setSetting(db, 'plan', 'basic');
}
