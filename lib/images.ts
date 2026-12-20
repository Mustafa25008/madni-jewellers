export const imageTypes = "image/jpeg,image/png,image/webp";
export function imageError(file: File) {
  if (file.size > 10_000_000) return "This image exceeds 10 MB. Choose a smaller file.";
  if (!file.size || !imageTypes.split(",").includes(file.type))
    return "Choose a valid JPEG, PNG or WebP image up to 10 MB.";
  return "";
}

export async function checkImage(file: File) {
  const error = imageError(file);
  if (error) return error;
  try {
    const bitmap = await createImageBitmap(file);
    bitmap.close();
    return "";
  } catch {
    return "Could not read this image. Choose another JPEG, PNG or WebP.";
  }
}
