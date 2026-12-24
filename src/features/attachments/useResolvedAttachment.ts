// Resolves an attachment's href, relative to the page, to the file on disk, its size, and a URL the page
// can show it from. Web images are used as they are.

import { useEffect, useState } from 'react';
import { fileSystem } from '../../adapters';
import { resolveLinkTarget } from '../../core/linkPaths';
import type { ResolvedAttachment } from './types';

const WEB_SOURCE_PATTERN = /^(?:https?:|data:image\/|blob:)/i;
const LOADING: ResolvedAttachment = { status: 'loading' };
const MISSING: ResolvedAttachment = { status: 'missing' };

async function resolveAttachment(href: string, sourceFilePath: string): Promise<ResolvedAttachment> {
  if (WEB_SOURCE_PATTERN.test(href)) return { status: 'found', filePath: null, url: href, sizeBytes: null };
  const filePath = resolveLinkTarget(sourceFilePath, href);
  if (!filePath) return MISSING;
  try {
    const sizeBytes = await fileSystem.getFileSize(filePath);
    if (sizeBytes === null) return MISSING;
    return { status: 'found', filePath, url: await fileSystem.getFileUrl(filePath), sizeBytes };
  } catch {
    return MISSING;
  }
}

export function useResolvedAttachment(href: string, getSourceFilePath: () => string): ResolvedAttachment {
  const [result, setResult] = useState<{ href: string; resolved: ResolvedAttachment } | null>(null);
  useEffect(() => {
    let isCurrent = true;
    void resolveAttachment(href, getSourceFilePath()).then((resolved) => {
      if (isCurrent) setResult({ href, resolved });
    });
    return () => {
      isCurrent = false;
    };
  }, [href, getSourceFilePath]);
  return result?.href === href ? result.resolved : LOADING;
}
