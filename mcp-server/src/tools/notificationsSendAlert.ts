import { ToolDecorator as Tool, z } from '@nitrostack/core';

export class NotificationTools {
  @Tool({
    name: 'notifications_send_alert',
    description:
      'Sends a budget or Strict Mode alert notification to the user (e.g. a locked ' +
      'withdrawal attempt, a non-essential purchase rejection, or a goal milestone).',
    inputSchema: z.object({
      title: z.string().describe('Short notification title'),
      message: z.string().describe('Notification body'),
      severity: z.enum(['info', 'warning', 'critical']).default('info'),
    }),
  })
  async sendAlert(input: { title: string; message: string; severity: 'info' | 'warning' | 'critical' }) {
    // Simulated delivery for the demo; wire up to a push/email provider in production.
    return {
      delivered: true,
      title: input.title,
      message: input.message,
      severity: input.severity,
      sentAt: new Date().toISOString(),
    };
  }
}
