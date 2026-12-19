import { env, isGeminiConfigured } from '../config/env.js';
import { AppError, notConfiguredError } from '../utils/errors.js';

const GEMINI_ENDPOINT = (model) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

async function callGemini(parts, systemInstruction = '', jsonMode = false) {
  if (!isGeminiConfigured()) {
    throw notConfiguredError(
      'Google Gemini AI',
      ['GEMINI_API_KEY'],
      'README.md'
    );
  }

  const body = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: jsonMode ? 0.1 : 0.3,
      ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
    },
  };

  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  const response = await fetch(`${GEMINI_ENDPOINT(env.geminiModel)}?key=${encodeURIComponent(env.geminiApiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new AppError(
      502,
      'AI_PROVIDER_ERROR',
      `Gemini API returned HTTP ${response.status}. Verify GEMINI_API_KEY and GEMINI_MODEL.`,
      errText ? { providerStatus: response.status } : undefined
    );
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const usage = data?.usageMetadata || {};

  return {
    text,
    model: env.geminiModel,
    promptTokens: usage.promptTokenCount || 0,
    completionTokens: usage.candidatesTokenCount || 0,
  };
}

export async function answerFinancialQuestion({ question, financialContext }) {
  const systemInstruction = [
    'You are Thakura AI, an intelligent financial operations assistant for SMBs and finance teams.',
    'Answer strictly using the authenticated organization financial context provided as JSON.',
    'Do NOT invent figures, vendors, invoices, or transactions not present in the context.',
    'If the requested information is missing or zero, say so clearly.',
    'Include a brief reminder when appropriate that insights are informational, not certified accounting advice.',
    'Never claim to have approved payments, moved money, or modified database records.',
  ].join(' ');

  const prompt = `Organization Financial Context (live database snapshot):\n${JSON.stringify(
    financialContext,
    null,
    2
  )}\n\nUser Question: ${question}`;

  return callGemini([{ text: prompt }], systemInstruction, false);
}

export async function extractDocumentData({ textContent = '', fileBuffer = null, mimeType = null, docType = 'invoice' }) {
  const systemInstruction = [
    `Extract structured financial fields from this ${docType} document.`,
    'Return ONLY valid JSON with these keys:',
    'vendor_or_customer_name (string|null), document_number (string|null), issue_date (YYYY-MM-DD|null), due_date (YYYY-MM-DD|null), currency (3-letter code|null), subtotal (number|null), tax_amount (number|null), discount_amount (number|null), total_amount (number|null), suggested_category (string|null), description (string|null), line_items (array of {description, quantity, unit_price, tax_rate}).',
    'Use null for any field not clearly visible.',
  ].join(' ');

  const parts = [];
  if (fileBuffer && mimeType && (mimeType.startsWith('image/') || mimeType === 'application/pdf')) {
    parts.push({
      inlineData: {
        mimeType,
        data: fileBuffer.toString('base64'),
      },
    });
  }
  if (textContent && textContent.trim()) {
    parts.push({ text: `Extracted text:\n${textContent.slice(0, 20000)}` });
  }
  parts.push({ text: 'Extract the structured fields as JSON.' });

  const result = await callGemini(parts, systemInstruction, true);
  let parsed = null;
  try {
    parsed = JSON.parse(result.text);
  } catch {
    throw new AppError(502, 'AI_PARSE_ERROR', 'Gemini returned non-JSON extraction output.');
  }

  return { ...result, extracted: parsed };
}

export async function categorizeExpense({ description, vendorName = '', amount = null, availableCategories = [] }) {
  const systemInstruction = [
    'You categorize business expenses into one of the organization categories provided.',
    'Return ONLY JSON: { "category": string, "confidence": number (0..1), "reasoning": string }.',
  ].join(' ');

  const prompt = JSON.stringify({
    description,
    vendor_name: vendorName,
    amount,
    available_categories: availableCategories,
  });

  const result = await callGemini([{ text: prompt }], systemInstruction, true);
  let parsed = null;
  try {
    parsed = JSON.parse(result.text);
  } catch {
    throw new AppError(502, 'AI_PARSE_ERROR', 'Gemini returned non-JSON categorization output.');
  }

  return { ...result, suggestion: parsed };
}
