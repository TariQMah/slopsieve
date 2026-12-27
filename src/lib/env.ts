declare const __REPO__: string | undefined;
declare const __VERSION__: string | undefined;
declare const __HOMEPAGE__: string | undefined;

export const REPO = typeof __REPO__ === 'string' ? __REPO__ : 'xiaoy-ovo/slopsieve';
export const VERSION = typeof __VERSION__ === 'string' ? __VERSION__ : '1.0.0';
export const HOMEPAGE = typeof __HOMEPAGE__ === 'string' ? __HOMEPAGE__ : 'https://xiaoy-ovo.github.io/slopsieve/';
export const GITHUB_URL = `https://github.com/${REPO}`;
export const RAW_BASE = `https://raw.githubusercontent.com/${REPO}/main/`;
export const JSDELIVR_BASE = `https://cdn.jsdelivr.net/gh/${REPO}@main/`;
