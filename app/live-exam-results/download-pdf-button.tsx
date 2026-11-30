"use client";

// Opens the print dialog with only the branded result sheet (see the print-only sheet on the page); "Save as PDF" downloads
// it, ready to share (e.g. on WhatsApp). The file name the browser suggests comes from the page title, set here to the test.
export function DownloadPdfButton({ fileName }: { fileName: string }) {
  return (
    <button type="button" onClick={() => { const title = document.title; document.title = fileName; window.print(); window.setTimeout(() => { document.title = title; }, 1000); }}
      className="rounded-xl bg-red-700 px-3 py-1.5 text-sm font-black text-white shadow-sm hover:bg-red-800">
      ⬇ Download PDF
    </button>
  );
}
