import { ToolDecorator as Tool, z } from '@nitrostack/core';

const ESSENTIAL_KEYWORDS = [
  'hospital', 'clinic', 'medical', 'medicine', 'pharmacy', 'doctor',
  'surgery', 'ambulance', 'dental', 'repair', 'plumb', 'electrician',
  'rent', 'utility', 'insurance', 'tuition', 'prescription',
];

const NON_ESSENTIAL_KEYWORDS = [
  'concert', 'game console', 'playstation', 'xbox', 'sneaker', 'designer',
  'luxury', 'jewelry', 'casino', 'bet', 'vacation', 'spa', 'cosmetic',
  'gadget', 'electronics store', 'streaming', 'liquor', 'bar tab',
];

export class AiTools {
  @Tool({
    name: 'ai_analysis_request',
    description:
      'Analyzes OCR-extracted receipt/invoice text and classifies the underlying ' +
      'purchase as Essential (medical, housing, repair, utility) or Non-Essential ' +
      '(discretionary/luxury), producing a recommendation for the Strict Savings ' +
      'emergency-withdrawal workflow.',
    inputSchema: z.object({
      extracted_text: z.string().describe('OCR-extracted text from the receipt/invoice'),
      amount: z.number().positive().describe('Requested withdrawal amount'),
    }),
  })
  async analyze(input: { extracted_text: string; amount: number }) {
    const haystack = input.extracted_text.toLowerCase();
    const essentialHits = ESSENTIAL_KEYWORDS.filter((k) => haystack.includes(k));
    const nonEssentialHits = NON_ESSENTIAL_KEYWORDS.filter((k) => haystack.includes(k));

    let recommendation: 'essential' | 'non_essential';
    let analysis: string;

    if (essentialHits.length && !nonEssentialHits.length) {
      recommendation = 'essential';
      analysis = `Detected essential-spending indicators (${essentialHits.slice(0, 3).join(', ')}). Recommending approval.`;
    } else if (nonEssentialHits.length) {
      recommendation = 'non_essential';
      analysis = `Detected discretionary-spending indicators (${nonEssentialHits.slice(0, 3).join(', ')}). Recommending rejection.`;
    } else {
      recommendation = input.amount <= 50 ? 'essential' : 'non_essential';
      analysis = 'No strong keywords detected; used a conservative amount-based fallback.';
    }

    return { recommendation, analysis };
  }
}
