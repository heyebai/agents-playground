import fs from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";
import { tool } from "langchain";
import { z } from "zod";

const sanitizeFilename = (filename: string) =>
  filename
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

export const createPdfReportTool = () =>
  tool(
    async (input: {
      title?: string;
      filename?: string;
      content: string;
    }) => {
      const reportsDir = path.resolve(process.cwd(), "reports");
      await fs.promises.mkdir(reportsDir, { recursive: true });

      const base =
        input.filename && input.filename.trim().length > 0
          ? sanitizeFilename(input.filename)
          : `price-report-${Date.now()}`;

      const filepath = path.join(reportsDir, base.endsWith(".pdf") ? base : `${base}.pdf`);

      const doc = new PDFDocument({
        size: "LETTER",
        margin: 54,
        info: {
          Title: input.title ?? "Price Report"
        }
      });

      const stream = fs.createWriteStream(filepath);
      doc.pipe(stream);

      doc.fontSize(18).text(input.title ?? "Price Report", { underline: true });
      doc.moveDown();
      doc.fontSize(11).text(input.content, { lineGap: 4 });
      doc.end();

      await new Promise<void>((resolve, reject) => {
        stream.on("finish", resolve);
        stream.on("error", reject);
      });

      return JSON.stringify({ path: filepath });
    },
    {
      name: "create_pdf_report",
      description:
        "Creates a human-readable PDF report from provided text content. Returns JSON with { path }.",
      schema: z.object({
        title: z.string().optional(),
        filename: z.string().optional(),
        content: z.string()
      })
    }
  );

