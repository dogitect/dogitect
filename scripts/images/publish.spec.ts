// Copyright 2026 Leon Xia. MIT License.

import { describe, expect, it } from 'vitest';
import { masterEntry } from './manifest';
import { publishMasters, type Publication } from './publish';

const bytes = new Uint8Array([1, 2, 3]);
const first = masterEntry('images/first.avif', bytes);
const second = masterEntry('images/second.avif', bytes);

function fakeStore(): Publication & { objects: Map<string, Uint8Array> } {
  const objects = new Map<string, Uint8Array>();
  return {
    objects,
    async get(key) {
      const data = objects.get(key);
      return data
        ? new Response(new Uint8Array(data), {
            headers: { 'Content-Type': 'image/avif' },
          })
        : new Response(null, { status: 404 });
    },
    async put(entry) {
      objects.set(entry.key, bytes);
    },
  };
}

describe('publishing immutable image masters', () => {
  it('leaves the active version intact on partial failure and resumes without rewriting objects', async () => {
    const store = fakeStore();
    const active = masterEntry(first.path, new Uint8Array([4]));
    store.objects.set(active.key, new Uint8Array([4]));
    const writes: string[] = [];
    let fail = true;
    const put = store.put;
    store.put = async (entry) => {
      writes.push(entry.key);
      if (fail && entry === second) {
        throw new Error('Interrupted');
      }
      await put(entry);
    };
    await expect(publishMasters([first, second], store)).rejects.toThrow(
      'Interrupted'
    );
    expect(store.objects.get(active.key)).toEqual(new Uint8Array([4]));
    fail = false;
    await publishMasters([first, second], store);
    expect(writes).toEqual([first.key, second.key, second.key]);
    // If the Worker switch fails, its previous manifest still references these bytes.
    expect(store.objects.get(active.key)).toEqual(new Uint8Array([4]));
  });
  it('rejects stale bytes with the expected MIME type before and after uploading', async () => {
    const store = fakeStore();
    let writes = 0;
    store.put = async (entry) => {
      writes++;
      store.objects.set(entry.key, new Uint8Array([0]));
    };
    await expect(publishMasters([first], store)).rejects.toThrow(
      'Unexpected object'
    );
    await expect(publishMasters([first], store)).rejects.toThrow(
      'Unexpected object'
    );
    expect(writes).toBe(1);
  });
  it('does not treat an unavailable CDN as a missing file', async () => {
    const store = fakeStore();
    store.get = async () => new Response(null, { status: 503 });
    await expect(publishMasters([first], store)).rejects.toThrow('503');
    expect(store.objects.size).toBe(0);
  });
});
