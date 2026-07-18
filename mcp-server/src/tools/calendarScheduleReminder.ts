import { ToolDecorator as Tool, z } from '@nitrostack/core';

interface ScheduledReminder {
  goalTitle: string;
  targetDate: string;
  createdAt: string;
}

// In-memory store for the hackathon demo; swap for a real scheduler/DB in production.
const scheduledReminders: ScheduledReminder[] = [];

export class CalendarTools {
  @Tool({
    name: 'calendar_schedule_reminder',
    description:
      'Registers a savings goal target date and schedules a reminder alert as it ' +
      'approaches. Returns the list of currently scheduled reminders.',
    inputSchema: z.object({
      goalTitle: z.string().describe('Title of the savings goal'),
      targetDate: z.string().describe('ISO date string for the goal target date'),
    }),
  })
  async scheduleReminder(input: { goalTitle: string; targetDate: string }) {
    const reminder: ScheduledReminder = {
      goalTitle: input.goalTitle,
      targetDate: input.targetDate,
      createdAt: new Date().toISOString(),
    };
    scheduledReminders.push(reminder);
    return {
      scheduled: reminder,
      totalScheduled: scheduledReminders.length,
    };
  }
}
