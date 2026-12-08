// Membros do grupo "Geral" no WhatsApp (24); a "Linda" do grupo é a Amanda Souza
export const PARTICIPANTES = [
  "Ademar Campos", "Caio", "Cristiane Marques", "Daniel Thomaz", "Daniela Thomaz",
  "Eduardo", "Gabriel", "Gleison", "Hugo Perecin", "João Lucas Gomes", "Kailany",
  "Amanda Souza", "Luiz", "Matheus Rodrigues", "Melina Rodrigues", "Pablo", "Pedro",
  "Rebeca Rodrigues", "Rubens Junior", "Samyra Ferrari", "Sophia Stephani",
  "Vitoria Sthefani", "Will", "William Fernandes"
];

// Casa só pelo primeiro nome: no WhatsApp vários estão sem sobrenome, e na lista nenhum primeiro nome se repete
const primeiro = nome => nome.trim().split(/\s+/)[0].normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function conferir(participantes, cadastros) {
  const livres = [...cadastros];
  const ok = [], faltam = [];
  for (const p of participantes) {
    const i = livres.findIndex(c => primeiro(c.nome) === primeiro(p));
    if (i < 0) faltam.push(p);
    else ok.push({ participante: p, cadastro: livres.splice(i, 1)[0] });
  }
  return { ok, faltam, extras: livres };
}
