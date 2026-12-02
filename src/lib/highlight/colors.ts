// ==============================================================
// Name:    highlight/colors
// Goal:    The highlighter colour of each kind of link on the page, from
//          its rel tokens (design/README.md, "Identity").
// Exports: LinkKind, LINK_KINDS, LINK_COLORS, LINK_LABELS, linkKind
// ==============================================================

export type LinkKind = 'sponsored' | 'ugc' | 'nofollow' | 'plain';

/** Legend order. */
export const LINK_KINDS: readonly LinkKind[] = ['plain', 'nofollow', 'sponsored', 'ugc'];

export const LINK_COLORS: Readonly<Record<LinkKind, string>> = {
  nofollow: '#FF9ACB',
  sponsored: '#FFB862',
  ugc: '#8EE6AE',
  plain: '#4C6FFF',
};

export const LINK_LABELS: Readonly<Record<LinkKind, string>> = {
  nofollow: 'nofollow',
  sponsored: 'sponsored',
  ugc: 'ugc',
  plain: 'Followed',
};

/** The kind a link is drawn as. sponsored and ugc imply nofollow, so they win over it. */
export function linkKind(rel: readonly string[]): LinkKind {
  if (rel.includes('sponsored')) return 'sponsored';
  if (rel.includes('ugc')) return 'ugc';
  if (rel.includes('nofollow')) return 'nofollow';
  return 'plain';
}
