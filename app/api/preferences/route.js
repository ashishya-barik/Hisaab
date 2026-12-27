import { ObjectId } from 'mongodb';
import { route, ok, fail, readJson } from '@/lib/api';
import { getDb } from '@/lib/db';
import { CURRENCIES } from '@/lib/format';

// Currency and income type chosen in Settings
export const PATCH = route(async (request, { session }) => {
  const b = await readJson(request);
  const set = {};
  if ('currency' in b) {
    if (!CURRENCIES.some((c) => c.code === b.currency)) return fail('Unknown currency.');
    set.currency = b.currency;
  }
  if ('incomeMode' in b) {
    if (!['salary', 'daily'].includes(b.incomeMode)) return fail('Income type must be fixed salary or daily wage.');
    set.incomeMode = b.incomeMode;
  }
  if (!Object.keys(set).length) return fail('Nothing to update.');
  await (await getDb()).collection('users').updateOne({ _id: new ObjectId(session.user.id) }, { $set: { ...set, updatedAt: new Date() } });
  return ok(set);
});