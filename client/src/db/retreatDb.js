import Dexie from 'dexie';

export const retreatDb = new Dexie('MunsiyariRetreat2026DB');

retreatDb.version(2).stores({
  participants: '_id, mobileNumber, fullName, isCoordinator',
  itinerary: '_id, dayNumber',
  emergencyContacts: '_id, category, priority',
  touristPlaces: '_id, category, name',
  coordinators: '_id, name',
  tasks: '_id, coordinator, status',
  announcements: '_id, createdAt',
  localNotes: 'dayNumber, updatedAt',
  pendingSync: '++id, operationId, type, status, createdAt',
  lastGps: 'key',
  vehicle: 'key',
  meta: 'key',
});

export async function setLastSynced() {
  await retreatDb.meta.put({ key: 'lastSynced', value: new Date().toISOString() });
}

export async function getLastSynced() {
  const row = await retreatDb.meta.get('lastSynced');
  return row?.value || null;
}

export async function cacheCollection(tableName, items) {
  if (!Array.isArray(items)) return;
  await retreatDb.transaction('rw', retreatDb[tableName], async () => {
    await retreatDb[tableName].clear();
    if (items.length > 0) {
      await retreatDb[tableName].bulkPut(items);
    }
  });
  await setLastSynced();
}
