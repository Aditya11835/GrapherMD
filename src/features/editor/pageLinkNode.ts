import { mergeAttributes, Node } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { formatWikiLink, parseWikiLink } from '../../core/wikiLinks';

interface PageLinkOptions {
  onOpenPageLink: (target: string) => void;
}

const pageLinkClickKey = new PluginKey('pageLinkClick');

function readTarget(element: HTMLElement): string {
  return element.getAttribute('data-target') ?? '';
}

// An inline chip for [[target|label]]. It is an atom, so the label cannot be half-edited into a
// different link; deleting it removes the whole link.
export const PageLink = Node.create<PageLinkOptions>({
  name: 'pageLink',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addOptions() {
    return { onOpenPageLink: () => undefined };
  },

  addAttributes() {
    return {
      target: {
        default: '',
        parseHTML: (element) => readTarget(element),
        renderHTML: (attributes) => ({ 'data-target': attributes.target }),
      },
      label: {
        default: '',
        parseHTML: (element) => element.textContent ?? '',
        renderHTML: () => ({}),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-page-link]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const linkAttributes = { 'data-page-link': '', class: 'page-link', role: 'link', title: `Open ${node.attrs.label}` };
    return ['span', mergeAttributes(HTMLAttributes, linkAttributes), node.attrs.label];
  },

  renderText({ node }) {
    return node.attrs.label;
  },

  markdownTokenizer: {
    name: 'pageLink',
    level: 'inline',
    start: '[[',
    tokenize: (source) => {
      const wikiLink = parseWikiLink(source);
      if (!wikiLink) return undefined;
      return { type: 'pageLink', raw: wikiLink.raw, target: wikiLink.target, label: wikiLink.label };
    },
  },

  parseMarkdown: (token, helpers) => helpers.createNode('pageLink', { target: token.target, label: token.label }),

  renderMarkdown: (node) => formatWikiLink({ target: node.attrs?.target ?? '', label: node.attrs?.label ?? '' }),

  addProseMirrorPlugins() {
    const { onOpenPageLink } = this.options;
    return [
      new Plugin({
        key: pageLinkClickKey,
        props: {
          // The DOM click event is used because ProseMirror's own click detection can skip the first
          // click on an uneditable atom while the editor is gaining focus.
          handleDOMEvents: {
            click: (_view, event) => {
              const linkElement = event.target instanceof HTMLElement ? event.target.closest('[data-page-link]') : null;
              if (!(linkElement instanceof HTMLElement) || event.button !== 0) return false;
              event.preventDefault();
              onOpenPageLink(readTarget(linkElement));
              return true;
            },
          },
        },
      }),
    ];
  },
});
