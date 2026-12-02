/**
 * Starter questions shown under both chat surfaces.
 *
 * Kept in one place because the two surfaces drifted apart: /chat had four
 * questions and the floating chatbox had a different two. Anything added here
 * appears on both, so the two entry points stay consistent.
 */
export type ChatSuggestion = {
  /** Short chip label. Keep it under ~14 characters so it fits the 380px panel. */
  label: string;
  /** The full question sent to the model. */
  prompt: string;
};

export const CHAT_SUGGESTIONS: readonly ChatSuggestion[] = [
  { label: 'Tech stack', prompt: 'What technologies does Yunior work with?' },
  { label: 'Projects', prompt: 'Tell me about his projects.' },
  { label: 'Experience', prompt: 'What is his work experience?' },
  {
    label: 'Hire him?',
    prompt: 'Would you hire him as a senior frontend engineer?',
  },
] as const;

/**
 * Extra chips that only make sense in the floating chatbox. The Kanban board
 * is a concrete example of ProjectCard rendering with a live demo link, which
 * is more useful in the small panel than in the full /chat page.
 */
export const CHATBOX_EXTRA_SUGGESTIONS: readonly ChatSuggestion[] = [
  {
    label: 'Kanban project↗',
    prompt: 'Tell me about the Kanban board project',
  },
] as const;
