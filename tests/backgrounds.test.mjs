import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import './register-ts.mjs';
import { BACKGROUNDS, wallpaperMotionPaused } from '../src/lib/backgrounds.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oldIds = ['dew-4k', 'dew-photo-4k', 'alpine-4k', 'cabin-4k', 'dewdrop', 'bamboo-live', 'cabin-live', 'fireflies', 'tide', 'stargaze', 'aurora', 'fern', 'forest', 'lake', 'rain', 'night', 'bamboo', 'cabin', 'coast', 'paper'];
const generatedVideoIds = ['rain-kissed-live', 'alpine-4k', 'cabin-4k', 'dewdrop', 'cabin-live', 'fireflies', 'stargaze'];
const videoIds = ['dew-4k', ...generatedVideoIds.slice(0, 3), 'dewdrop', 'cabin-live', 'fireflies', 'tide', 'stargaze', 'aurora'];

const byId = (id) => BACKGROUNDS.find((b) => b.id === id);

test('wallpaper catalog keeps all previous saved IDs and adds a separate leaf live option', () => {
  const ids = BACKGROUNDS.map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of oldIds) assert.ok(ids.includes(id), id);
  assert.ok(ids.includes('rain-kissed-live'));
  assert.equal(ids.length, 21);
});

test('catalog has ten video entries, one procedural entry, and ten still choices', () => {
  const videos = BACKGROUNDS.filter((b) => b.videoSrc);
  const procedural = BACKGROUNDS.filter((b) => b.live && !b.videoSrc);
  const stills = BACKGROUNDS.filter((b) => !b.videoSrc && !b.live);
  assert.equal(videos.length, 10);
  assert.equal(new Set(videos.map((b) => b.videoSrc)).size, 10);
  assert.equal(procedural.length, 1);
  assert.equal(procedural[0].id, 'bamboo-live');
  assert.equal(stills.length, 10);
});

test('every wallpaper asset is local, present, and packaged by the standard public build', () => {
  for (const b of BACKGROUNDS) {
    for (const asset of [b.src, b.videoSrc].filter(Boolean)) {
      assert.match(asset, /^\.\/bg\/[a-z0-9-]+\.(jpg|png|mp4)$/);
      assert.ok(fs.statSync(path.join(root, 'public', asset)).size > 0, `${b.id}: ${asset}`);
    }
    if (b.videoSrc) {
      assert.ok(b.src, `${b.id} has a still fallback`);
      assert.equal(b.live, undefined, `${b.id} must not add fake overlays on video`);
    }
  }
});

test('seven generated clips are labeled 720p and retained clips remain accurately labeled 1080p', () => {
  for (const id of generatedVideoIds) assert.equal(byId(id).quality, '720p', id);
  for (const id of ['dew-4k', 'tide', 'aurora']) assert.equal(byId(id).quality, '1080p', id);
  assert.equal(byId('dew-photo-4k').quality, '4K');
});

test('all video entries use the required local poster and clip pairs', () => {
  const mappings = {
    'dew-4k': ['dew-real', 'dew-live'],
    'rain-kissed-live': ['rain-kissed-leaves', 'rain-kissed-leaves'],
    'alpine-4k': ['alpine-stillness', 'alpine-stillness'],
    'cabin-4k': ['rainy-window-retreat', 'rainy-window-retreat'],
    dewdrop: ['dewdrop-garden', 'dewdrop-garden'],
    'cabin-live': ['rainy-study-cabin', 'rainy-study-cabin'],
    fireflies: ['forest-fireflies', 'forest-fireflies'],
    tide: ['moonlit-tides', 'moonlit-tides'],
    stargaze: ['stargazing', 'stargazing'],
    aurora: ['northern-lights', 'northern-lights'],
  };
  assert.deepEqual(Object.keys(mappings).sort(), videoIds.sort());
  for (const [id, [poster, video]] of Object.entries(mappings)) {
    const b = byId(id);
    assert.equal(b.videoSrc, `./bg/${video}.mp4`);
    assert.equal(b.src, `./bg/${poster}.jpg`);
    assert.equal(b.live, undefined);
  }
});

test('the original native 4K leaf photograph remains a still, not falsely advertised video', () => {
  const still = byId('dew-photo-4k');
  assert.equal(still.src, './bg/leaf-native.jpg');
  assert.equal(still.quality, '4K');
  assert.equal(still.videoSrc, undefined);
  assert.equal(still.live, undefined);
  assert.match(still.name, /Still/);
});

test('bamboo remains procedural while generated fireflies is a real video', () => {
  const bamboo = byId('bamboo-live');
  assert.equal(bamboo.live, 'bamboo');
  assert.equal(bamboo.videoSrc, undefined);
  assert.match(bamboo.description, /procedural/);
  const fireflies = byId('fireflies');
  assert.equal(fireflies.live, undefined);
  assert.equal(fireflies.videoSrc, './bg/forest-fireflies.mp4');
  assert.equal(fireflies.quality, '720p');
  assert.doesNotMatch(fireflies.description, /procedural|overlay/i);
});

test('motion pauses for app preference, operating-system preference, or hidden window', () => {
  assert.equal(wallpaperMotionPaused(false, false, false), false);
  assert.equal(wallpaperMotionPaused(true, false, false), true);
  assert.equal(wallpaperMotionPaused(false, true, false), true);
  assert.equal(wallpaperMotionPaused(false, false, true), true);
});
