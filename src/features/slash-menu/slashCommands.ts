import type { Editor, Range } from '@tiptap/core';
import type { SlashCommandContext, SlashCommandItem } from './types';

const removeTrigger = (editor: Editor, range: Range) => editor.chain().focus().deleteRange(range);

// The sub-page is created on disk first; the link goes where the "/" was once its path is known.
async function insertSubPageLink(editor: Editor, range: Range, context: SlashCommandContext): Promise<void> {
  removeTrigger(editor, range).run();
  const insertPosition = range.from;
  const subPageLink = await context.createSubPage();
  if (!subPageLink || editor.isDestroyed) return;
  const safePosition = Math.min(insertPosition, editor.state.doc.content.size);
  editor.chain().focus().insertContentAt(safePosition, [{ type: 'pageLink', attrs: subPageLink }, { type: 'text', text: ' ' }]).run();
}

export const SLASH_COMMANDS: SlashCommandItem[] = [
  {
    id: 'text', title: 'Text', description: 'Plain paragraph', glyph: 'Aa', keywords: ['paragraph', 'plain', 'p'],
    run: (editor, range) => removeTrigger(editor, range).setParagraph().run(),
  },
  {
    id: 'heading-1', title: 'Heading 1', description: 'Large section heading', glyph: 'H1', keywords: ['h1', 'title'],
    run: (editor, range) => removeTrigger(editor, range).setHeading({ level: 1 }).run(),
  },
  {
    id: 'heading-2', title: 'Heading 2', description: 'Medium section heading', glyph: 'H2', keywords: ['h2', 'subtitle'],
    run: (editor, range) => removeTrigger(editor, range).setHeading({ level: 2 }).run(),
  },
  {
    id: 'heading-3', title: 'Heading 3', description: 'Small section heading', glyph: 'H3', keywords: ['h3'],
    run: (editor, range) => removeTrigger(editor, range).setHeading({ level: 3 }).run(),
  },
  {
    id: 'bulleted-list', title: 'Bulleted list', description: 'Simple list with bullets', glyph: '•', keywords: ['bullet', 'unordered', 'ul'],
    run: (editor, range) => removeTrigger(editor, range).toggleBulletList().run(),
  },
  {
    id: 'numbered-list', title: 'Numbered list', description: 'List with numbers', glyph: '1.', keywords: ['ordered', 'ol', 'number'],
    run: (editor, range) => removeTrigger(editor, range).toggleOrderedList().run(),
  },
  {
    id: 'task-list', title: 'Task list', description: 'Checklist of to-dos', glyph: '[ ]', keywords: ['todo', 'checkbox', 'check'],
    run: (editor, range) => removeTrigger(editor, range).toggleTaskList().run(),
  },
  {
    id: 'blockquote', title: 'Blockquote', description: 'Quoted text', glyph: '“', keywords: ['quote', 'citation'],
    run: (editor, range) => removeTrigger(editor, range).setBlockquote().run(),
  },
  {
    id: 'code-block', title: 'Code block', description: 'Monospaced code', glyph: '{ }', keywords: ['code', 'pre', 'snippet'],
    run: (editor, range) => removeTrigger(editor, range).setCodeBlock().run(),
  },
  {
    id: 'divider', title: 'Divider', description: 'Horizontal rule between sections', glyph: '—', keywords: ['hr', 'rule', 'separator', 'line'],
    run: (editor, range) => removeTrigger(editor, range).setHorizontalRule().run(),
  },
  {
    id: 'link-to-page', title: 'Link to page', description: 'Link an existing page', glyph: '[[', keywords: ['link', 'page', 'wiki', 'reference'],
    run: (editor, range) => removeTrigger(editor, range).insertContent('[[').run(),
  },
  {
    id: 'page', title: 'Page', description: 'New sub-page inside this page', glyph: '+', keywords: ['subpage', 'sub-page', 'new', 'child'],
    isAvailable: (context) => context.canCreateSubPage(),
    run: (editor, range, context) => void insertSubPageLink(editor, range, context),
  },
];

function matchRank(command: SlashCommandItem, normalizedQuery: string): number {
  const title = command.title.toLowerCase();
  if (title.startsWith(normalizedQuery)) return 0;
  if (title.split(' ').some((word) => word.startsWith(normalizedQuery))) return 1;
  if (command.keywords.some((keyword) => keyword.startsWith(normalizedQuery))) return 2;
  return title.includes(normalizedQuery) ? 3 : -1;
}

export function filterSlashCommands(query: string, context: SlashCommandContext): SlashCommandItem[] {
  const availableCommands = SLASH_COMMANDS.filter((command) => command.isAvailable?.(context) ?? true);
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return availableCommands;
  return availableCommands
    .map((command) => ({ command, rank: matchRank(command, normalizedQuery) }))
    .filter(({ rank }) => rank >= 0)
    .sort((first, second) => first.rank - second.rank)
    .map(({ command }) => command);
}
