'use server';

import { analyzeSubscriptions } from '@/ai/flows/free-trial-auto-expiry-alert';
import type { Subscription } from './types';
import { format } from 'date-fns';

export async function analyzeFreeTrials(subscriptions: Subscription[]) {
  try {
    const analysisInput = subscriptions.map(sub => ({
      name: sub.name,
      price: sub.price,
      billingCycle: sub.billingCycle,
      renewalDate: format(sub.renewalDate, 'yyyy-MM-dd'),
      paymentMethod: sub.paymentMethod,
      isFreeTrial: sub.isFreeTrial,
    }));

    const result = await analyzeSubscriptions(analysisInput);

    return { success: true, data: result };
  } catch (error) {
    console.error('Error analyzing subscriptions:', error);
    return { success: false, error: 'Failed to analyze subscriptions.' };
  }
}
