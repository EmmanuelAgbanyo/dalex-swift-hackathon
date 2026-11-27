import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { GoogleGenAI, Type } from '@google/genai';

const geminiApiKey = defineSecret('GEMINI_API_KEY');

const extractionSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    organisation: { type: Type.STRING },
    category: {
      type: Type.STRING,
      enum: ['internship', 'scholarship', 'training', 'funding', 'programme'],
    },
    description: { type: Type.STRING },
    plainSummary: { type: Type.STRING },
    region: { type: Type.STRING },
    level: { type: Type.STRING, enum: ['SHS', 'tertiary', 'graduate', 'any'] },
    isFree: { type: Type.BOOLEAN },
    isRemote: { type: Type.BOOLEAN },
    deadlineIso: {
      type: Type.STRING,
      description: 'ISO 8601 date string if found, otherwise empty string',
    },
    officialUrl: { type: Type.STRING },
    eligibility: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          field: { type: Type.STRING, enum: ['level', 'region', 'age', 'field', 'other'] },
          operator: { type: Type.STRING, enum: ['eq', 'in', 'lte', 'gte', 'contains'] },
          value: { type: Type.STRING },
          label: { type: Type.STRING },
          sourceExcerpt: {
            type: Type.STRING,
            description: 'Exact quote from source text supporting this rule',
          },
        },
        required: ['field', 'operator', 'value', 'label', 'sourceExcerpt'],
      },
    },
    scamRisk: {
      type: Type.OBJECT,
      properties: {
        score: { type: Type.NUMBER },
        flags: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              type: {
                type: Type.STRING,
                enum: ['application_fee', 'free_email', 'urgency', 'domain_mismatch', 'other'],
              },
              explanation: { type: Type.STRING },
              excerpt: { type: Type.STRING },
            },
            required: ['type', 'explanation'],
          },
        },
      },
      required: ['score', 'flags'],
    },
  },
  required: [
    'title',
    'organisation',
    'category',
    'description',
    'plainSummary',
    'region',
    'level',
    'isFree',
    'isRemote',
    'officialUrl',
    'eligibility',
    'scamRisk',
  ],
};

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '::1' ||
    lower === '0.0.0.0' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4 = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (
      a === 127 ||
      a === 10 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  return false;
}

export async function fetchSafeTextFromUrl(url: string): Promise<string> {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new HttpsError('invalid-argument', 'Only http/https URLs are supported.');
  }
  if (isPrivateOrLoopbackHost(parsed.hostname)) {
    throw new HttpsError('invalid-argument', 'Private or loopback network URLs are not permitted.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(parsed.toString(), {
      signal: controller.signal,
      redirect: 'follow',
      headers: { 'User-Agent': 'OpenPath-YouthDesk/1.0' },
    });
    if (res.url) {
      const finalUrl = new URL(res.url);
      if (
        (finalUrl.protocol !== 'https:' && finalUrl.protocol !== 'http:') ||
        isPrivateOrLoopbackHost(finalUrl.hostname)
      ) {
        throw new HttpsError('invalid-argument', 'Redirected to a restricted destination.');
      }
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('text/html') && !contentType.includes('text/plain')) {
      throw new HttpsError('invalid-argument', 'Unsupported content type at source URL.');
    }
    const html = await res.text();
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 12000);
  } finally {
    clearTimeout(timer);
  }
}

