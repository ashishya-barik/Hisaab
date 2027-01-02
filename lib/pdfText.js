// Reads the text out of a statement PDF (done on the server; the file is not stored).
import { extractText, getDocumentProxy } from 'unpdf';

export async function pdfToText(buffer) {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  if (pdf.numPages > 200) throw Object.assign(new Error('Too many pages'), { code: 'TOO_LONG' });
  const { text } = await extractText(pdf, { mergePages: true });
  return text;
}
export const isPasswordError = (e) => e?.name === 'PasswordException' || /password/i.test(String(e?.message));