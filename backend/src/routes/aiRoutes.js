import { Router } from 'express';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { env, isGeminiConfigured } from '../config/env.js';
import { requireAuth, requireOrgContext } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { uploadDocument } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { aiCategorizeSchema, aiChatSchema } from '../validators/schemas.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { buildFinancialSnapshot } from '../services/dashboardService.js';
import { answerFinancialQuestion, categorizeExpense, extractDocumentData } from '../services/geminiService.js';

const router = Router();
router.use(requireAuth, requireOrgContext);

router.get('/status', (_req, res) => {
  res.json({
    configured: isGeminiConfigured(),
    model: isGeminiConfigured() ? env.geminiModel : null,
    message: isGeminiConfigured()
      ? 'Google Gemini AI is configured and ready.'
      : 'GEMINI_API_KEY is not configured in backend/.env. Supply a server-side key to enable AI features.',
  });
});

router.post(
  '/chat',
  aiLimiter,
  validate(aiChatSchema),
  asyncHandler(async (req, res) => {
    const snapshot = await buildFinancialSnapshot(req.supabase, req.org.id, 6);
    const { data: org } = await req.supabase
      .from('organizations')
      .select('name, default_currency')
      .eq('id', req.org.id)
      .single();

    const financialContext = {
      organization: org,
      asOfDate: new Date().toISOString().slice(0, 10),
      kpis: snapshot.kpis,
      monthlySummary: snapshot.charts.revenueVsExpenses,
      expenseCategories: snapshot.charts.expenseCategories,
      overdueInvoices: snapshot.overdueInvoices.map((i) => ({
        invoice_number: i.invoice_number,
        customer: i.customers?.name,
        due_date: i.due_date,
        balance_due: i.balance_due,
        currency: i.currency,
      })),
      upcomingBills: snapshot.upcomingBills.map((b) => ({
        bill_number: b.bill_number,
        vendor: b.vendors?.name,
        due_date: b.due_date,
        balance_due: b.balance_due,
        status: b.status,
        currency: b.currency,
      })),
    };

    const result = await answerFinancialQuestion({
      question: req.body.question,
      financialContext,
    });

    await req.supabaseAdmin?.from('ai_usage_logs').insert({
      organization_id: req.org.id,
      user_id: req.user.id,
      feature: 'chat',
      model: result.model,
      prompt_tokens: result.promptTokens,
      completion_tokens: result.completionTokens,
    });

    res.json({
      answer: result.text,
      model: result.model,
      disclaimer: 'AI-generated insights are informational and do not constitute certified accounting advice.',
    });
  })
);

router.post(
  '/extract-document',
  aiLimiter,
  uploadDocument.single('file'),
  asyncHandler(async (req, res) => {
    const docType = req.body?.docType === 'receipt' ? 'receipt' : 'invoice';
    let textContent = String(req.body?.text || '');

    if (req.file && req.file.mimetype === 'application/pdf') {
      try {
        const parsed = await pdfParse(req.file.buffer);
        textContent = `${textContent}\n${parsed.text || ''}`.trim();
      } catch {
        // Fallback to sending raw PDF inlineData to Gemini
      }
    }

    if (!req.file && !textContent.trim()) {
      throw new AppError(400, 'INPUT_REQUIRED', 'Upload a PDF/image file or paste document text to extract.');
    }

    const result = await extractDocumentData({
      textContent,
      fileBuffer: req.file?.buffer || null,
      mimeType: req.file?.mimetype || null,
      docType,
    });

    await req.supabaseAdmin?.from('ai_usage_logs').insert({
      organization_id: req.org.id,
      user_id: req.user.id,
      feature: docType === 'receipt' ? 'extract_receipt' : 'extract_invoice',
      model: result.model,
      prompt_tokens: result.promptTokens,
      completion_tokens: result.completionTokens,
    });

    res.json({ extracted: result.extracted, model: result.model });
  })
);

router.post(
  '/categorize-expense',
  aiLimiter,
  validate(aiCategorizeSchema),
  asyncHandler(async (req, res) => {
    const { data: categories } = await req.supabase
      .from('expense_categories')
      .select('name')
      .eq('organization_id', req.org.id);

    const names = (categories || []).map((c) => c.name);
    const result = await categorizeExpense({
      description: req.body.description,
      vendorName: req.body.vendor_name || '',
      amount: req.body.amount || null,
      availableCategories: names.length ? names : ['Office Supplies', 'Travel', 'Marketing', 'Software', 'Other'],
    });

    await req.supabaseAdmin?.from('ai_usage_logs').insert({
      organization_id: req.org.id,
      user_id: req.user.id,
      feature: 'categorize_expense',
      model: result.model,
      prompt_tokens: result.promptTokens,
      completion_tokens: result.completionTokens,
    });

    res.json({ suggestion: result.suggestion, model: result.model });
  })
);

export default router;
