import * as admin from 'firebase-admin';
import { onSchedule } from 'firebase-functions/v2/scheduler';

/**
 * Scheduled Cloud Function: checks savedOpportunities with deadlines
 * within the next 48 hours and records deadline reminder notifications.
 */
export const sendDeadlineReminders = onSchedule('every 60 minutes', async () => {
  const db = admin.firestore();
  const nowMs = Date.now();
  const in48Hours = admin.firestore.Timestamp.fromMillis(nowMs + 48 * 60 * 60 * 1000);
  const nowTs = admin.firestore.Timestamp.now();

  const dueSoonSnap = await db
    .collection('savedOpportunities')
    .where('reminderSent', '==', false)
    .where('deadline', '<=', in48Hours)
    .where('deadline', '>=', nowTs)
    .get();

  if (dueSoonSnap.empty) return;

  const batch = db.batch();
  for (const docSnap of dueSoonSnap.docs) {
    const data = docSnap.data();
    batch.update(docSnap.ref, { reminderSent: true });

    const notifRef = db.collection('notifications').doc();
    batch.set(notifRef, {
      userId: data.userId,
      opportunityId: data.opportunityId,
      message: `Reminder: "${data.opportunityTitle}" closes within 48 hours. Apply via the official link before it expires.`,
      read: false,
      createdAt: nowTs,
    });
  }

  await batch.commit();
});
