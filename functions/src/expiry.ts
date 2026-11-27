import * as admin from 'firebase-admin';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onCall, HttpsError } from 'firebase-functions/v2/https';

function getDb() {
  return admin.firestore();
}

export async function runExpirySweep(triggeredBy: string, targetOpportunityId?: string) {
  const db = getDb();
  const now = admin.firestore.Timestamp.now();

  let docsToExpire: admin.firestore.QueryDocumentSnapshot[] = [];

  if (targetOpportunityId) {
    const snap = await db.collection('opportunities').doc(targetOpportunityId).get();
    if (snap.exists && snap.data()?.status === 'published') {
      // Force deadline to past for live demo simulation
      await snap.ref.update({
        deadline: admin.firestore.Timestamp.fromMillis(Date.now() - 60_000),
      });
      const updated = await snap.ref.get();
      docsToExpire = [updated as admin.firestore.QueryDocumentSnapshot];
    }
  } else {
    const expiredSnap = await db
      .collection('opportunities')
      .where('status', '==', 'published')
      .where('deadline', '<', now)
      .get();
    docsToExpire = expiredSnap.docs;
  }

  if (docsToExpire.length === 0) {
    return { archivedCount: 0, notifiedUsers: 0, archivedIds: [] as string[] };
  }

  const batch = db.batch();
  const archivedIds: string[] = [];
  let notifiedUsers = 0;

  for (const docSnap of docsToExpire) {
    const data = docSnap.data();
    archivedIds.push(docSnap.id);

    batch.update(docSnap.ref, { status: 'archived' });

    const auditRef = db.collection('auditLog').doc();
    batch.set(auditRef, {
      opportunityId: docSnap.id,
      opportunityTitle: data.title ?? 'Untitled',
      editorId: triggeredBy,
      editorName: triggeredBy === 'system-scheduler' ? 'Auto-Expiry Scheduler' : 'Admin Demo Trigger',
      action: 'archive_expired',
      details: 'Deadline passed; listing automatically archived and removed from public discovery.',
      timestamp: now,
    });

    // Notify users who saved this opportunity
    const savedSnap = await db
      .collection('savedOpportunities')
      .where('opportunityId', '==', docSnap.id)
      .where('expiryNotified', '==', false)
      .get();

    for (const savedDoc of savedSnap.docs) {
      const savedData = savedDoc.data();
      batch.update(savedDoc.ref, { expiryNotified: true });

      const notifRef = db.collection('notifications').doc();
      batch.set(notifRef, {
        userId: savedData.userId,
        opportunityId: docSnap.id,
        message: `Expired: "${data.title ?? 'Saved opportunity'}" has passed its deadline and was archived.`,
        read: false,
        createdAt: now,
      });
      notifiedUsers += 1;
    }
  }

  await batch.commit();
  return { archivedCount: archivedIds.length, notifiedUsers, archivedIds };
}

/**
 * Scheduled Cloud Function: runs every 5 minutes in demo mode
 * to archive past-deadline listings and notify users who saved them.
 */
export const scheduledExpireOpportunities = onSchedule('every 5 minutes', async () => {
  await runExpirySweep('system-scheduler');
});

/**
 * Admin/Editor callable to trigger expiry immediately during a live demo.
 */
export const simulateExpiryNow = onCall({ enforceAppCheck: false }, async (request) => {
  const role = request.auth?.token?.role;
  if (!request.auth || (role !== 'admin' && role !== 'editor')) {
    throw new HttpsError('permission-denied', 'Only editors or admins can simulate expiry.');
  }

  const targetOpportunityId =
    typeof request.data?.opportunityId === 'string'
      ? request.data.opportunityId.trim()
      : undefined;

  return runExpirySweep(request.auth.uid, targetOpportunityId);
});
