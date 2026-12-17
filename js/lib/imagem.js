// Reduz fotos de cupom para ~200 KB antes do envio ao Storage.

const ALVO_BYTES = 200 * 1024;
const LADO_MAX = 1600;

export async function reduzirImagem(arquivo, alvo = ALVO_BYTES) {
  const bitmap = await createImageBitmap(arquivo);
  let escala = Math.min(1, LADO_MAX / Math.max(bitmap.width, bitmap.height));
  let qualidade = 0.8;
  let blob;

  for (let tentativa = 0; tentativa < 8; tentativa++) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * escala);
    canvas.height = Math.round(bitmap.height * escala);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', qualidade));
    if (blob.size <= alvo) break;
    if (qualidade > 0.5) qualidade -= 0.1; else escala *= 0.8;
  }
  bitmap.close?.();
  return blob;
}
