import { frozenCopy } from './contracts.mjs';

export function createMemoryFixture() {
  const actors = new WeakSet(), values = new WeakMap(), assembled = new WeakMap();
  const learnerA = Object.freeze({}), learnerB = Object.freeze({});
  actors.add(learnerA); actors.add(learnerB);
  const authorised = (handle) => Boolean(handle && typeof handle === 'object' && actors.has(handle));
  return {
    learnerA, learnerB,
    save(handle, preference) {
      if (!authorised(handle)) return { status: 'denied' };
      if (!['short', 'detailed'].includes(preference)) return { status: 'invalid_preference' };
      values.set(handle, preference);
      assembled.delete(handle);
      return { status: 'saved' };
    },
    context(handle) {
      if (!authorised(handle)) return null;
      const result = frozenCopy({ preference: values.get(handle) ?? null });
      assembled.set(handle, result);
      return result;
    },
    clear(handle) {
      if (!authorised(handle)) return { status: 'denied' };
      values.delete(handle); assembled.delete(handle);
      return { status: 'cleared' };
    },
    inspect(handle) {
      if (!authorised(handle)) return null;
      return frozenCopy({ saved: values.get(handle) ?? null, cached: assembled.get(handle) ?? null });
    },
  };
}
