// Copyright 2026 Leon Xia. MIT License.

import type { RateLimit, SendEmail } from '@cloudflare/workers-types';
import {
  MAX_EMAIL_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PROJECT_INFO_LENGTH,
  MIN_NAME_LENGTH,
  type ContactSubmission,
} from '../src/shared/contact';

const CONTACT_FROM = 'contact@mail.dogitect.com';
const CONTACT_TO = 'leonxia@dogitect.com';
const MAX_BODY_BYTES = 16 * 1024;
const BODY_TIMEOUT_MS = 5000;
const CONTACT_EMAIL =
  /^[a-z0-9!#$%&'*+/=?^_`{|}~.-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i;

/** Mail and rate limit bindings required to accept a contact request. */
export interface ContactBindings {
  readonly CONTACT_EMAIL: SendEmail;
  readonly CONTACT_IP_LIMIT: RateLimit;
  readonly CONTACT_SEND_LIMIT: RateLimit;
}

/** Checks the request origin, input and rate limits before sending a message. */
export async function handleContact(
  request: Request,
  url: URL,
  env: Partial<ContactBindings>
): Promise<Response> {
  if (request.method !== 'POST') {
    return reject(405, { Allow: 'POST' });
  }

  const fetchSite = request.headers.get('Sec-Fetch-Site');
  if (
    request.headers.get('Origin') !== url.origin ||
    (fetchSite !== null && fetchSite !== 'same-origin')
  ) {
    return reject(403);
  }

  const contentType = request.headers.get('Content-Type')?.split(';', 1)[0];
  if (contentType?.trim().toLowerCase() !== 'application/json') {
    return reject(415);
  }

  if (Number(request.headers.get('Content-Length')) > MAX_BODY_BYTES) {
    return reject(413);
  }

  try {
    const {
      CONTACT_EMAIL: email,
      CONTACT_IP_LIMIT: ipLimit,
      CONTACT_SEND_LIMIT: sendLimit,
    } = env;
    if (!email || !ipLimit || !sendLimit) {
      return reject(503);
    }

    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    if (!(await ipLimit.limit({ key: ip })).success) {
      return reject(429, { 'Retry-After': '60' });
    }

    const body = await readBody(request);
    if (typeof body === 'number') {
      return reject(body);
    }

    const submission = parseSubmission(body);
    if (!submission) {
      return reject(400);
    }
    if (!(await sendLimit.limit({ key: 'contact' })).success) {
      return reject(429, { 'Retry-After': '60' });
    }

    await email.send({
      from: { email: CONTACT_FROM, name: 'DOGITECT Contact' },
      to: CONTACT_TO,
      replyTo: submission.email,
      subject: `New contact message from ${submission.fullName}(${submission.email})`,
      text: `Name: ${submission.fullName}\nEmail: ${submission.email}\n\n${submission.projectInfo}`,
    });
    return new Response(null, {
      status: 204,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    // Binding errors can include addresses or message details.
    // eslint-disable-next-line no-console -- Log the failure without form data.
    console.error('Contact submission failed');
    return reject(503);
  }
}

function reject(status: number, headers?: Record<string, string>): Response {
  return new Response(null, {
    status,
    headers: { ...headers, 'Cache-Control': 'no-store' },
  });
}

async function readBody(request: Request): Promise<string | 400 | 408 | 413> {
  if (!request.body) {
    return 400;
  }

  const reader = request.body.getReader();
  const bytes = new Uint8Array(MAX_BODY_BYTES);
  let size = 0;
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    void reader.cancel().catch(() => undefined);
  }, BODY_TIMEOUT_MS);

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (timedOut) {
        return 408;
      }
      if (done) {
        return new TextDecoder('utf-8', {
          fatal: true,
          ignoreBOM: false,
        }).decode(bytes.subarray(0, size));
      }
      if (value.byteLength > MAX_BODY_BYTES - size) {
        void reader.cancel().catch(() => undefined);
        return 413;
      }
      bytes.set(value, size);
      size += value.byteLength;
    }
  } catch {
    return timedOut ? 408 : 400;
  } finally {
    clearTimeout(timeout);
    reader.releaseLock();
  }
}

function parseSubmission(body: string): ContactSubmission | null {
  let value: unknown;
  try {
    value = JSON.parse(body);
  } catch {
    return null;
  }

  if (
    typeof value !== 'object' ||
    value === null ||
    !('fullName' in value) ||
    typeof value.fullName !== 'string' ||
    !('email' in value) ||
    typeof value.email !== 'string' ||
    !('projectInfo' in value) ||
    typeof value.projectInfo !== 'string' ||
    Object.keys(value).length !== 3
  ) {
    return null;
  }

  const fullName = value.fullName.trim();
  const projectInfo = value.projectInfo.trim();
  const email = value.email.trim();
  const localPart = email.split('@', 1)[0] ?? '';
  if (
    fullName.length < MIN_NAME_LENGTH ||
    fullName.length > MAX_NAME_LENGTH ||
    !projectInfo ||
    projectInfo.length > MAX_PROJECT_INFO_LENGTH ||
    email.length > MAX_EMAIL_LENGTH ||
    localPart.length > 64 ||
    localPart.startsWith('.') ||
    localPart.endsWith('.') ||
    localPart.includes('..') ||
    !CONTACT_EMAIL.test(email) ||
    /[\r\n]/.test(value.email) ||
    /[\p{Cc}\p{Zl}\p{Zp}]/u.test(value.fullName)
  ) {
    return null;
  }
  return { fullName, email, projectInfo };
}
