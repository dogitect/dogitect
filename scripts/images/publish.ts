// Copyright 2026 Leon Xia. MIT License.

import { digest, type Master } from './manifest';

export interface Publication {
  get(key: string): Promise<Response>;
  put(master: Master): Promise<void>;
}

async function verified(response: Response, master: Master): Promise<boolean> {
  if (response.status === 404) {
    await response.body?.cancel();
    return false;
  }
  if (
    response.status !== 200 ||
    response.headers.get('content-type') !== 'image/avif' ||
    digest(new Uint8Array(await response.arrayBuffer())) !== master.sha256
  ) {
    throw new Error(
      'Unexpected object at ' + master.key + ' (HTTP ' + response.status + ')'
    );
  }
  return true;
}

/** Existing versions remain addressable even if publication stops midway. */
export async function publishMasters(
  entries: readonly Master[],
  store: Publication
): Promise<void> {
  for (const entry of entries) {
    if (await verified(await store.get(entry.key), entry)) {
      continue;
    }
    await store.put(entry);
    if (!(await verified(await store.get(entry.key), entry))) {
      throw new Error('Missing uploaded image: ' + entry.key);
    }
  }
}
