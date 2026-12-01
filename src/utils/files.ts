/**
 * Converts a File (image or PDF) to a compact Data URL for local IndexedDB archiving.
 * Images are scaled down to max 1400px on the longest edge and saved as JPEG (0.82)
 * so tablet camera photos stay fast and lightweight in offline storage.
 */
export async function processFormFile(file: File): Promise<{
  dataUrl: string;
  mimeType: string;
  sizeBytes: number;
}> {
  if (file.type.startsWith('image/')) {
    try {
      const compressed = await compressImageToDataUrl(file, 1400, 0.82);
      const approxBytes = Math.round((compressed.length * 3) / 4);
      return {
        dataUrl: compressed,
        mimeType: 'image/jpeg',
        sizeBytes: approxBytes,
      };
    } catch {
      // Fallback to raw DataURL if canvas decoding fails (e.g., HEIC on some browsers)
    }
  }

  const dataUrl = await readFileAsDataUrl(file);
  return {
    dataUrl,
    mimeType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('خواندن فایل ناموفق بود'));
    };
    reader.onerror = () => reject(reader.error ?? new Error('خطا در خواندن فایل'));
    reader.readAsDataURL(file);
  });
}

function compressImageToDataUrl(file: File, maxDimension: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const result = canvas.toDataURL('image/jpeg', quality);
        URL.revokeObjectURL(objectUrl);
        resolve(result);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };
    img.src = objectUrl;
  });
}
