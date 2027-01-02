// Copyright 2027 Leon Xia. MIT License.

import type { ArticleHeading } from './blog';

/** The index contains bibliographic data only. The extracts load with the reader. */
export interface Insight {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly summary: string;
  readonly date: string;
  readonly topic: string;
  readonly pages: number;
}

export const INSIGHTS: readonly Insight[] = [
  {
    slug: 'ai-customer-service',
    summary:
      'A caller without an account is told to log in. Who owns the unresolved case, and how should a support team measure its cost?',
    title: 'AI customer service and the cost of closing a case too soon',
    description:
      'A phone that rings behind a blank screen shows what it takes to turn a good answer into a lasting fix.',
    date: '2026-12-28',
    topic: 'Customer service',
    pages: 31,
  },
  {
    slug: 'ai-native-cloud',
    summary:
      'A warehouse accepts a reservation just as the screen goes blank. How can the service recover without placing the order twice?',
    title: 'Architecting the AI-Native Cloud: From Prototype to Production',
    description:
      'What a last-minute order, a revoked permission and a GPU bill reveal about designing AI services that businesses can depend on.',
    date: '2026-12-28',
    topic: 'Cloud architecture',
    pages: 28,
  },
  {
    slug: 'ai-employees',
    summary:
      'A supplier credits the wrong department. The case shows how to assign an AI agent a duty and verify that it has finished the job.',
    title: 'When does an AI agent become a digital worker?',
    description:
      'A misplaced credit reveals what it takes to give AI a job, measure its worth and know when the work is done.',
    date: '2026-12-28',
    topic: 'AI operations',
    pages: 27,
  },
];

export function reportHeadings(hasNote: boolean): readonly ArticleHeading[] {
  const headings: ArticleHeading[] = [
    { id: 'introduction', title: 'Introduction', level: 2 },
    { id: 'executive-summary', title: 'Executive summary', level: 2 },
  ];
  if (hasNote) {
    headings.push({ id: 'source-note', title: 'Source note', level: 2 });
  }
  return headings;
}
