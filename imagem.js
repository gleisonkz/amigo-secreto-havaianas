export function encolher(w, h, max) {
  const f = Math.min(1, max / Math.max(w, h));
  return { w: Math.round(w * f), h: Math.round(h * f) };
}

// Firestore guarda até ~1 MB por documento; a foto vai junto do cadastro (Storage pediria plano pago)
export async function reduzirFoto(arquivo, max = 1000, limite = 600000) {
  const bmp = await createImageBitmap(arquivo);
  const { w, h } = encolher(bmp.width, bmp.height, max);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  c.getContext("2d").drawImage(bmp, 0, 0, w, h);
  for (let q = 0.8; q >= 0.35; q -= 0.15) {
    const url = c.toDataURL("image/jpeg", q);
    if (url.length <= limite) return url;
  }
  throw new Error("foto grande demais");
}
