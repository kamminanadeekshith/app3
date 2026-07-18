import 'reflect-metadata';
import { McpApp, Module, McpApplicationFactory } from '@nitrostack/core';

import { BrowserTools } from './tools/browserVerifyPurchase.js';
import { FilesTools } from './tools/filesOcrDocument.js';
import { CalendarTools } from './tools/calendarScheduleReminder.js';
import { NotificationTools } from './tools/notificationsSendAlert.js';
import { BankingTools } from './tools/bankingWalletAction.js';
import { AiTools } from './tools/aiAnalysis.js';

const HTTP_PORT = Number(process.env.MCP_HTTP_PORT ?? 3333);

class AppModuleImpl {}

Module({
  name: 'tap-and-save',
  description: 'MCP tools powering the Tap & Save strict-savings emergency workflow',
  controllers: [BrowserTools, FilesTools, CalendarTools, NotificationTools, BankingTools, AiTools],
})(AppModuleImpl);

McpApp({
  module: AppModuleImpl,
  server: { name: 'tap-and-save-mcp', version: '0.1.0' },
  transport: { type: 'http', http: { port: HTTP_PORT, host: '0.0.0.0' } },
})(AppModuleImpl);

export const AppModule = AppModuleImpl;

async function bootstrap() {
  const app = await McpApplicationFactory.create(AppModule);
  app.enableShutdownHooks();
  await app.start();
  // eslint-disable-next-line no-console
  console.log(`Tap & Save MCP server ready on port ${HTTP_PORT} (tools: browser_verify_purchase, files_ocr_document, ai_analysis_request, calendar_schedule_reminder, notifications_send_alert, banking_wallet_action)`);
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Failed to start MCP server:', err);
  process.exit(1);
});
