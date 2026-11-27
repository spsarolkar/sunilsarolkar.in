// Run after npm run pages:build; these assertions inspect the actual build output.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const manifest = JSON.parse(readFileSync(new URL('../.next/prerender-manifest.json', import.meta.url)));
const snapshot = JSON.parse(readFileSync(new URL('../public/projects/ISL/sign_language_dataset.json', import.meta.url)));
const dedicated = [
  ['vehicle-telemetry', ['id="demo"', 'https://www.youtube.com/embed/X3aA26rKwIs', 'id="architecture"']],
  ['ISL-IndianSignLanguageTranslation', ['id="visuals"', 'Clips by category', '4,257', '3,384', '486', '387', '262', 'id="videos"']],
];

for (const [slug, markers] of dedicated) {
  test(`built ${slug} keeps its dedicated page and media`, () => {
    const route = `/projects/${slug}`;
    assert.equal(manifest.routes[route]?.srcRoute, route, 'The generic project route must not overwrite a dedicated page');
    const html = readFileSync(new URL(`../.next/server/app/projects/${slug}.html`, import.meta.url), 'utf8');
    for (const marker of markers) assert.ok(html.includes(marker), `Missing dedicated content: ${marker}`);
  });
}

test('built ISL category chart includes the pinned v2 train, validation and test counts', () => {
  const html = readFileSync(new URL('../.next/server/app/projects/ISL-IndianSignLanguageTranslation.html', import.meta.url), 'utf8');
  const release = snapshot.datasets[0];
  assert.ok(html.includes(`data-dataset-revision="${release.revision}"`));
  const chart = html.match(/<figure id="clips-by-category"[^>]*>(.*?)<\/figure>/s)?.[1];
  assert.ok(chart, 'The category chart must be present before hydration');
  const rows = [...chart.matchAll(/<tr><th scope="row">([^<]+)<\/th><td>([\d,]+)<\/td><td>([\d,]+)<\/td><td>([\d,]+)<\/td><td>([\d,]+)<\/td>/g)];
  const displayed = rows.map(([, name, ...counts]) => [name, ...counts.map(count => Number(count.replaceAll(',', '')))]);
  assert.deepEqual(displayed, [
    ...release.categories.map(({ name, train, validation, test, total }) => [name, train, validation, test, total]),
    ['All categories', release.splits.train, release.splits.validation, release.splits.test, release.total],
  ]);
  assert.equal(release.signs.length, release.unique_labels);
  assert.ok(release.signs.every(sign => sign.test > 0));
  assert.equal(release.signs.find(sign => sign.name === 'Clock')?.test, 1);
  assert.doesNotMatch(html, /Loading the expression-count snapshot/);
});
