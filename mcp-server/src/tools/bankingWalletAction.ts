import { ToolDecorator as Tool, z } from '@nitrostack/core';

const BACKEND_URL = process.env.BACKEND_URL ?? 'http://backend:8000';

export class BankingTools {
  @Tool({
    name: 'banking_wallet_action',
    description:
      "Connects to the Tap & Save backend to check wallet balances or trigger a " +
      "transfer, using the caller's bearer token for authentication.",
    inputSchema: z.object({
      action: z.enum(['balances', 'transfer']),
      bearerToken: z.string().describe("User's JWT access token"),
      fromWalletType: z.string().optional(),
      toWalletType: z.string().optional(),
      amount: z.number().positive().optional(),
      goalId: z.string().optional(),
      pin: z.string().optional(),
    }),
  })
  async walletAction(input: {
    action: 'balances' | 'transfer';
    bearerToken: string;
    fromWalletType?: string;
    toWalletType?: string;
    amount?: number;
    goalId?: string;
    pin?: string;
  }) {
    const headers = {
      Authorization: `Bearer ${input.bearerToken}`,
      'Content-Type': 'application/json',
    };

    if (input.action === 'balances') {
      const res = await fetch(`${BACKEND_URL}/api/wallets`, { headers });
      if (!res.ok) return { error: `Backend responded ${res.status}` };
      return { wallets: await res.json() };
    }

    // transfer
    const res = await fetch(`${BACKEND_URL}/api/wallets/transfer`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        from_wallet_type: input.fromWalletType,
        to_wallet_type: input.toWalletType,
        amount: input.amount,
        goal_id: input.goalId,
        pin: input.pin,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { error: data.detail ?? `Backend responded ${res.status}` };
    return data;
  }
}
