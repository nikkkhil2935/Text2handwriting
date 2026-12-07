import fs from 'node:fs';
import path from 'node:path';

// Resolve browser-relative links without ever accepting files outside the build.
export function resolveLocalBuildLink(dist, currentFile, target) {
  const root = path.resolve(dist);
  const inside = candidate => {
    const relative = path.relative(root, candidate);
    return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
  };
  if (!inside(path.resolve(currentFile))) return null;
  const relative = path.relative(root, currentFile).split(path.sep).map(encodeURIComponent).join('/');
  const base = new URL('https://build.invalid/' + relative);
  if (base.pathname.endsWith('/index.html')) base.pathname = base.pathname.slice(0, -'index.html'.length);
  let url, decoded;
  try {
    url = new URL(target, base);
    if (url.origin !== base.origin) return null;
    decoded = decodeURIComponent(url.pathname);
    if (decoded.includes('\0') || decoded.includes('\\')) return null;
  } catch { return null; }
  const candidate = path.resolve(root, '.' + decoded);
  if (!inside(candidate)) return null;
  for (const file of [candidate, path.join(candidate, 'index.html'), candidate + '.html']) {
    try {
      if (inside(file) && fs.statSync(file).isFile() && inside(fs.realpathSync(file))) return file;
    } catch { /* try the next static route form */ }
  }
  return null;
}
