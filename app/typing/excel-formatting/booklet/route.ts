import { readFile } from "node:fs/promises";
import path from "node:path";
import { formulaPracticeAccess } from "@/lib/formula-practice-access";

// The Excel Formatting booklet PDF, only for students who may open Excel Formatting (and the admin), like the Excel booklet: it lives
// outside /public so it cannot be downloaded by its address alone; next.config.ts traces it into the deployment.
export async function GET() {
  const access = await formulaPracticeAccess("Excel Formatting");
  // A relative address: behind nginx, request.url is the server's own http://localhost:3000.
  if (access.state !== "ok") return new Response(null, { status: 303, headers: { Location: "/typing/excel-formatting" } });
  const file = await readFile(path.join(process.cwd(), "private", "excel-formatting-booklet", "Samradhi-Excel-Formatting-Booklet.pdf"));
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="Samradhi MS Excel 2013 Formatting Booklet.pdf"',
      "Cache-Control": "private, no-store",
    },
  });
}
