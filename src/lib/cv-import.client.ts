export const MAX_CV_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_CV_TEXT_CHARS = 12_000;
const MAX_PDF_PAGES = 12;

export type CVFileFormat = "pdf" | "docx" | "txt";

export function validateCVFile(file: Pick<File, "name" | "size" | "type">): CVFileFormat {
  if (!file.size) throw new Error("This file is empty. Choose a CV with text in it.");
  if (file.size > MAX_CV_FILE_BYTES) throw new Error("Choose a CV smaller than 5 MB.");

  const extension = file.name.split(".").pop()?.toLowerCase();
  const format =
    extension === "pdf" || extension === "docx" || extension === "txt" ? extension : null;
  if (!format)
    throw new Error("Choose a PDF, DOCX or TXT file. Older .doc files are not supported.");

  const allowedMimeTypes: Record<CVFileFormat, string[]> = {
    pdf: ["application/pdf", "application/x-pdf", "application/octet-stream"],
    docx: [
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/zip",
      "application/octet-stream",
    ],
    txt: ["text/plain", "application/octet-stream"],
  };
  // Browsers and mobile file pickers may omit the MIME type.
  if (file.type && !allowedMimeTypes[format].includes(file.type)) {
    throw new Error("The file type does not match its extension. Export your CV again and retry.");
  }
  return format;
}

export function normaliseCVText(text: string): string {
  const clean = text.replace(/\r\n?/g, "\n").replaceAll("\u0000", "").trim();
  if (clean.length < 80) {
    throw new Error(
      "We could not find enough selectable text. For a scanned PDF, use OCR or paste your CV text.",
    );
  }
  if (clean.length > MAX_CV_TEXT_CHARS) {
    throw new Error("This CV is too long to analyse. Shorten it to 12,000 characters, then retry.");
  }
  return clean;
}

async function extractPdf(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  const { default: workerUrl } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > MAX_PDF_PAGES) {
      throw new Error("Choose a PDF of 12 pages or fewer, or paste the relevant CV text.");
    }
    const pages: string[] = [];
    for (let index = 1; index <= pdf.numPages; index += 1) {
      const page = await pdf.getPage(index);
      const { items } = await page.getTextContent();
      pages.push(
        items
          .filter((item): item is typeof item & { str: string; hasEOL: boolean } => "str" in item)
          .map((item) => `${item.str}${item.hasEOL ? "\n" : " "}`)
          .join(""),
      );
      page.cleanup();
      if (pages.join("\n").length > MAX_CV_TEXT_CHARS) {
        throw new Error(
          "This CV is too long to analyse. Shorten it to 12,000 characters, then retry.",
        );
      }
    }
    return pages.join("\n");
  } finally {
    await task.destroy();
  }
}

async function assertFileSignature(file: File, format: CVFileFormat): Promise<void> {
  if (format === "txt") return;
  const start = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  const valid =
    format === "pdf"
      ? new TextDecoder("latin1").decode(start).includes("%PDF-")
      : start[0] === 0x50 && start[1] === 0x4b && start[2] === 0x03 && start[3] === 0x04;
  if (!valid)
    throw new Error("This file does not look like a valid PDF or DOCX. Export it again and retry.");
}

/** Extract locally: only the returned text is sent to AI when the user explicitly analyses it. */
export async function extractCVText(file: File): Promise<string> {
  const format = validateCVFile(file);
  await assertFileSignature(file, format);
  try {
    if (format === "txt") return normaliseCVText(await file.text());
    if (format === "pdf") return normaliseCVText(await extractPdf(file));

    const mammoth = await import("mammoth/mammoth.browser.js");
    const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return normaliseCVText(value);
  } catch (error) {
    if (error instanceof Error && /^(Choose|This CV|We could not)/.test(error.message)) throw error;
    throw new Error("We could not read this CV. Try exporting it as a text-based PDF or DOCX.");
  }
}
