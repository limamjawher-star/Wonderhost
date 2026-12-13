export function movePhoto(images: string[], fromIndex: number, toIndex: number): string[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= images.length ||
    toIndex >= images.length ||
    fromIndex === toIndex
  ) {
    return images;
  }
  const next = [...images];
  const [item] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, item);
  return next;
}

export function setCoverPhoto(images: string[], index: number): string[] {
  return movePhoto(images, index, 0);
}

export function removePhotoAt(images: string[], index: number): string[] {
  if (index < 0 || index >= images.length) return images;
  return images.filter((_, i) => i !== index);
}
