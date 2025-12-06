export type Subscription = {
  id: string;
  name: string;
  price: number;
  previousPrice?: number;
  billingCycle: 'monthly' | 'yearly';
  renewalDate: Date;
  paymentMethod: string;
  category: 'Entertainment' | 'Work' | 'Lifestyle' | 'Utilities' | 'Other' | 'Education';
  isFreeTrial?: boolean;
  autoExpiryAlert?: string;
};
