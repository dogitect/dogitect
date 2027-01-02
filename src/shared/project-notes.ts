// Copyright 2027 Leon Xia. MIT License.

/** Long-form copy is separate so opening the home page does not load six articles. */
export interface ProjectNote {
  readonly subject: string;
  readonly introduction: string;
  readonly sections: readonly {
    readonly heading: string;
    readonly text: string;
  }[];
}

export const PROJECT_NOTES: Readonly<Record<string, ProjectNote>> = {
  etra: {
    subject: 'Angular UI',
    introduction:
      'The same keyboard interaction should feel familiar in a menu, a list and a diagram. Etra brings those controls together with an infinite canvas and the tools to connect its nodes.',
    sections: [
      {
        heading: 'Interface components',
        text: 'Shared sizing, focus states and keyboard behaviour give dense desktop interfaces a consistent rhythm.',
      },
      {
        heading: 'Canvas and flow',
        text: 'A canvas handles the view. Flow adds nodes and connections so the diagram can change without changing how you move around it.',
      },
    ],
  },
  arcus: {
    subject: 'Architecture design',
    introduction:
      'In an architecture review, a single connection can change the answer. Arcus keeps dependencies visible as services move between groups and cloud providers.',
    sections: [
      {
        heading: 'A diagram that can change',
        text: 'Place services on the canvas and draw a connection. Move a group and its routes follow, leaving the dependency visible during the discussion.',
      },
      {
        heading: 'From a draft to a review',
        text: 'Refine the design, compare a saved version and export the diagram for the next review. The team can return to the same project when the constraints change.',
      },
    ],
  },
  krios: {
    subject: 'Multi-cloud operations / Demo',
    introduction:
      'A checkout service slows down in one region. Krios uses simulated traffic from Google Cloud in London and AWS in Frankfurt to trace the incident from the first change in latency to recovery.',
    sections: [
      {
        heading: 'Two views of one incident',
        text: 'Read the p95 response time for each region on a shared timeline. A late peak in one region looks different from a slowdown affecting both.',
      },
      {
        heading: 'Following recovery',
        text: 'Move along the incident timeline to compare service health before, during and after the spike. The demonstration uses simulated observations.',
      },
    ],
  },
  serio: {
    subject: 'Content maintenance / Design study',
    introduction:
      'A small product change can leave a help article and a product website telling different stories. Serio brings the proposed edits together for review.',
    sections: [
      {
        heading: 'One source change',
        text: 'A change to tag suggestions in Pinax affects the guide and the website. Each proposed edit points back to the evidence behind it.',
      },
      {
        heading: 'Separate decisions',
        text: 'A reviewer can accept the guide and request a change to the website copy. Each surface keeps its own approval history.',
      },
    ],
  },
  pinax: {
    subject: 'Visual asset library',
    introduction:
      'Finding an image often starts with a colour or a half-remembered composition. Pinax lets you browse the collection visually and narrow the search with tags and folders.',
    sections: [
      {
        heading: 'A view into the library',
        text: 'Scroll through a continuous wall of images. Open an asset for a closer look, then return to the same part of the collection.',
      },
      {
        heading: 'A different way to find it',
        text: 'Combine colour and tags to narrow the selection. Smart folders bring related work together as the library changes.',
      },
    ],
  },
  rune: {
    subject: 'Personal workspace',
    introduction:
      'A spoken correction changes the meaning of a sentence. Rune brings dictation and Markdown into one workspace, with a canvas for ideas that need more room.',
    sections: [
      {
        heading: 'From speech to a note',
        text: 'Capture a thought with Memo. Read it back, correct the wording and continue writing in Markdown.',
      },
      {
        heading: 'When words need space',
        text: 'Place related ideas on a canvas, or shape a sequence of notes into a presentation. Zen Mode keeps the writing surface quiet.',
      },
    ],
  },
};
