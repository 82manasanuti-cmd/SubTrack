export type SubscriptionPlan = {
  name: string;
  price: number;
};

export type Subscription = {
  id: string;
  name: string;
  price: number;
  plans?: SubscriptionPlan[];
  selectedPlan?: string;
  previousPrice?: number;
  billingCycle: 'monthly' | 'yearly';
  renewalDate: Date;
  paymentMethod: string;
  category: 'Entertainment' | 'Work' | 'Lifestyle' | 'Utilities' | 'Other' | 'Education';
  usage?: 'most' | 'minimal' | 'least';
  isFreeTrial?: boolean;
  autoExpiryAlert?: string;
  status?: 'active' | 'paused';
};
