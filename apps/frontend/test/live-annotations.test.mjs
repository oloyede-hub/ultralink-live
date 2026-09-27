import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const root = new URL('../src/components/live-collaboration/', import.meta.url);
const loaded = { exports: {} };
vm.runInNewContext(
  ts.transpileModule(
    readFileSync(
      new URL('../src/features/live-collaboration/types/annotation.types.ts', import.meta.url),
      'utf8',
    ),
    { compilerOptions: { module: ts.ModuleKind.CommonJS } },
  ).outputText,
  { exports: loaded.exports },
);
const { normalizedPoint, pixelDistance } = loaded.exports;
test('pointer maps consistently between differently sized image viewers', () => {
  const a = normalizedPoint(330, 170, { left: 10, top: 10, width: 640, height: 320 });
  const b = normalizedPoint(740, 380, { left: 100, top: 60, width: 1280, height: 640 });
  assert.equal(a.x, b.x);
  assert.equal(a.y, b.y);
  assert.equal(a.x, 0.5);
});
test('pointer coordinates stay within the image during captured dragging', () => {
  const point = normalizedPoint(-10, 1000, { left: 20, top: 10, width: 640, height: 320 });
  assert.equal(point.x, 0);
  assert.equal(point.y, 1);
});
test('measurements use original pixel dimensions, not display dimensions or invented centimeters', () => {
  const points = [
    { x: 0, y: 0 },
    { x: 0.3, y: 0.4 },
  ];
  assert.equal(pixelDistance(points, 1000, 1000), 500);
  assert.equal(
    pixelDistance(
      [
        { x: 0, y: 0 },
        { x: 1, y: 1 },
      ],
      300,
      400,
    ),
    500,
  );
  assert.equal(pixelDistance([], 1000, 1000), 0);
});
test('every live collaboration frontend component remains within 250 lines', () => {
  for (const directory of [root, new URL('../collaboration-hub/', root)]) {
    for (const file of readdirSync(directory).filter((name) => name.endsWith('.tsx'))) {
      const lines = readFileSync(new URL(file, directory), 'utf8').trimEnd().split(/\r?\n/).length;
      assert.ok(lines <= 250, file + ' has ' + lines + ' lines');
    }
  }
});
