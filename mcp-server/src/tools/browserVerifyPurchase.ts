import { ToolDecorator as Tool, z } from '@nitrostack/core';

export class BrowserTools {
  @Tool({
    name: 'browser_verify_purchase',
    description:
      "Evaluates an external purchase (a URL or item name plus price) against the " +
      "user's Main wallet budget and active savings goals, returning whether the " +
      "purchase fits comfortably or would eat into locked savings.",
    inputSchema: z.object({
      itemName: z.string().describe('Name of the product or service being considered'),
      url: z.string().url().optional().describe('Optional product URL'),
      price: z.number().positive().describe('Price of the item in INR (₹)'),
      mainWalletBalance: z.number().describe("User's current Main wallet balance"),
      activeGoalTitles: z.array(z.string()).optional().describe('Titles of active savings goals'),
    }),
  })
  async verifyPurchase(input: {
    itemName: string;
    url?: string;
    price: number;
    mainWalletBalance: number;
    activeGoalTitles?: string[];
  }) {
    const fitsInMain = input.price <= input.mainWalletBalance;
    const goals = input.activeGoalTitles ?? [];

    const verdict = fitsInMain ? 'fits_budget' : 'would_require_savings';
    const message = fitsInMain
      ? `"${input.itemName}" at ₹${input.price.toFixed(2)} fits within your Main wallet balance of ₹${input.mainWalletBalance.toFixed(2)}.`
      : `"${input.itemName}" at ₹${input.price.toFixed(2)} exceeds your Main wallet balance (₹${input.mainWalletBalance.toFixed(2)}).` +
        (goals.length ? ` Covering it would likely dip into savings goals: ${goals.join(', ')}.` : '');

    return { verdict, message };
  }
}
