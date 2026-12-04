import {Timestamp, FieldPath} from 'firebase-admin/firestore';
import {eligibleOrder, groupId} from './policy.js';

export class AttachmentWorker {
  constructor(service) { this.service = service; this.running = null; }
  tick() {
    if (!this.running) this.running = this.run().finally(() => { this.running = null; });
    return this.running;
  }
  async run() {
    const {db} = this.service, cursorRef = db.doc('driveAttachmentWorker/approvals');
    let cursor = (await cursorRef.get()).data();
    for (let page = 0; page < 20; page++) {
      let query = db.collection('orders').where('approvedAt','>=',new Timestamp(0,0))
        .orderBy('approvedAt').orderBy(FieldPath.documentId()).limit(100);
      if (cursor?.approvedAt && cursor.orderId) query = query.startAfter(cursor.approvedAt, cursor.orderId);
      const batch = await query.get();
      for (const doc of batch.docs) {
        const order = doc.data();
        if (eligibleOrder(order)) await this.service.reconcileGroup(groupId(order));
        cursor = {approvedAt: order.approvedAt, orderId: doc.id};
      }
      if (batch.size) await cursorRef.set(cursor);
      if (batch.size < 100) break;
    }
    return this.service.cleanup();
  }
  start(onResult = () => {}, onFailure = () => {}) {
    const run = () => this.tick().then(onResult, onFailure);
    run();
    this.timer = setInterval(run, 60000);
    return () => clearInterval(this.timer);
  }
}
