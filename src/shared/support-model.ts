// Copyright 2026 Leon Xia. MIT License.

/** Additional source links in the captions of the customer service edition. */
export const SUPPORT_NOTES: readonly (readonly number[])[] = [
  [5],
  [1],
  [7],
  [8, 9],
  [],
  [11],
  [15, 16],
  [12, 13, 14, 15],
  [8, 9, 15, 16, 17],
  [],
  [],
  [19],
];

// Published rows from the capacity model, for the same 160,000-problem cohort.
export const scenarios = [
  ['Baseline', '0', '0', '156,000', '500', '$3,090,000', '$19.81'],
  ['Agent assist', '0', '0', '156,000', '380', '$2,501,000', '$16.03'],
  [
    'Controlled autonomy',
    '96,000',
    '91,200',
    '157,344',
    '284',
    '$2,113,200',
    '$13.43',
  ],
  ['Stress', '112,000', '84,000', '152,640', '450', '$3,973,000', '$26.03'],
] as const;

export const returns = [
  {
    share: 40,
    repeat: '5.2%',
    perFix: '$13.38',
    fixed: '155,472',
    unresolved: '4,528',
  },
  {
    share: 80,
    repeat: '6.4%',
    perFix: '$13.43',
    fixed: '157,344',
    unresolved: '2,656',
  },
  {
    share: 100,
    repeat: '7.0%',
    perFix: '$13.44',
    fixed: '158,280',
    unresolved: '1,720',
  },
] as const;

export const scenarioLabels: readonly string[] = [
  'Route',
  'Claimed',
  'Verified AI',
  'All verified',
  'FTEs',
  'Monthly cost',
  'Per fix',
];
