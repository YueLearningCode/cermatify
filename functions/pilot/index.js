import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { createPilotService, PilotError } from './service.js';

const app = initializeApp();
const service = createPilotService(getFirestore(app));
// This entrypoint is referenced only by firebase.pilot.json, never the release backend.
export const mentoringPilot = onCall({ region: 'asia-southeast2' }, async request => {
  if (!request.auth || request.auth.token.firebase?.sign_in_provider === 'anonymous') {
    throw new HttpsError('unauthenticated', 'Masuk dengan akun pilot terlebih dahulu.');
  }
  try {
    return await service.execute(request.auth.uid, request.data);
  } catch (error) {
    // Do not log request data, proposal context, preparation notes or meeting URLs.
    if (error instanceof PilotError) throw new HttpsError(error.code, error.message);
    throw new HttpsError('internal', 'Permintaan pilot belum dapat diproses. Muat ulang dan coba lagi.');
  }
});
