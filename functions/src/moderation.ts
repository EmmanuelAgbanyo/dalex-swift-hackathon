import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

export const reviewOpportunity = onCall({ enforceAppCheck: false }, async (request) => {
  const role = request.auth?.token?.role;
  if (!request.auth || (role !== 'editor' && role !== 'admin')) {
    throw new HttpsError('permission-denied', 'Editor or admin role required.');
  }

  const { opportunityId, action, proof, scamAlertNote, updates } = request.data ?? {};
  if (typeof opportunityId !== 'string' || !opportunityId) {
    throw new HttpsError('invalid-argument', 'opportunityId is required.');
  }
  if (!['approve_publish', 'reject', 'edit', 'archive_expired'].includes(action)) {
    throw new HttpsError('invalid-argument', 'Invalid moderation action.');
  }

  const db = admin.firestore();
  const oppRef = db.collection('opportunities').doc(opportunityId);
  const oppSnap = await oppRef.get();
  if (!oppSnap.exists) {
    throw new HttpsError('not-found', 'Opportunity not found.');
  }

  const now = admin.firestore.Timestamp.now();
  const editorName = request.auth.token.name || request.auth.token.email || 'Desk Editor';

  const statusMap: Record<string, string> = {
    approve_publish: 'published',
    reject: 'rejected',
    archive_expired: 'archived',
  };

  const patch: Record<string, unknown> = {};
  if (updates && typeof updates === 'object') {
    if (typeof updates.title === 'string') patch.title = updates.title;
    if (typeof updates.organisation === 'string') patch.organisation = updates.organisation;
    if (typeof updates.plainSummary === 'string') patch.plainSummary = updates.plainSummary;
    if (typeof updates.officialUrl === 'string') patch.officialUrl = updates.officialUrl;
  }

  if (statusMap[action]) {
    patch.status = statusMap[action];
  }

  if (proof && typeof proof === 'object') {
    patch.proof = {
      ...proof,
      lastChecked: now,
      checkedBy: editorName,
    };
  }

  if (typeof scamAlertNote === 'string' && scamAlertNote.trim()) {
    patch.scamAlertNote = scamAlertNote.trim();
  }

  await oppRef.update(patch);
  await db.collection('auditLog').add({
    opportunityId,
    opportunityTitle: (updates?.title as string) || oppSnap.data()?.title || 'Listing',
    editorId: request.auth.uid,
    editorName,
    action,
    details: scamAlertNote || `Editor set status via ${action}`,
    timestamp: now,
  });

  return { ok: true, status: patch.status ?? oppSnap.data()?.status };
});

export const onScamReportCreated = onDocumentCreated(
  'scamReports/{reportId}',
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    const report = snap.data();
    const db = admin.firestore();
    await db.collection('auditLog').add({
      opportunityId: report.opportunityId,
      opportunityTitle: report.opportunityTitle ?? 'Reported listing',
      editorId: report.reporterId,
      editorName: 'Community Member',
      action: 'confirm_scam',
      details: `User scam report submitted: ${report.reason}`,
      timestamp: admin.firestore.Timestamp.now(),
    });
  }
);
