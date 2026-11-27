import * as admin from 'firebase-admin';
import { SEED_OPPORTUNITIES, SEED_QUESTIONS } from '../../src/data/seedOpportunities';

if (!admin.apps.length) {
  admin.initializeApp({
    projectId: process.env.GCLOUD_PROJECT || 'demo-openpath',
  });
}

async function seed() {
  const db = admin.firestore();
  const batch = db.batch();

  for (const opp of SEED_OPPORTUNITIES) {
    const { id, ...rest } = opp;
    const ref = db.collection('opportunities').doc(id);
    batch.set(ref, {
      ...rest,
      deadline: admin.firestore.Timestamp.fromDate(new Date(opp.deadline)),
      createdAt: admin.firestore.Timestamp.fromDate(new Date(opp.createdAt)),
      proof: {
        ...opp.proof,
        lastChecked: opp.proof.lastChecked
          ? admin.firestore.Timestamp.fromDate(new Date(opp.proof.lastChecked))
          : null,
      },
    });
  }

  for (const q of SEED_QUESTIONS) {
    const { id, ...rest } = q;
    const ref = db.collection('questions').doc(id);
    batch.set(ref, {
      ...rest,
      createdAt: admin.firestore.Timestamp.fromDate(new Date(q.createdAt)),
    });
  }

  await batch.commit();
  console.log(
    `Seeded ${SEED_OPPORTUNITIES.length} opportunities and ${SEED_QUESTIONS.length} questions.`
  );
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
