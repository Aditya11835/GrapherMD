// The list of blocks the slash menu can insert (headings, lists, quote, code, math, table, divider,
// image, file, link, sub-page, and more) and the filter that matches them to what was typed.

import type { Editor, Range } from '@tiptap/core';
import { startMathInsertion } from '../math';
import type { SlashCommandContext, SlashCommandItem } from './types';

const removeTrigger = (editor: Editor, range: Range) => editor.chain().focus().deleteRange(range);

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

const HEADING_DESCRIPTIONS: Record<HeadingLevel, string> = {
  1: 'Large section heading',
  2: 'Medium section heading',
  3: 'Small section heading',
  4: 'Subsection heading',
  5: 'Minor heading',
  6: 'Smallest heading',
};

const HEADING_COMMANDS: SlashCommandItem[] = ([1, 2, 3, 4, 5, 6] as const).map((level) => ({
  id: `heading-${level}`,
  title: `Heading ${level}`,
  description: HEADING_DESCRIPTIONS[level],
  glyph: `H${level}`,
  keywords: [`h${level}`, 'heading'],
  run: (editor, range) => removeTrigger(editor, range).setHeading({ level }).run(),
}));

export const SLASH_COMMANDS: SlashCommandItem[] = [
  {
    id: 'text', title: 'Text', description: 'Plain paragraph', glyph: 'Aa', keywords: ['paragraph', 'plain', 'p'],
    run: (editor, range) => removeTrigger(editor, range).setParagraph().run(),
  },
  ...HEADING_COMMANDS,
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
    id: 'quote', title: 'Quote', description: 'Quoted text set off by a bar', glyph: '\u201C', keywords: ['blockquote', 'citation'],
    run: (editor, range) => removeTrigger(editor, range).setBlockquote().run(),
  },
  {
    id: 'code-block', title: 'Code block', description: 'Monospaced code', glyph: '{ }', keywords: ['code', 'pre', 'snippet'],
    run: (editor, range) => removeTrigger(editor, range).setCodeBlock().run(),
  },
  {
    id: 'math-block', title: 'Math block', description: 'Display equation in TeX, like $$ $$', glyph: '\u2211', keywords: ['math', 'equation', 'latex', 'tex', 'formula', 'katex', '$$'],
    run: (editor, range) => {
      removeTrigger(editor, range).run();
      startMathInsertion(editor, true);
    },
  },
  {
    id: 'inline-math', title: 'Inline math', description: 'TeX formula within a line, like $ $', glyph: '\u221A', keywords: ['math', 'equation', 'latex', 'tex', 'formula', 'katex', '$'],
    run: (editor, range) => {
      removeTrigger(editor, range).run();
      startMathInsertion(editor, false);
    },
  },
  {
    id: 'table', title: 'Table', description: 'Markdown table with a header row', glyph: '\u229E', keywords: ['table', 'grid', 'columns', 'rows', 'spreadsheet'],
    isAvailable: (_context, editor) => !editor.isActive('table'),
    run: (editor, range) => removeTrigger(editor, range).insertMarkdownTable().run(),
  },
  {
    id: 'divider', title: 'Divider', description: 'Horizontal rule between sections', glyph: '—', keywords: ['hr', 'rule', 'separator', 'line'],
    run: (editor, range) => removeTrigger(editor, range).setHorizontalRule().run(),
  },
  {
    id: 'image', title: 'Image', description: 'Add an image from your computer', glyph: '\u25A3', keywords: ['image', 'picture', 'photo', 'img', 'screenshot'],
    isAvailable: (context) => context.canAttachFiles(),
    run: (editor, range, context) => {
      removeTrigger(editor, range).run();
      context.attachFiles(editor, 'image');
    },
  },
  {
    id: 'file', title: 'File', description: 'Attach a file from your computer', glyph: '\u2398', keywords: ['file', 'attachment', 'attach', 'upload', 'pdf', 'document'],
    isAvailable: (context) => context.canAttachFiles(),
    run: (editor, range, context) => {
      removeTrigger(editor, range).run();
      context.attachFiles(editor, 'file');
    },
  },
  {
    id: 'link', title: 'Link', description: 'Link a page or a web address', glyph: '\u2197', keywords: ['link', 'url', 'web', 'page', 'reference'],
    run: (editor, range, context) => {
      removeTrigger(editor, range).run();
      context.openLinkPicker(editor);
    },
  },
  {
    id: 'page', title: 'Page', description: 'New sub-page inside this page', glyph: '+', keywords: ['subpage', 'sub-page', 'new', 'child'],
    isAvailable: (context) => context.canCreateSubPage(),
    run: (editor, range, context) => {
      removeTrigger(editor, range).run();
      context.insertSubPage(editor);
    },
  },
];

function matchRank(command: SlashCommandItem, normalizedQuery: string): number {
  const title = command.title.toLowerCase();
  if (title.startsWith(normalizedQuery)) return 0;
  if (title.split(' ').some((word) => word.startsWith(normalizedQuery))) return 1;
  if (command.keywords.some((keyword) => keyword.startsWith(normalizedQuery))) return 2;
  return title.includes(normalizedQuery) ? 3 : -1;
}

export function filterSlashCommands(query: string, context: SlashCommandContext, editor: Editor): SlashCommandItem[] {
  const availableCommands = SLASH_COMMANDS.filter((command) => command.isAvailable?.(context, editor) ?? true);
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return availableCommands;
  return availableCommands
    .map((command) => ({ command, rank: matchRank(command, normalizedQuery) }))
    .filter(({ rank }) => rank >= 0)
    .sort((first, second) => first.rank - second.rank)
    .map(({ command }) => command);
}
