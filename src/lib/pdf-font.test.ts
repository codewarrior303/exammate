import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { jsPDF } from "jspdf";
import { registerPlusJakartaSans } from "./pdf-font";

test("embeds Plus Jakarta Sans regular and bold fonts in exported PDFs", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const file = new URL(String(input), "https://exammate.test").pathname.split("/").pop();
    assert.ok(file === "plus-jakarta-sans-500.ttf" || file === "plus-jakarta-sans-700.ttf");
    const font = await readFile(new URL(`../../public/fonts/${file}`, import.meta.url));
    return new Response(font);
  };

  try {
    const doc = new jsPDF();
    await registerPlusJakartaSans(doc);

    assert.deepEqual(doc.getFontList().PlusJakartaSans, ["normal", "bold"]);
    doc.setFont("PlusJakartaSans", "normal");
    doc.text("ExamMate", 10, 10);
    doc.setFont("PlusJakartaSans", "bold");
    doc.text("ExamMate", 10, 20);
    const output = new TextDecoder().decode(new Uint8Array(doc.output("arraybuffer")));
    assert.match(output, /\/FontFile2\s+\d+\s+0\s+R/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
