// TipTap extension for links: styles each link by what it points to, opens links on click, and
// opens the link picker with Ctrl+K or when "[[" is typed.

import { Extension, InputRule } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import type { DecorationSet } from '@tiptap/pm/view';
import { buildLinkDecorations } from './linkDecorations';
import { pickAndApplyLink } from './linkInsertion';
import type { EditorHost } from './types';

export const linkDecorationsKey = new PluginKey<DecorationSet>('linkDecorations');
const REFRESH_LINKS_META = 'refreshLinks';

interface LinkBehaviorOptions {
  host: EditorHost | null;
  getSourceFilePath: () => string;
}

function openClickedLink(host: EditorHost, getSourceFilePath: () => string, event: MouseEvent): boolean {
  const anchor = event.target instanceof HTMLElement ? event.target.closest('a[href]') : null;
  if (!(anchor instanceof HTMLAnchorElement) || event.button !== 0) return false;
  event.preventDefault();
  host.openLink(anchor.getAttribute('href') ?? '', getSourceFilePath(), anchor.textContent ?? '');
  return true;
}

// Styles each link by what it points to, and recomputes when the document or the set of pages changes.
function createLinkPlugin(host: EditorHost, getSourceFilePath: () => string): Plugin<DecorationSet> {
  const describe = (href: string) => host.describeLink(href, getSourceFilePath());
  return new Plugin<DecorationSet>({
    key: linkDecorationsKey,
    state: {
      init: (_config, state) => buildLinkDecorations(state.doc, describe),
      apply: (transaction, decorations) =>
        transaction.docChanged || transaction.getMeta(REFRESH_LINKS_META) ? buildLinkDecorations(transaction.doc, describe) : decorations,
    },
    props: {
      decorations: (state) => linkDecorationsKey.getState(state),
      handleDOMEvents: { click: (_view, event) => openClickedLink(host, getSourceFilePath, event) },
    },
  });
}

// Link handling for pages and the web: classified styling, click to open, Ctrl+K and "[[" for the picker.
export const LinkBehavior = Extension.create<LinkBehaviorOptions>({
  name: 'linkBehavior',

  addOptions() {
    return { host: null, getSourceFilePath: () => '' };
  },

  addKeyboardShortcuts() {
    return {
      'Mod-k': () => {
        const { host, getSourceFilePath } = this.options;
        if (host) void pickAndApplyLink(this.editor, host, getSourceFilePath());
        return true;
      },
    };
  },

  addInputRules() {
    return [
      new InputRule({
        find: /\[\[$/,
        handler: ({ state, range }) => {
          state.tr.delete(range.from, range.to);
          const { host, getSourceFilePath } = this.options;
          // The picker opens after this transaction lands, so it anchors to the caret where "[[" was.
          if (host) window.setTimeout(() => void pickAndApplyLink(this.editor, host, getSourceFilePath()), 0);
        },
      }),
    ];
  },

  addProseMirrorPlugins() {
    const { host, getSourceFilePath } = this.options;
    return host ? [createLinkPlugin(host, getSourceFilePath)] : [];
  },
});

export { REFRESH_LINKS_META };
