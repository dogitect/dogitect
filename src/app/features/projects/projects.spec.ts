// Copyright 2026 Leon Xia. MIT License.

import {
  DeferBlockBehavior,
  DeferBlockState,
  TestBed,
} from '@angular/core/testing';
import { assert, describe, expect, it, vi } from 'vitest';
import projects from '../../../../content/projects/projects.json';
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

  it('renders the catalogue in order and exposes only the first link', async () => {
    const fixture = TestBed.createComponent(Projects);
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('h1')?.textContent).toBe('Projects');
    const cards = host.querySelectorAll('article');
    expect(cards).toHaveLength(projects.length);
    for (const [index, card] of cards.entries()) {
      const { title, status, url, artwork, description } = projects[index];
      const toggle = card.querySelector('button');
      expect(toggle?.textContent).toContain(title);
      expect(toggle?.querySelector('img')).toBeNull();
      expect(toggle?.querySelector('.project__name')?.textContent).toBe(title);
      expect(toggle?.getAttribute('aria-expanded')).toBe(String(index === 0));
      expect(
        card.querySelector('.project__status')?.textContent?.trim() ?? ''
      ).toBe(status);
      const panel = card.querySelector<HTMLElement>('.details');
      expect(panel?.id).toBe(toggle?.getAttribute('aria-controls'));
      expect(panel?.inert).toBe(index !== 0);
      expect(panel?.querySelector('p')?.textContent?.trim()).toBe(description);
      const visit = panel?.querySelector('a');
      expect(visit?.textContent).toContain(
        new URL(url).hostname === 'github.com'
          ? 'View on GitHub'
          : 'Visit Project'
      );
      expect(visit?.href).toBe(new URL(url).href);
      expect(visit?.target).toBe('_blank');
      expect(visit?.relList.contains('noopener')).toBe(true);
      expect(visit?.relList.contains('noreferrer')).toBe(true);
      const image = card.querySelector<HTMLImageElement>(
        'app-optimized-image img'
      );
      expect(image?.alt).toBe('');
      expect(image?.src).toContain(artwork);
    }
  });

  it('expands the hovered panel in place and ignores touch swipes', async () => {
    const fixture = TestBed.createComponent(Projects);
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    const cards = Array.from(host.querySelectorAll('article'));
    const last = cards.length - 1;
    const check = (index: number): void => {
      // Flush Angular's view without advancing the pending hover timer.
      TestBed.tick();
      expect(host.querySelectorAll('article.selected')).toHaveLength(1);
      expect(host.querySelector('article.selected')).toBe(cards[index]);
      host.querySelectorAll('article').forEach((card, position) => {
        expect(card).toBe(cards[position]);
        expect(card.querySelector('button')?.textContent?.trim()).toBe(
          projects[position].title
        );
        expect(card.querySelector<HTMLElement>('.details')?.inert).toBe(
          position !== index
        );
      });
    };
    const move = (index: number, pointerType = 'mouse'): void => {
      cards[index].dispatchEvent(
        new PointerEvent('pointermove', { pointerType, clientX: index * 100 })
      );
    };
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      move(1);
      vi.advanceTimersByTime(50);
      move(3);
      vi.advanceTimersByTime(50);
      check(0);
      vi.advanceTimersByTime(50);
      check(3);
      move(last);
      vi.advanceTimersByTime(100);
      check(last);
      move(2);
      host
        .querySelector('section')
        ?.dispatchEvent(new PointerEvent('pointerleave'));
      vi.advanceTimersByTime(100);
      check(last);
      move(2, 'touch');
      vi.advanceTimersByTime(100);
      check(last);
      cards[2].querySelector('button')?.click();
      check(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('moves focus and expansion together on arrow and boundary keys', async () => {
    const fixture = TestBed.createComponent(Projects);
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    const buttons = host.querySelectorAll<HTMLButtonElement>('article button');
    buttons[0].focus();
    const press = async (key: string, index: number): Promise<void> => {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
      );
      await fixture.whenStable();
      expect(document.activeElement).toBe(buttons[index]);
      expect(host.querySelector('button[aria-expanded="true"]')).toBe(
        buttons[index]
      );
    };
    await press('ArrowRight', 1);
    await press('End', buttons.length - 1);
    await press('ArrowDown', 0);
    await press('ArrowLeft', buttons.length - 1);
    await press('Home', 0);
  });
});
