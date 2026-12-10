import { test } from "node:test";
import assert from "node:assert/strict";
import { conferir, PARTICIPANTES } from "./participantes.js";

const cad = (nome, telefone = "11999999999") => ({ nome, telefone });

test("quem ainda não se cadastrou aparece em faltam", () => {
  const r = conferir(["Ana Souza", "Bruno"], [cad("Ana Souza")]);
  assert.deepEqual(r.faltam, ["Bruno"]);
  assert.deepEqual(r.ok.map(o => o.participante), ["Ana Souza"]);
});

test("casa pelo primeiro nome, sem diferenciar acento nem maiúscula", () => {
  const r = conferir(["Vitoria Sthefani", "João Lucas Gomes"], [cad("vitória silva"), cad("JOAO Gomes")]);
  assert.deepEqual(r.faltam, []);
  assert.deepEqual(r.extras, []);
});

test("primeiro nome parecido não conta: Will não é William, Daniel não é Daniela", () => {
  const r = conferir(["Will", "Daniel Thomaz"], [cad("William Fernandes"), cad("Daniela Thomaz")]);
  assert.deepEqual(r.faltam, ["Will", "Daniel Thomaz"]);
  assert.deepEqual(r.extras.map(c => c.nome), ["William Fernandes", "Daniela Thomaz"]);
});

test("cadastro de quem não está na lista vai para extras", () => {
  const r = conferir(["Ana"], [cad("Ana Lima"), cad("Zé Carlos")]);
  assert.deepEqual(r.extras.map(c => c.nome), ["Zé Carlos"]);
});

test("dois cadastros com o mesmo primeiro nome: o segundo vira extra", () => {
  const r = conferir(["Ana"], [cad("Ana Lima"), cad("Ana Souza")]);
  assert.equal(r.ok.length, 1);
  assert.deepEqual(r.extras.map(c => c.nome), ["Ana Souza"]);
});

test("lista do grupo tem 23 pessoas e nenhum primeiro nome repetido", () => {
  assert.equal(PARTICIPANTES.length, 23);
  const primeiros = PARTICIPANTES.map(p => p.split(" ")[0].toLowerCase());
  assert.equal(new Set(primeiros).size, 23);
});
