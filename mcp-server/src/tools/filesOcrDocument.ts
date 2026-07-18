import { ToolDecorator as Tool, z } from '@nitrostack/core';

const MERCHANTS = [
  'City General Hospital',
  'QuickFix Plumbing Co.',
  'GreenLeaf Pharmacy',
  'Sunrise Electric Utility',
  'Nova Electronics Store',
  'Prime Sneaker Outlet',
  'Everyday Dental Clinic',
  'Skyline Apartments (Rent)',
];

export class FilesTools {
  @Tool({
    name: 'files_ocr_document',
    description:
      'Simulates OCR extraction of text from an uploaded receipt or invoice image, ' +
      'returning a structured text block (merchant, amount, reference) for downstream ' +
      'AI analysis in the Strict Savings emergency-withdrawal workflow.',
    inputSchema: z.object({
      filename: z.string().describe('Original filename of the uploaded receipt/invoice'),
      amount: z.number().positive().describe('Amount being requested for withdrawal'),
    }),
  })
  async ocrDocument(input: { filename: string; amount: number }) {
    const lower = input.filename.toLowerCase();
    const merchant =
      MERCHANTS.find((m) => lower.includes(m.toLowerCase().split(' ')[0])) ??
      MERCHANTS[Math.floor(Math.random() * MERCHANTS.length)];
    const reference = Math.floor(100000 + Math.random() * 900000);

    const extracted_text =
      `Merchant: ${merchant}\n` +
      `Amount Due: $${input.amount.toFixed(2)}\n` +
      `Reference: INV-${reference}\n` +
      `Item description: (auto-extracted from receipt/invoice image)`;

    return { extracted_text, merchant };
  }
}
