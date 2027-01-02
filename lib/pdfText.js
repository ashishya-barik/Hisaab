// Reads the text out of a statement PDF (done on the server; the file is not stored).
import { extractText, getDocumentProxy } from 'unpdf';

// password is only used to open this one file. It is never saved or logged.
export async function pdfToText(buffer, password) {
  const pdf = await getDocumentProxy(new Uint8Array(buffer), password ? { password } : {});
  if (pdf.numPages > 200) throw Object.assign(new Error('Too many pages'), { code: 'TOO_LONG' });
  const { text } = await extractText(pdf, { mergePages: true });
  return text;
}
// null = some other problem | 'needed' = the PDF is locked and no password was given | 'wrong' = the password did not open it
export function passwordProblem(e) {
  if (e?.name !== 'PasswordException' && !/password/i.test(String(e?.message))) return null;
  return e?.code === 2 || /incorrect/i.test(String(e?.message)) ? 'wrong' : 'needed';
}