// Copyright 2026 Leon Xia. MIT License.

/** @fileoverview Sends contact messages through the site's Worker. */

import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  type Signal,
  type WritableSignal,
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  inject,
  Injector,
  signal,
} from '@angular/core';
import {
  email,
  form,
  FormField,
  FormRoot,
  maxLength,
  validate,
  readonly,
  required,
} from '@angular/forms/signals';
import type { FieldTree, TreeValidationResult } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  CONTACT_PATH,
  CONTACT_THANKS_PATH,
  MAX_EMAIL_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PROJECT_INFO_LENGTH,
  MIN_NAME_LENGTH,
  type ContactSubmission,
} from '../../../shared/contact';
import { Seo } from '../../core/seo';

const DELIVERY_MESSAGE = 'We could not send your message. Please try again.';

const EMPTY_CONTACT: ContactSubmission = {
  fullName: '',
  email: '',
  projectInfo: '',
};

function fieldError(field: FieldTree<string>): string | null {
  const state = field();
  if (!state.touched() || !state.invalid()) {
    return null;
  }
  return state.errors()[0]?.message ?? null;
}

/** Contact page with a signal form. */
@Component({
  selector: 'app-contact',
  templateUrl: './contact.html',
  styleUrl: './contact.scss',
  imports: [FormField, FormRoot],
})
export class Contact {
  private readonly seo = inject(Seo);
  private readonly http = inject(HttpClient);
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly model = signal(EMPTY_CONTACT);

  protected readonly contactPath: string = CONTACT_PATH;
  protected readonly deliveryError: WritableSignal<string> = signal('');

  protected readonly contactForm: FieldTree<ContactSubmission> = form(
    this.model,
    (path) => {
      readonly(path, { when: ({ state }) => state.submitting() });
      required(path.fullName, { message: 'Enter your name.' });
      validate(path.fullName, ({ value }) =>
        value() && value().trim().length < MIN_NAME_LENGTH
          ? { kind: 'nameLength', message: 'Use at least 2 characters.' }
          : null
      );
      maxLength(path.fullName, MAX_NAME_LENGTH, {
        message: 'Use at most 100 characters.',
      });
      required(path.email, { message: 'Enter your email.' });
      email(path.email, { message: 'Enter a valid email address.' });
      maxLength(path.email, MAX_EMAIL_LENGTH, {
        message: 'Use at most 254 characters.',
      });
      required(path.projectInfo, {
        message: 'Tell me what I can do for you.',
      });
      validate(path.projectInfo, ({ value }) =>
        value() && !value().trim()
          ? { kind: 'blankMessage', message: 'Tell me what I can do for you.' }
          : null
      );
      maxLength(path.projectInfo, MAX_PROJECT_INFO_LENGTH, {
        message: 'Use at most 2000 characters.',
      });
    },
    {
      submission: {
        action: () => this.sendMessage(),
        onInvalid: ({ fullName, email, projectInfo }) => {
          this.deliveryError.set('');
          const firstInvalid = [fullName(), email(), projectInfo()].find(
            (field) => field.invalid()
          );
          if (firstInvalid) {
            afterNextRender(
              { write: () => firstInvalid.focusBoundControl() },
              { injector: this.injector }
            );
          }
        },
      },
    }
  );

  protected readonly nameError: Signal<string | null> = computed(() =>
    fieldError(this.contactForm.fullName)
  );

  protected readonly emailError: Signal<string | null> = computed(() =>
    fieldError(this.contactForm.email)
  );

  protected readonly projectError: Signal<string | null> = computed(() =>
    fieldError(this.contactForm.projectInfo)
  );

  constructor() {
    this.seo.setPageSeo('contact');
  }

  private async sendMessage(): Promise<TreeValidationResult> {
    const draft = this.model();
    this.deliveryError.set('');
    try {
      const response = await firstValueFrom(
        this.http.post(CONTACT_PATH, draft, {
          observe: 'response',
          timeout: 15_000,
        })
      );
      if (response.status !== 204) {
        this.deliveryError.set(DELIVERY_MESSAGE);
        return;
      }
    } catch (error: unknown) {
      const status = error instanceof HttpErrorResponse ? error.status : 0;
      if (status === 429) {
        this.deliveryError.set(
          'Too many attempts. Please try again in a minute.'
        );
      } else if (status === 400) {
        this.deliveryError.set(
          'Check your name, email address, and message, then try again.'
        );
      } else {
        this.deliveryError.set(DELIVERY_MESSAGE);
      }
      return;
    }

    if (!this.destroyRef.destroyed && this.model() === draft) {
      this.contactForm().reset(EMPTY_CONTACT);
      await this.router.navigateByUrl(CONTACT_THANKS_PATH, {
        replaceUrl: true,
      });
    }
  }
}
