import { test } from "node:test";
import assert from "node:assert/strict";
import { encolher } from "./imagem.js";

test("reduz o lado maior para o limite mantendo a proporção", () => {
  assert.deepEqual(encolher(4000, 3000, 1000), { w: 1000, h: 750 });
  assert.deepEqual(encolher(3000, 4000, 1000), { w: 750, h: 1000 });
});

test("imagem pequena não é ampliada", () => {
  assert.deepEqual(encolher(640, 480, 1000), { w: 640, h: 480 });
});
