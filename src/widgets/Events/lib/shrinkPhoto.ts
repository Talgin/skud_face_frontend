const MAX_SIDE = 1600; // plenty for a face, and a phone photo becomes a quick upload

export function fitInside(w: number, h: number, max = MAX_SIDE) {
  const k = Math.min(1, max / Math.max(w, h));
  return { width: Math.round(w * k), height: Math.round(h * k) };
}

/** The photo upright and small enough to send, as a JPEG. Fails if the browser cannot open the file. */
export async function shrinkPhoto(file: Blob): Promise<Blob> {
  const image = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const canvas = document.createElement("canvas");
  Object.assign(canvas, fitInside(image.width, image.height));
  const g = canvas.getContext("2d");
  if (!g) throw new Error("no canvas");
  g.fillStyle = "white"; // a transparent background would turn black
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("no picture"))),
      "image/jpeg",
      0.9,
    ),
  );
}