export const intakeWithGemini = onCall(
  { secrets: [geminiApiKey], enforceAppCheck: false },
  async (request) => {
    const role = request.auth?.token?.role;
    if (!request.auth || (role !== 'editor' && role !== 'admin')) {
      throw new HttpsError('permission-denied', 'Editor or admin role required.');
    }

    const sourceUrl =
      typeof request.data?.sourceUrl === 'string' ? request.data.sourceUrl.trim() : '';
    let rawText =
      typeof request.data?.rawText === 'string' ? request.data.rawText.trim() : '';

    if (!sourceUrl && !rawText) {
      throw new HttpsError('invalid-argument', 'Provide either sourceUrl or rawText.');
    }

    if (sourceUrl && !rawText) {
      rawText = await fetchSafeTextFromUrl(sourceUrl);
    }

    const apiKey = geminiApiKey.value() || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new HttpsError(
        'failed-precondition',
        'GEMINI_API_KEY is not configured in Cloud Functions secrets.'
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    const prompt = `You are an editorial intake assistant for OPENPATH: Youth Opportunity Desk in Ghana.
Extract structured opportunity details from the text below.
Rules:
1. Every eligibility item MUST include an exact short quote in "sourceExcerpt" from the input text.
2. Flag scam risks rigorously: application/processing/MoMo fees, free email contacts (@gmail.com, @yahoo.com), high-pressure urgency ("pay today", "24 hours"), or domain mismatch (e.g. claiming to be UN/MTN/government but using blogspot/wordpress/WhatsApp).
3. Write "plainSummary" in calm, clear, plain English for young people in Ghana.
4. Never invent facts not in the text.

Source URL: ${sourceUrl || 'Not provided'}
Text:
${rawText.slice(0, 12000)}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: extractionSchema,
        temperature: 0.1,
      },
    });

    const parsed = JSON.parse(response.text ?? '{}');
    const db = admin.firestore();
    const now = admin.firestore.Timestamp.now();

    const defaultDeadline = admin.firestore.Timestamp.fromMillis(
      Date.now() + 14 * 24 * 60 * 60 * 1000
    );
    const parsedDeadline =
      parsed.deadlineIso && !Number.isNaN(Date.parse(parsed.deadlineIso))
        ? admin.firestore.Timestamp.fromDate(new Date(parsed.deadlineIso))
        : defaultDeadline;

    // AI output is ALWAYS draft and NEVER Verified
    const draftDoc = {
      title: parsed.title || 'Untitled AI Draft',
      organisation: parsed.organisation || 'Unknown Organisation',
      category: parsed.category || 'programme',
      description: parsed.description || rawText.slice(0, 600),
      plainSummary: parsed.plainSummary || '',
      eligibility: Array.isArray(parsed.eligibility) ? parsed.eligibility : [],
      region: parsed.region || 'National',
      level: parsed.level || 'any',
      isFree: Boolean(parsed.isFree),
      isRemote: Boolean(parsed.isRemote),
      deadline: parsedDeadline,
      officialUrl: parsed.officialUrl || sourceUrl || 'https://example.org',
      sourceUrl: sourceUrl || 'pasted-text',
      status: 'draft',
      proof: {
        checks: [
          {
            key: 'domain_match',
            label: 'Official domain matches organisation',
            status: parsed.scamRisk?.flags?.some((f: { type: string }) => f.type === 'domain_mismatch')
              ? 'fail'
              : 'unknown',
          },
          { key: 'source_live', label: 'Source link is live and accessible', status: 'unknown' },
          {
            key: 'contact_confirmed',
            label: 'Official contact channel confirmed',
            status: parsed.scamRisk?.flags?.some((f: { type: string }) => f.type === 'free_email')
              ? 'fail'
              : 'unknown',
          },
          { key: 'deadline_confirmed', label: 'Deadline confirmed on official source', status: 'unknown' },
          {
            key: 'no_fee',
            label: 'No application or processing fee',
            status: parsed.scamRisk?.flags?.some((f: { type: string }) => f.type === 'application_fee')
              ? 'fail'
              : 'unknown',
          },
        ],
        confidence: 'Unconfirmed', // AI never marks anything Verified
        lastChecked: null,
        checkedBy: null,
        missing: ['Human editor review required before publishing'],
      },
      scamRisk: parsed.scamRisk || { score: 0, flags: [] },
      createdAt: now,
    };

    const ref = await db.collection('opportunities').add(draftDoc);
    await db.collection('auditLog').add({
      opportunityId: ref.id,
      opportunityTitle: draftDoc.title,
      editorId: request.auth.uid,
      editorName: request.auth.token.email || 'Editor',
      action: 'create_draft',
      details: `AI intake draft created (scamRisk score: ${draftDoc.scamRisk.score}).`,
      timestamp: now,
    });

    return { id: ref.id, draft: draftDoc };
  }
);
