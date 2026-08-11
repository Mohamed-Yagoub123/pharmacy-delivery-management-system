import { mkdir, writeFile } from "fs/promises";
import path from "path";

function stripDataUrl(input: string) {
  const match = /^data:([^;]+);base64,(.+)$/i.exec(input.trim());
  if (match) {
    return { mime: match[1], buffer: Buffer.from(match[2], "base64") };
  }
  return { mime: "image/jpeg", buffer: Buffer.from(input, "base64") };
}

function extForMime(mime: string) {
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  return "jpg";
}

/** Save a base64 / data-URL image under public/proof and return a public URL path. */
export async function saveProofImage(
  deliveryId: string,
  kind: "photo" | "fail" | "signature",
  base64: string
) {
  const cleaned = base64.trim();
  if (!cleaned) return null;
  const { mime, buffer } = stripDataUrl(cleaned);
  if (buffer.length < 32 || buffer.length > 3_500_000) {
    throw new Error("Proof image is invalid or too large");
  }
  const dir = path.join(process.cwd(), "public", "proof");
  await mkdir(dir, { recursive: true });
  const filename = `${deliveryId}-${kind}-${Date.now()}.${extForMime(mime)}`;
  await writeFile(path.join(dir, filename), buffer);
  return `/proof/${filename}`;
}
