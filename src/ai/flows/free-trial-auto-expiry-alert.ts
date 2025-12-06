'use server';
/**
 * @fileOverview Automatically analyzes subscription details to identify potential free trials and set up auto-expiry alerts.
 *
 * - analyzeSubscriptions - Analyzes subscription details and identifies potential free trials.
 * - AnalyzeSubscriptionsInput - The input type for the analyzeSubscriptions function.
 * - AnalyzeSubscriptionsOutput - The return type for the analyzeSubscriptions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeSubscriptionsInputSchema = z.array(
  z.object({
    name: z.string().describe('The name of the subscription.'),
    price: z.number().describe('The price of the subscription.'),
    billingCycle: z.string().describe('The billing cycle of the subscription (e.g., monthly, yearly).'),
    renewalDate: z.string().describe('The next renewal date of the subscription (YYYY-MM-DD).'),
    paymentMethod: z.string().describe('The payment method used for the subscription.'),
    isFreeTrial: z.boolean().optional().describe('Whether the subscription is a free trial.'),
  })
).describe('An array of subscription objects, each containing details about a subscription.');

export type AnalyzeSubscriptionsInput = z.infer<typeof AnalyzeSubscriptionsInputSchema>;

const AnalyzeSubscriptionsOutputSchema = z.array(
  z.object({
    name: z.string().describe('The name of the subscription.'),
    isFreeTrial: z.boolean().describe('Whether the subscription is a free trial.'),
    autoExpiryAlert: z.string().optional().describe('A message indicating that an auto-expiry alert has been set for the free trial.'),
  })
).describe('An array of subscription objects, with updated information on free trials and auto-expiry alerts.');

export type AnalyzeSubscriptionsOutput = z.infer<typeof AnalyzeSubscriptionsOutputSchema>;

export async function analyzeSubscriptions(input: AnalyzeSubscriptionsInput): Promise<AnalyzeSubscriptionsOutput> {
  return analyzeSubscriptionsFlow(input);
}

const analyzeSubscriptionsPrompt = ai.definePrompt({
  name: 'analyzeSubscriptionsPrompt',
  input: {schema: AnalyzeSubscriptionsInputSchema},
  output: {schema: AnalyzeSubscriptionsOutputSchema},
  prompt: `You are an AI assistant designed to analyze a user's subscription details and identify potential free trials.

  For each subscription, determine if it is a free trial based on the information provided. If a subscription is identified as a free trial, generate a message indicating that an auto-expiry alert has been set for that subscription to avoid unwanted charges when the trial period ends.

  Return the updated list of subscriptions, indicating which ones are free trials and confirming that auto-expiry alerts have been set where appropriate.

  Here are the user's subscriptions:
  {{#each this}}
  - Name: {{name}}
    Price: {{price}}
    Billing Cycle: {{billingCycle}}
    Renewal Date: {{renewalDate}}
    Payment Method: {{paymentMethod}}
  {{/each}}`,
});

const analyzeSubscriptionsFlow = ai.defineFlow(
  {
    name: 'analyzeSubscriptionsFlow',
    inputSchema: AnalyzeSubscriptionsInputSchema,
    outputSchema: AnalyzeSubscriptionsOutputSchema,
  },
  async input => {
    const output = await analyzeSubscriptionsPrompt(input);
    return output.output!;
  }
);
