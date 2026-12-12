export const MANUAL_FILE = 'Manual-Crivo.pdf';
export const MANUAL_ORIGIN = 'https://ravelroot.github.io';
export const MANUAL_ONLINE = `${MANUAL_ORIGIN}/Pixel-Art-Matrix-Editor/${MANUAL_FILE}`;
export const MANUAL_VIEW = '#view=FitH';

export function manualSources(pageUrl) {
  const local = new URL(MANUAL_FILE, pageUrl).href;
  return local === MANUAL_ONLINE ? [local] : [local, MANUAL_ONLINE];
}

export function viewerUrl(source) {
  return source + MANUAL_VIEW;
}

export function isOnline(source) {
  return source === MANUAL_ONLINE;
}
