import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';

const BLOCKED_PATTERNS = [
  /send\s+momo/i,
  /processing\s+fee/i,
  /whatsapp\.com\/send/i,
  /<script/i,
];

function cleanText(input: string, maxLen: number): string {
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function checkHarmfulContent(text: string): string | null {
  for (const pat of BLOCKED_PATTERNS) {
    if (pat.test(text)) {
      return 'Contribution flagged by safety filter: please do not post payment requests or script content.';
    }
  }
  return null;
}

export const postContribution = onCall({ enforceAppCheck: false }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Guest session required.');
  }

  const uid = request.auth.uid;
  const db = admin.firestore();
  const now = admin.firestore.Timestamp.now();

  // Rate limiting: max 5 contributions per 2 minutes per UID
  const rateRef = db.collection('rateLimits').doc(uid);
  const rateSnap = await rateRef.get();
  const twoMinsAgo = Date.now() - 120_000;
  const recentTimestamps: number[] = Array.isArray(rateSnap.data()?.timestamps)
    ? (rateSnap.data()?.timestamps as number[]).filter((t) => t > twoMinsAgo)
    : [];

  if (recentTimestamps.length >= 5) {
    throw new HttpsError(
      'resource-exhausted',
      'You are posting too quickly. Please wait a moment before posting again.'
    );
  }

  const { kind, title, body, topic, opportunityId, opportunityTitle, authorName, conversationId, parentPostId } =
    request.data ?? {};

  const safeAuthorName = cleanText(String(authorName || 'Guest Explorer'), 60) || 'Guest Explorer';
  const roleClaim = request.auth.token.role;
  const isAnonymous = request.auth.token.firebase?.sign_in_provider === 'anonymous';
  const authorRole = isAnonymous ? 'guest' : roleClaim || 'member';

  if (kind === 'thread') {
    const safeTitle = cleanText(String(title || ''), 160);
    const safeBody = cleanText(String(body || ''), 2000);
    if (safeTitle.length < 5 || safeBody.length < 5) {
      throw new HttpsError('invalid-argument', 'Title and details must be at least 5 characters.');
    }
    const blocked = checkHarmfulContent(`${safeTitle} ${safeBody}`);
    if (blocked) throw new HttpsError('invalid-argument', blocked);

    // Duplicate check against last thread by same user
    const lastText = rateSnap.data()?.lastText;
    if (lastText && lastText === `${safeTitle}::${safeBody}`) {
      throw new HttpsError('already-exists', 'Duplicate submission detected.');
    }

    const threadDoc = {
      title: safeTitle,
      body: safeBody,
      topic: typeof topic === 'string' ? topic : 'Opportunities',
      opportunityId: typeof opportunityId === 'string' && opportunityId ? opportunityId : null,
      opportunityTitle: typeof opportunityTitle === 'string' && opportunityTitle ? opportunityTitle : null,
      authorId: uid,
      authorName: safeAuthorName,
      authorRole,
      helpfulBy: [],
      helpfulCount: 0,
      replyCount: 0,
      status: 'published',
      createdAt: now,
    };

    const ref = await db.collection('conversations').add(threadDoc);
    await rateRef.set({
      timestamps: [...recentTimestamps, Date.now()],
      lastText: `${safeTitle}::${safeBody}`,
    });

    return { id: ref.id };
  }

  if (kind === 'post') {
    if (typeof conversationId !== 'string' || !conversationId) {
      throw new HttpsError('invalid-argument', 'conversationId is required.');
    }
    const safeContent = cleanText(String(body || ''), 1500);
    if (safeContent.length < 2) {
      throw new HttpsError('invalid-argument', 'Reply must be at least 2 characters.');
    }
    const blocked = checkHarmfulContent(safeContent);
    if (blocked) throw new HttpsError('invalid-argument', blocked);

    const lastText = rateSnap.data()?.lastText;
    if (lastText && lastText === `${conversationId}::${safeContent}`) {
      throw new HttpsError('already-exists', 'Duplicate reply detected.');
    }

    const postDoc = {
      conversationId,
      parentPostId: typeof parentPostId === 'string' && parentPostId ? parentPostId : null,
      content: safeContent,
      authorId: uid,
      authorName: safeAuthorName,
      authorRole,
      helpfulBy: [],
      helpfulCount: 0,
      status: 'published',
      createdAt: now,
    };

    const ref = await db.collection('conversationPosts').add(postDoc);
    await db
      .collection('conversations')
      .doc(conversationId)
      .update({ replyCount: admin.firestore.FieldValue.increment(1) });

    await rateRef.set({
      timestamps: [...recentTimestamps, Date.now()],
      lastText: `${conversationId}::${safeContent}`,
    });

    return { id: ref.id };
  }

  throw new HttpsError('invalid-argument', 'Invalid contribution kind.');
});

export const toggleHelpfulReaction = onCall(
  { enforceAppCheck: false },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Guest session required.');
    }
    const uid = request.auth.uid;
    const { targetType, targetId } = request.data ?? {};
    if (
      (targetType !== 'thread' && targetType !== 'post') ||
      typeof targetId !== 'string' ||
      !targetId
    ) {
      throw new HttpsError('invalid-argument', 'Valid targetType and targetId required.');
    }

    const db = admin.firestore();
    const col = targetType === 'thread' ? 'conversations' : 'conversationPosts';
    const ref = db.collection(col).doc(targetId);

    const nextCount = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new HttpsError('not-found', 'Contribution not found.');
      const helpfulBy: string[] = Array.isArray(snap.data()?.helpfulBy)
        ? snap.data()?.helpfulBy
        : [];
      const hasLiked = helpfulBy.includes(uid);
      const updated = hasLiked
        ? helpfulBy.filter((id) => id !== uid)
        : [...helpfulBy, uid];
      tx.update(ref, { helpfulBy: updated, helpfulCount: updated.length });
      return updated.length;
    });

    return { helpfulCount: nextCount };
  }
);
