// Copyright 2026 Leon Xia. MIT License.

import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { assert, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Contact } from './contact';
import { ContactThanks } from './contact-thanks';

describe('Contact', () => {
  let component: Contact;
  let fixture: ComponentFixture<Contact>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Contact],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'contact/thank-you', component: ContactThanks },
        ]),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Contact);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display heading', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const heading = compiled.querySelector('.contact__heading');
    expect(heading?.textContent).toBe('Contact');
    expect(compiled.querySelector('.contact__prompt')?.textContent).toBe(
      'What are you working on?'
    );
  });

  it('should display contact form', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const form = compiled.querySelector('.contact__form');
    expect(form).toBeTruthy();
  });

  it('should have all required form fields', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('#full-name')).toBeTruthy();
    expect(compiled.querySelector('#email')).toBeTruthy();
    expect(compiled.querySelector('#project-info')).toBeTruthy();
  });

  it('should have submit button', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const submitBtn = compiled.querySelector('.contact__submit');
    expect(submitBtn).toBeTruthy();
    expect(submitBtn?.textContent?.trim()).toBe('Send');
    expect(submitBtn?.hasAttribute('disabled')).toBe(false);
    expect(compiled.querySelector('.contact__actions a')).toBeNull();
  });

  it('starts with empty required fields and no visible errors', () => {
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelectorAll(':required:invalid')).toHaveLength(3);
    expect(host.querySelectorAll('[aria-invalid="true"]')).toHaveLength(0);
  });

  it('describes and focuses the invalid name field after an empty submission', async () => {
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.requestSubmit();
    await fixture.whenStable();

    expect(
      form.querySelector('#full-name-error:not(.visually-hidden)')?.textContent
    ).toContain('Enter your name.');
    const invalid = form.querySelectorAll('[aria-invalid="true"]');
    expect(invalid).toHaveLength(3);
    for (const field of invalid) {
      const id = field.getAttribute('aria-describedby');
      expect(id).toBe(field.id + '-error');
      expect(
        form.querySelector('#' + id + ':not(.visually-hidden)')?.textContent
      ).toBeTruthy();
    }
    expect(document.activeElement).toBe(form.querySelector('#full-name'));
    expect(document.activeElement?.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement?.getAttribute('aria-describedby')).toBe(
      'full-name-error'
    );
  });

  it('checks name and message after trimming as the Worker does', async () => {
    const host: HTMLElement = fixture.nativeElement;
    const form = host.querySelector('form');
    assert.isNotNull(form);
    for (const [id, value] of [
      ['full-name', ' A '],
      ['email', 'visitor@example.com'],
      ['project-info', '   '],
    ]) {
      const field = form.elements.namedItem(id);
      assert.ok(
        field instanceof HTMLInputElement ||
          field instanceof HTMLTextAreaElement
      );
      field.value = value;
      field.dispatchEvent(new Event('input'));
    }
    form.requestSubmit();
    http.expectNone('/api/contact');
    await fixture.whenStable();
    expect(host.querySelector('#full-name-error')?.textContent).toContain(
      'at least 2'
    );
    expect(host.querySelector('#project-info-error')?.textContent).toContain(
      'Tell me'
    );
  });

  function fillContactForm(): {
    form: HTMLFormElement;
    name: HTMLInputElement;
    email: HTMLInputElement;
    message: HTMLTextAreaElement;
  } {
    const host = fixture.nativeElement as HTMLElement;
    const form = host.querySelector('form');
    assert.isNotNull(form);
    const name = form.querySelector<HTMLInputElement>('#full-name');
    const email = form.querySelector<HTMLInputElement>('#email');
    const message = form.querySelector<HTMLTextAreaElement>('#project-info');

    assert.isNotNull(name);
    assert.isNotNull(email);
    assert.isNotNull(message);
    for (const [field, value] of [
      [name, 'Example Visitor'],
      [email, 'visitor@example.com'],
      [message, 'Project details'],
    ] as const) {
      field.value = value;
      field.dispatchEvent(new Event('input'));
    }
    return { form, name, email, message };
  }

  it.each([0, 200, 503])(
    'keeps the draft when delivery cannot be confirmed (status %s)',
    async (status) => {
      const { form, message } = fillContactForm();
      form.requestSubmit();
      const request = http.expectOne('/api/contact');
      expect(request.request.timeout).toBe(15_000);
      if (status === 0) {
        request.error(new ProgressEvent('error'));
      } else {
        request.flush(null, {
          status,
          statusText: status === 200 ? 'OK' : 'Unavailable',
        });
      }
      await fixture.whenStable();

      expect(message.value).toBe('Project details');
      expect(message.readOnly).toBe(false);
      expect(
        form.querySelector('[role="alert"]:not(.visually-hidden)')?.textContent
      ).toContain('Delivery is unconfirmed');
      expect(form.querySelector('[role="alert"]')?.textContent).toContain(
        'duplicate'
      );
      expect(TestBed.inject(Router).url).not.toBe('/contact/thank-you');
      http.expectNone('/api/contact');
    }
  );

  it('keeps a rejected draft editable without suggesting it was sent', async () => {
    const { form, message } = fillContactForm();
    form.requestSubmit();
    http
      .expectOne('/api/contact')
      .flush(null, { status: 400, statusText: 'Bad Request' });
    await fixture.whenStable();
    expect(
      form.querySelector('[role="alert"]:not(.visually-hidden)')?.textContent
    ).toContain('Check your name');
    expect(message.value).toBe('Project details');
    expect(message.readOnly).toBe(false);
    http.expectNone('/api/contact');
  });

  it.each(['cancelled', 'failed'])(
    'retries only the confirmation when navigation is %s after a 204',
    async (reason) => {
      const router = TestBed.inject(Router);
      const path = 'contact/thank-you';
      router.resetConfig([
        {
          path,
          canActivate: [() => reason !== 'cancelled'],
          loadComponent: () =>
            Promise.reject(new Error('Confirmation unavailable')),
        },
      ]);
      const { form, message } = fillContactForm();
      form.requestSubmit();
      http
        .expectOne('/api/contact')
        .flush(null, { status: 204, statusText: 'No Content' });
      await fixture.whenStable();

      const button = form.querySelector('button');
      assert.isNotNull(button);
      expect(button.textContent?.trim()).toBe('View confirmation');
      expect(form.querySelector('[role="alert"]')?.textContent).toContain(
        'Your message was sent.'
      );
      expect(message.readOnly).toBe(true);
      expect(message.value).toBe('Project details');
      expect(router.url).not.toBe('/contact/thank-you');
      router.resetConfig([{ path, component: ContactThanks }]);
      button.click();
      await fixture.whenStable();

      expect(router.url).toBe('/contact/thank-you');
      http.expectNone('/api/contact');
    }
  );

  it('keeps the draft when rate limited and navigates after a successful retry', async () => {
    const host: HTMLElement = fixture.nativeElement;
    const { form, name, email, message } = fillContactForm();
    form.requestSubmit();
    const firstRequest = http.expectOne({
      method: 'POST',
      url: '/api/contact',
    });
    expect(firstRequest.request.body).toEqual({
      fullName: 'Example Visitor',
      email: 'visitor@example.com',
      projectInfo: 'Project details',
    });
    TestBed.tick();
    expect([name, email, message].every((field) => field.readOnly)).toBe(true);
    expect(host.querySelector('button')?.textContent?.trim()).toBe('Sending…');
    form.requestSubmit();
    http.expectNone('/api/contact');
    firstRequest.flush(null, { status: 429, statusText: 'Too Many Requests' });
    await fixture.whenStable();
    expect(message.value).toBe('Project details');
    expect(message.readOnly).toBe(false);
    expect(host.querySelector('button')?.textContent?.trim()).toBe('Send');
    expect(
      host.querySelector('button')?.classList.contains('contact__submit--error')
    ).toBe(true);
    expect(
      host.querySelector('[role="alert"]:not(.visually-hidden)')?.textContent
    ).toContain('Too many attempts');

    form.requestSubmit();
    http
      .expectOne('/api/contact')
      .flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();
    expect(message.value).toBe('');
    expect(
      host.querySelector('button')?.classList.contains('contact__submit--error')
    ).toBe(false);
    expect(TestBed.inject(Router).url).toBe('/contact/thank-you');
  });
});
