import { VERSION } from './env';

export type ReportKind = 'site' | 'channel' | 'page';

export interface ReportInput {
  repo: string;
  url: string;
  title?: string;
  kind: ReportKind;
  reason?: string;
  evidence?: string;
  channelName?: string;
  channelId?: string;
  handle?: string;
}

export function displayHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function buildReportTitle(input: ReportInput): string {
  if (input.kind === 'channel') {
    const label = input.handle || input.channelId || input.channelName || 'unknown channel';
    return `[Slop report] YouTube channel ${label}`;
  }
  if (input.kind === 'site') return `[Slop report] site ${displayHost(input.url)}`;
  return `[Slop report] ${displayHost(input.url)}`;
}

export function buildReportBody(input: ReportInput): string {
  const kindLabel =
    input.kind === 'channel'
      ? 'YouTube channel'
      : input.kind === 'site'
        ? 'Website / content farm'
        : 'Page or article';
  const lines = [
    '## Slop report',
    '',
    '**What are you reporting?**',
    kindLabel,
    '',
    '**URL**',
    input.url,
    '',
  ];
  if (input.kind === 'channel') {
    lines.push(
      '**Channel details**',
      `- Name: ${input.channelName || '—'}`,
      `- Handle: ${input.handle || '—'}`,
      `- Channel ID: ${input.channelId || '—'}`,
      '',
    );
  }
  lines.push(
    '**Why should it be listed?**',
    input.reason?.trim() || '_Describe what you saw. Be specific: generated filler, synthetic narration, mass-produced pages, false information, etc._',
    '',
    '**Evidence**',
    input.evidence?.trim() || '_Add links, screenshots, or a short explanation. Public evidence helps reviewers._',
    '',
    '**Scope**',
    input.kind === 'channel'
      ? '_Should this block the whole channel? If only some videos are AI-generated, say so._'
      : '_Is the whole site a content farm, or only a path/account? Prefer the smallest scope that fixes the problem._',
    '',
    '---',
    `Sent from SlopSieve ${VERSION}. Reports are public GitHub issues; nothing is uploaded automatically.`,
  );
  return lines.join('\n');
}

export function buildCopyText(input: ReportInput): string {
  return `${buildReportTitle(input)}\n\n${buildReportBody(input)}`;
}

export function buildReportUrl(input: ReportInput): string {
  const params = new URLSearchParams();
  params.set('title', buildReportTitle(input));
  params.set('body', buildReportBody(input));
  // `template` is intentionally omitted: GitHub ignores some prefill fields when
  // a template is supplied, and the body already contains the report form.
  return `https://github.com/${input.repo}/issues/new?${params.toString()}`;
}
