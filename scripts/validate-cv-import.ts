import assert from "node:assert/strict";
import { Document, Packer, Paragraph } from "docx";
import {
  MAX_CV_FILE_BYTES,
  extractCVText,
  normaliseCVText,
  validateCVFile,
} from "../src/lib/cv-import.client";

assert.equal(validateCVFile({ name: "Alex CV.PDF", size: 1024, type: "application/pdf" }), "pdf");
assert.equal(validateCVFile({ name: "Alex CV.docx", size: 1024, type: "" }), "docx");
assert.equal(
  validateCVFile({ name: "Alex CV.docx", size: 1024, type: "application/octet-stream" }),
  "docx",
);
assert.equal(validateCVFile({ name: "Alex CV.txt", size: 1024, type: "text/plain" }), "txt");
assert.throws(() => validateCVFile({ name: "Alex CV.doc", size: 1024, type: "" }), /not supported/);
assert.throws(() => validateCVFile({ name: "Alex CV.pdf", size: 0, type: "" }), /empty/);
assert.throws(
  () => validateCVFile({ name: "Alex CV.pdf", size: MAX_CV_FILE_BYTES + 1, type: "" }),
  /smaller than 5 MB/,
);
assert.throws(
  () => validateCVFile({ name: "Alex CV.pdf", size: 1024, type: "image/png" }),
  /does not match/,
);

const cv = "A".repeat(80);
assert.equal(normaliseCVText(`\r\n${cv}\r\n`), cv);
assert.throws(() => normaliseCVText("Only an image"), /scanned PDF/);
assert.throws(() => normaliseCVText("A".repeat(12_001)), /too long/);
assert.equal(await extractCVText(new File([cv], "my-cv.txt", { type: "text/plain" })), cv);
await assert.rejects(
  () => extractCVText(new File([cv], "fake.pdf", { type: "application/pdf" })),
  /valid PDF/,
);

const cvSentence =
  "Experienced customer service professional with five years of retail support and strong communication skills.";
const document = new Document({ sections: [{ children: [new Paragraph(cvSentence)] }] });
const docx = await Packer.toBuffer(document);
assert.equal(
  await extractCVText(
    new File([docx], "my-cv.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }),
  ),
  cvSentence,
);
console.log("CV import validation passed");
