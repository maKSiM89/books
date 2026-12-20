export const MAX_PHOTOS = 6;
/** Документ Firestore — не більше 1 МіБ; залишаємо запас на решту полів. */
export const MAX_PHOTOS_CHARS = 900_000;

const MAX_SIDE = 900;
const TARGET_CHARS = MAX_PHOTOS_CHARS / MAX_PHOTOS;

/** Зменшує фото в браузері й повертає JPEG data URL. */
export async function resizeImage(file: Blob): Promise<string> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext('2d')!;
  // Білий фон: у JPEG немає прозорості.
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();

  let url = '';
  for (const quality of [0.8, 0.6, 0.45]) {
    url = canvas.toDataURL('image/jpeg', quality);
    if (url.length <= TARGET_CHARS) break;
  }
  return url;
}
