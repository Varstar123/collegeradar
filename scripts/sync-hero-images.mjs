import { readdir, mkdir, copyFile, readFile, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const root = process.cwd();
const source = path.join(root, 'heroimages');
const destination = path.join(root, 'public', 'heroimages');
const englishSource = path.join(source, 'english');
const englishDestination = path.join(destination, 'english');
const englishCaptions = JSON.parse(await readFile(path.join(root, 'lib/hero-captions-en.json'), 'utf8'));
const artworkSource = path.join(source, 'artwork');
const artworkDestination = path.join(destination, 'artwork');
const supported = /\.(png|jpe?g|webp|avif|gif)$/i;
await mkdir(source, { recursive: true });
await mkdir(destination, { recursive: true });
await mkdir(englishDestination, { recursive: true });
await mkdir(artworkDestination, { recursive: true });
const entries = await readdir(source, { withFileTypes: true });
const names = entries.filter(entry => entry.isFile() && supported.test(entry.name))
  .map(entry => entry.name).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
let captions = new Map();
let themes = new Map();
try {
  const manifest = JSON.parse(await readFile(path.join(root, 'designs/question-banners/manifest.json'), 'utf8'));
  captions = new Map(manifest.banners.map(banner => [banner.id, banner.question]));
  themes = new Map(manifest.banners.map(banner => [banner.id, banner.theme]));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const existing = new Set(await readdir(destination));
const existingEnglish = new Set(await readdir(englishDestination));
const existingArtwork = new Set(await readdir(artworkDestination));
const generated = new Set();
const slides = await Promise.all(names.map(async name => {
  const id = path.parse(name).name;
  const version = createHash('sha256').update(await readFile(path.join(source, name))).digest('hex').slice(0, 12);
  const versionedName = `${id}.${version}${path.extname(name)}`;
  generated.add(versionedName);
  if (!existing.has(versionedName)) await copyFile(path.join(source, name), path.join(destination, versionedName));
  const englishBytes = await readFile(path.join(englishSource, name));
  const englishVersion = createHash('sha256').update(englishBytes).digest('hex').slice(0, 12);
  const englishName = `${id}.${englishVersion}${path.extname(name)}`;
  if (!existingEnglish.has(englishName)) await copyFile(path.join(englishSource, name), path.join(englishDestination, englishName));
  if (!englishCaptions[id]) throw new Error(`Missing English caption for ${id}`);
  const artworkBytes = await readFile(path.join(artworkSource, name));
  const artworkVersion = createHash('sha256').update(artworkBytes).digest('hex').slice(0, 12);
  const artworkName = `${id}.${artworkVersion}${path.extname(name)}`;
  if (!existingArtwork.has(artworkName)) await copyFile(path.join(artworkSource, name), path.join(artworkDestination, artworkName));
  return {
    id: name,
    src: `/heroimages/${encodeURIComponent(versionedName)}`,
    srcEn: `/heroimages/english/${encodeURIComponent(englishName)}`,
    srcArtwork: `/heroimages/artwork/${encodeURIComponent(artworkName)}`,
    theme: themes.get(id) || 'green',
    headlineEn: englishCaptions[id].lead,
    accentEn: englishCaptions[id].accent,
    altEn: `${englishCaptions[id].lead} ${englishCaptions[id].accent}`,
    alt: captions.get(id) || `CollegeRadar — ${id.replace(/^\d+[-_ ]*/, '').replace(/[-_]/g, ' ')}`,
  };
}));
const output = `${JSON.stringify(slides, null, 2)}\n`;
const manifestPath = path.join(root, 'lib/hero-slides.json');
const previous = await readFile(manifestPath, 'utf8').catch(error => {
  if (error.code !== 'ENOENT') throw error;
  return null;
});
if (previous !== output) await writeFile(manifestPath, output);
// Only remove recognized generated copies; preserve unrelated files.
await Promise.all([...existing].filter(name => !generated.has(name) &&
  (names.includes(name) || /\.[a-f0-9]{12}\.(png|jpe?g|webp|avif|gif)$/i.test(name)))
  .map(name => unlink(path.join(destination, name))));
console.log(`Synced ${slides.length} bilingual hero slides from heroimages/.`);
