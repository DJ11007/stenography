import { readFile } from "node:fs/promises";
import path from "node:path";
import { formulaPracticeAccess } from "@/lib/formula-practice-access";

// The Word booklet PDF, only for students who may open Word Practice (and the admin), like the Excel booklet: it lives
// outside /public so it cannot be downloaded by its address alone; next.config.ts traces it into the deployment.
export async function GET() {
  const access = await formulaPracticeAccess("Word Practice");
  // A relative address: behind nginx, request.url is the server's own http://localhost:3000.
  if (access.state !== "ok") return new Response(null, { status: 303, headers: { Location: "/typing/word-practice" } });
  const file = await readFile(path.join(process.cwd(), "private", "word-booklet", "Samradhi-Word-2013-Booklet.pdf"));
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="Samradhi MS Word 2013 Booklet.pdf"',
      "Cache-Control": "private, no-store",
    },
  });
}
