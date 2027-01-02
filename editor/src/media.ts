// Las imágenes que admite el editor. Lo leen el servidor y el panel: lo que se ofrece subir es lo que se acepta.
export const IMAGES: Record<string, string> = {
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};
export const MAX_IMAGE_MB = 20;
