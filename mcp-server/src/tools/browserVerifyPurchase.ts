import { ToolDecorator as Tool, z } from '@nitrostack/core';

export class BrowserTools {
  @Tool({
    name: 'browser_verify_purchase',
    description:
      "Evaluates an external purchase (a URL or item name plus price) against the " +
      "user's Daily wallet budget and active savings goals, returning whether the " +
      "purchase fits comfortably or would eat into locked savings.",
    inputSchema: z.object({
      itemName: z.string().describe('Name of the product or service being considered'),
      url: z.string().url().optional().describe('Optional product URL'),
      price: z.number().positive().describe('Price of the item'),
      dailyWalletBalance: z.number().describe("User's current Daily wallet balance"),
      activeGoalTitles: z.array(z.string()).optional().describe('Titles of active savings goals'),
    }),
  })
  async verifyPurchase(input: {
    itemName: string;
    url?: string;
    price: number;
    dailyWalletBalance: number;
    activeGoalTitles?: string[];
  }) {
    const fitsInDaily = input.price <= input.dailyWalletBalance;
    const goals = input.activeGoalTitles ?? [];

    const verdict = fitsInDaily ? 'fits_budget' : 'would_require_savings';
    const message = fitsInDaily
      ? `"${input.itemName}" at $${input.price.toFixed(2)} fits within your Daily wallet balance of $${input.dailyWalletBalance.toFixed(2)}.`
      : `"${input.itemName}" at $${input.price.toFixed(2)} exceeds your Daily wallet balance ($${input.dailyWalletBalance.toFixed(2)}).` +
        (goals.length ? ` Covering it would likely dip into savings goals: ${goals.join(', ')}.` : '');

    return { verdict, message };
  }
}
