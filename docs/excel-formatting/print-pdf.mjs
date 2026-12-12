// Prints docs/excel-formatting/excel-formatting-booklet.html to the PDF the website serves
// (private/excel-formatting-booklet/Samradhi-Excel-Formatting-Booklet.pdf) with headless Chrome or Edge.
// Run from the repo root after build-booklet.mjs: node docs/excel-formatting/print-pdf.mjs
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const browsers = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"];
const browser = browsers.find((file) => existsSync(file));
if (!browser) throw new Error("Chrome or Edge not found");
const html = path.resolve("docs/excel-formatting/excel-formatting-booklet.html");
const out = path.resolve("private/excel-formatting-booklet/Samradhi-Excel-Formatting-Booklet.pdf");
mkdirSync(path.dirname(out), { recursive: true });
execFileSync(browser, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", `--print-to-pdf=${out}`, pathToFileURL(html).href], { stdio: "inherit" });
console.log(`written ${out}`);
