import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, getDocs, collection, query, where } from "firebase/firestore";

const ADMIN = "gleisonsubzerokz@gmail.com";
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-amigo",
    firestore: { rules: readFileSync("firestore.rules", "utf8") }
  });
});
after(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const anonimo = () => env.unauthenticatedContext().firestore();
const como = (uid, email = `${uid}@x.com`) => env.authenticatedContext(uid, { email }).firestore();
const admin = () => como("adm", ADMIN);
const semRegras = fn => env.withSecurityRulesDisabled(ctx => fn(ctx.firestore()));

const cadastro = (extra = {}) => ({ nome: "Ana Souza", telefone: "11999990000", calcado: 37, desejo: "Slim rosa", ...extra });
const TEL = "11999990000";

test("anônimo não cadastra mais", async () => {
  await assertFails(setDoc(doc(anonimo(), "cadastros", TEL), cadastro()));
});

test("logado cadastra com o próprio uid", async () => {
  await assertSucceeds(setDoc(doc(como("ana"), "cadastros", TEL), cadastro({ uid: "ana" })));
});

test("não cadastra em nome de outro uid", async () => {
  await assertFails(setDoc(doc(como("ana"), "cadastros", TEL), cadastro({ uid: "bia" })));
});

test("foto até o limite entra, maior que o limite não", async () => {
  const foto = n => "data:image/jpeg;base64," + "A".repeat(n);
  await assertSucceeds(setDoc(doc(como("ana"), "cadastros", TEL), cadastro({ uid: "ana", foto: foto(600000) })));
  await assertFails(setDoc(doc(como("bia"), "cadastros", "11888880000"), cadastro({ telefone: "11888880000", uid: "bia", foto: foto(800000) })));
});

test("dono lê o próprio cadastro e acha pela consulta de uid; outro não lê", async () => {
  await semRegras(db => setDoc(doc(db, "cadastros", TEL), cadastro({ uid: "ana" })));
  await assertSucceeds(getDoc(doc(como("ana"), "cadastros", TEL)));
  await assertSucceeds(getDocs(query(collection(como("ana"), "cadastros"), where("uid", "==", "ana"))));
  await assertFails(getDoc(doc(como("bia"), "cadastros", TEL)));
  await assertFails(getDocs(collection(como("bia"), "cadastros")));
});

test("cadastro antigo sem uid pode ser puxado por quem sabe o telefone", async () => {
  await semRegras(db => setDoc(doc(db, "cadastros", TEL), cadastro()));
  await assertSucceeds(updateDoc(doc(como("ana"), "cadastros", TEL), { uid: "ana" }));
  await assertSucceeds(getDoc(doc(como("ana"), "cadastros", TEL)));
});

test("cadastro que já tem dono não pode ser puxado nem sobrescrito por outro", async () => {
  await semRegras(db => setDoc(doc(db, "cadastros", TEL), cadastro({ uid: "ana" })));
  await assertFails(updateDoc(doc(como("bia"), "cadastros", TEL), { uid: "bia" }));
  await assertFails(setDoc(doc(como("bia"), "cadastros", TEL), cadastro({ uid: "bia" })));
});

test("dono edita, mas não troca o telefone nem mexe no token", async () => {
  await semRegras(db => setDoc(doc(db, "cadastros", TEL), cadastro({ uid: "ana" })));
  const ana = como("ana");
  await assertSucceeds(updateDoc(doc(ana, "cadastros", TEL), { desejo: "Top azul", foto: "data:image/jpeg;base64,AAAA" }));
  await assertFails(updateDoc(doc(ana, "cadastros", TEL), { telefone: "11777770000" }));
  await assertFails(updateDoc(doc(ana, "cadastros", TEL), { token: "x" }));
});

test("depois do sorteio ninguém cadastra nem edita", async () => {
  await semRegras(async db => {
    await setDoc(doc(db, "cadastros", TEL), cadastro({ uid: "ana" }));
    await setDoc(doc(db, "config", "sorteio"), { concluido: true });
  });
  await assertFails(updateDoc(doc(como("ana"), "cadastros", TEL), { desejo: "outra" }));
  await assertFails(setDoc(doc(como("bia"), "cadastros", "11888880000"), cadastro({ telefone: "11888880000", uid: "bia" })));
});

test("admin lê e edita tudo", async () => {
  await semRegras(db => setDoc(doc(db, "cadastros", TEL), cadastro({ uid: "ana" })));
  await assertSucceeds(getDocs(collection(admin(), "cadastros")));
  await assertSucceeds(updateDoc(doc(admin(), "cadastros", TEL), { token: "abc" }));
});

test("depois do sorteio o dono ainda acha o próprio cadastro com o token; outro não", async () => {
  await semRegras(async db => {
    await setDoc(doc(db, "cadastros", TEL), cadastro({ uid: "ana", token: "t1" }));
    await setDoc(doc(db, "config", "sorteio"), { concluido: true });
  });
  const meu = uid => query(collection(como(uid), "cadastros"), where("uid", "==", uid));
  assert.equal((await assertSucceeds(getDocs(meu("ana")))).docs[0].data().token, "t1");
  assert.equal((await assertSucceeds(getDocs(meu("bia")))).size, 0);
  await assertFails(getDoc(doc(como("bia"), "cadastros", TEL)));
});
