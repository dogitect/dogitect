// Copyright 2026 Leon Xia. MIT License.

import {
  DeferBlockBehavior,
  DeferBlockState,
  TestBed,
} from '@angular/core/testing';
import { assert, describe, expect, it } from 'vitest';
import { Projects } from './projects';

describe('Projects', () => {
  it.each(['error', 'escape', 'pagehide'])(
    'restores keyboard activation after a pending performance ends with %s',
    async (reason) => {
      TestBed.configureTestingModule({
        deferBlockBehavior: DeferBlockBehavior.Manual,
      });
      const fixture = TestBed.createComponent(Projects);
      await fixture.whenStable();
      const host: HTMLElement = fixture.nativeElement;
      const card = host.querySelector<HTMLButtonElement>(
        'button[aria-expanded="false"]'
      );
      const link = host.querySelector<HTMLAnchorElement>('a');
      assert.isNotNull(card);
      assert.isNotNull(link);
      card.focus();
      const press = (target: HTMLElement, key: string): boolean =>
        target.dispatchEvent(
          new KeyboardEvent('keydown', {
            key,
            bubbles: true,
            cancelable: true,
          })
        );
      for (const key of 'Shakespeare') {
        press(card, key);
      }
      expect(press(card, 'Enter')).toBe(false);
      expect(press(card, ' ')).toBe(false);
      const [stage] = await fixture.getDeferBlocks();
      if (reason === 'error') {
        await stage.render(DeferBlockState.Error);
      } else if (reason === 'escape') {
        press(card, 'Escape');
      } else {
        window.dispatchEvent(new Event('pagehide'));
      }
      await fixture.whenStable();

      expect(host.querySelector('app-stage')).toBeNull();
      expect(press(card, 'Enter')).toBe(true);
      expect(press(card, ' ')).toBe(true);
      expect(press(link, 'Enter')).toBe(true);
      expect(document.activeElement).toBe(card);
    }
  );

  it('shows the first of five projects and exposes only its visit link', async () => {
    const fixture = TestBed.createComponent(Projects);
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('h1')?.textContent).toBe('Projects');
    const cards = host.querySelectorAll('article');
    const expected = [
      ['Arcus', 'Beta'],
      ['Krios', 'Alpha'],
      ['Serio', 'Alpha'],
      ['Pinax', 'Beta'],
      ['Rune', 'Beta'],
    ];
    expect(cards).toHaveLength(expected.length);
    for (const [index, card] of cards.entries()) {
      const [title, status] = expected[index];
      const slug = title.toLowerCase();
      const toggle = card.querySelector('button');
      expect(toggle?.textContent).toContain(title);
      expect(toggle?.querySelector('img')).toBeNull();
      expect(toggle?.querySelector('.project__name')?.textContent).toBe(title);
      expect(toggle?.getAttribute('aria-expanded')).toBe(String(index === 0));
      expect(
        toggle?.querySelector('.project__status')?.textContent?.trim()
      ).toBe(status);
      const panel = card.querySelector<HTMLElement>('[id]');
      expect(panel?.id).toBe(toggle?.getAttribute('aria-controls'));
      expect(panel?.inert).toBe(index !== 0);
      expect(panel?.querySelector('p')?.textContent?.trim()).toBeTruthy();
      const visit = panel?.querySelector('a');
      expect(visit?.textContent).toContain('Visit Project');
      expect(visit?.href).toBe(`https://${slug}.dogitect.com/`);
      expect(visit?.target).toBe('_blank');
      expect(visit?.relList.contains('noopener')).toBe(true);
      expect(visit?.relList.contains('noreferrer')).toBe(true);
      const image = card.querySelector<HTMLImageElement>(
        'app-optimized-image img'
      );
      expect(image?.alt).toBe('');
      expect(image?.src).toContain(`/images/projects/${slug}.avif`);
    }
  });

  it('switches on mouse movement or activation, never on a touch swipe', async () => {
    const fixture = TestBed.createComponent(Projects);
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    const cards = host.querySelectorAll('article');
    const active = (): HTMLButtonElement[] =>
      Array.from(
        host.querySelectorAll<HTMLButtonElement>('button[aria-expanded="true"]')
      );
    cards[1].dispatchEvent(
      new PointerEvent('pointermove', { pointerType: 'mouse' })
    );
    await fixture.whenStable();
    expect(active()).toEqual([cards[1].querySelector('button')]);
    cards[2].dispatchEvent(
      new PointerEvent('pointermove', { pointerType: 'touch' })
    );
    await fixture.whenStable();
    expect(active()).toEqual([cards[1].querySelector('button')]);
    cards[2].querySelector('button')?.click();
    await fixture.whenStable();
    expect(active()).toEqual([cards[2].querySelector('button')]);
    expect(cards[1].querySelector<HTMLElement>('[id]')?.inert).toBe(true);
    expect(cards[2].querySelector<HTMLElement>('[id]')?.inert).toBe(false);
  });
});
