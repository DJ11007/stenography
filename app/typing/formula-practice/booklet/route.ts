import { readFile } from "node:fs/promises";
import path from "node:path";
import { formulaPracticeAccess } from "@/lib/formula-practice-access";

// The booklet PDF, only for students who may open Formula Practice (and the admin). It lives outside /public so
// it cannot be downloaded by its address alone; next.config.ts traces it into the deployment.
export async function GET() {
  const access = await formulaPracticeAccess();
  // A relative address: behind nginx, request.url is the server's own http://localhost:3000.
  if (access.state !== "ok") return new Response(null, { status: 303, headers: { Location: "/typing/formula-practice" } });
  const file = await readFile(path.join(process.cwd(), "private", "formula-practice", "Samradhi-Excel-Formula-Sheet.pdf"));
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="Samradhi Excel Formula Sheet.pdf"',
      "Cache-Control": "private, no-store",
    },
  });
}
