// Copyright 2026 Leon Xia. MIT License.

/** Worker endpoint for JSON contact submissions. */
export const CONTACT_PATH = '/api/contact';
/** Confirmation route for accepted messages. */
export const CONTACT_THANKS_PATH = '/contact/thank-you';
/** Minimum name length after trimming whitespace. */
export const MIN_NAME_LENGTH = 2;
/** Upper bound shared by the name field and Worker. */
export const MAX_NAME_LENGTH = 100;
/** Maximum length of a reply address. */
export const MAX_EMAIL_LENGTH = 254;
/** Maximum length of the visitor’s message. */
export const MAX_PROJECT_INFO_LENGTH = 2000;

/** JSON fields exchanged by the contact form and Worker. */
export interface ContactSubmission {
  fullName: string;
  email: string;
  projectInfo: string;
}
