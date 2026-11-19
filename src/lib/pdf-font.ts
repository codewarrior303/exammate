import type { jsPDF } from "jspdf";

const FONT_FILES = [
  { file: "plus-jakarta-sans-500.ttf", style: "normal" },
  { file: "plus-jakarta-sans-700.ttf", style: "bold" },
] as const;

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

export async function registerPlusJakartaSans(doc: jsPDF): Promise<void> {
  const fonts = await Promise.all(
    FONT_FILES.map(async ({ file }) => {
      const response = await fetch(`/fonts/${file}`);
      if (!response.ok) throw new Error(`Could not load the PDF font: ${file}`);
      return response.arrayBuffer();
    }),
  );

  FONT_FILES.forEach(({ file, style }, index) => {
    doc.addFileToVFS(file, toBase64(fonts[index]!));
    doc.addFont(file, "PlusJakartaSans", style);
  });
}
