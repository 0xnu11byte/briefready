import type { BriefSections, PriorityQuestion } from "./types";
import type { LogEntry } from "./changeReview";
import type { Content } from "pdfmake/interfaces";

export type Terms = { cost: string; time: string };
export function sections(
  b: BriefSections,
  questions: PriorityQuestion[],
  log: LogEntry[],
  terms: Terms,
) {
  const items = (rows: typeof b.confirmed_deliverables) =>
    rows.map(
      (r) =>
        r.label.replace(/: Excluded: /i, " · ") +
        (r.evidence_source === "user" ? " (manual entry)" : ""),
    );
  return [
    { title: "Included work", lines: items(b.confirmed_deliverables) },
    { title: "Outside scope", lines: items(b.confirmed_exclusions) },
    { title: "To be confirmed", lines: items(b.to_be_confirmed) },
    {
      title: "Questions for the client",
      lines: [
        ...new Set([
          ...log
            .filter(
              (x, i) =>
                x.choice === "ask" &&
                !log
                  .slice(i + 1)
                  .some(
                    (y) =>
                      x.after.title === y.after.title &&
                      x.after.category === y.after.category,
                  ),
            )
            .map((x) => x.question),
          ...questions.map((q) => q.question),
        ]),
      ],
    },
    {
      title: "Change report",
      lines: log.map(
        (e) =>
          "Reply " +
          e.round +
          " · " +
          e.after.title +
          " · " +
          (e.choice === "apply"
            ? "Applied"
            : e.choice === "ask"
              ? "Awaiting clarification"
              : "Kept current") +
          " · " +
          (e.before?.summary || "New") +
          " to " +
          e.after.summary,
      ),
    },
    {
      title: "Proposed terms for changes",
      lines: [
        "Additional cost · " + (terms.cost || "To be agreed"),
        "Delivery impact · " + (terms.time || "To be agreed"),
      ],
    },
  ].filter((x) => x.lines.length);
}
export type Sections = ReturnType<typeof sections>;
export function documentText(name: string, groups: Sections) {
  return [
    name,
    ...groups.map(
      (g) => g.title + "\n" + g.lines.map((x) => "• " + x).join("\n"),
    ),
  ].join("\n\n");
}
export const palettes = {
  Aurora: "116052",
  Executive: "273e71",
  Minimal: "343434",
};
export type Cover = {
  theme: keyof typeof palettes;
  author: string;
  client: string;
  version: string;
  logo: string;
  status: string;
};
function credits(c: Cover) {
  return [
    c.author && "Prepared by " + c.author,
    c.client && "For " + c.client,
    c.version && "Version " + c.version,
    "Review · " + c.status,
  ].filter(Boolean);
}
export async function word(name: string, groups: Sections, c?: Cover) {
  const accent = palettes[c?.theme ?? "Aurora"];

  const { Document, Paragraph, TextRun, Packer, ImageRun, PageBreak } =
    await import("docx");
  const line = (text: string, size = 23, bold = false, color = "263B39") =>
    new Paragraph({
      spacing: { before: bold ? 265 : 65, after: 90 },
      children: [new TextRun({ text, size, bold, color })],
    });
  const doc = new Document({
    sections: [
      {
        children: [
          ...(c?.logo
            ? [
                new Paragraph({
                  children: [
                    new ImageRun({
                      type: "png",
                      data: Uint8Array.from(atob(c.logo.split(",")[1]), (x) =>
                        x.charCodeAt(0),
                      ),
                      transformation: { width: 112, height: 56 },
                    }),
                  ],
                }),
              ]
            : []),
          line("BRIEFREADY    /    PROJECT SCOPE", 21, true, accent),
          line(name, 40, true),
          ...(c
            ? [
                ...credits(c).map((x) => line(x)),
                new Paragraph({ children: [new PageBreak()] }),
              ]
            : []),
          ...groups.flatMap((g) => [
            line(g.title, 27, true, accent),
            ...g.lines.map((x) => line("•  " + x)),
          ]),
          line(
            "Draft for review  ·  Confirm open items before work starts.",
            19,
          ),
        ],
      },
    ],
  });
  const url = URL.createObjectURL(await Packer.toBlob(doc));
  const a = document.createElement("a");
  a.href = url;
  a.download = "BriefReady.docx";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
export async function pdf(
  name: string,
  groups: Sections,
  c?: Cover,
  preview?: (b: Blob) => void,
) {
  const accent = "#" + palettes[c?.theme ?? "Aurora"];
  const engine = (await import("pdfmake/build/pdfmake")).default;
  const fonts = {
    Sans: { normal: "NotoSans-Regular.ttf", bold: "NotoSans-Bold.ttf" },
    Hindi: {
      normal: "NotoSansDevanagari-Regular.ttf",
      bold: "NotoSansDevanagari-Regular.ttf",
    },
  };
  const vfs: Record<string, string> = {};
  await Promise.all(
    [...new Set(Object.values(fonts).flatMap((x) => Object.values(x)))].map(
      async (file) => {
        const r = await fetch("/type/" + file);
        if (!r.ok) throw Error("Font unavailable");
        const bytes = new Uint8Array(await r.arrayBuffer());
        let s = "";
        for (let i = 0; i < bytes.length; i += 8192)
          s += String.fromCharCode(...bytes.subarray(i, i + 8192));
        vfs[file] = btoa(s);
      },
    ),
  );
  const spans = (s: string) =>
    s
      .split(/([\u0900-\u097f]+)/)
      .filter(Boolean)
      .map((text) => ({
        text,
        font: /[\u0900-\u097f]/.test(text) ? "Hindi" : "Sans",
      }));
  const content: Content[] = [];
  if (c) {
    content.push({
      canvas: [{ type: "rect", x: 0, y: 0, w: 506, h: 8, color: accent }],
      margin: [0, 0, 0, 48],
    });
    if (c.logo)
      content.push({ image: c.logo, width: 112, margin: [0, 0, 0, 18] });
    content.push(
      {
        text: "BRIEFREADY    /    PROJECT PROPOSAL",
        characterSpacing: 2,
        color: accent,
        bold: true,
      },
      {
        text: spans(name),
        margin: [0, 42, 0, 32],
        fontSize: 29,
        bold: true,
        color: accent,
      },
    );
    for (const value of credits(c))
      content.push({ text: spans(value), fontSize: 13, margin: [0, 8, 0, 0] });
    content.push({
      text: "Check open items and confirm proposed terms before starting.",
      margin: [0, 50, 0, 0],
      pageBreak: "after",
    });
  }
  content.push(
    {
      text: "BRIEFREADY    /    PROJECT SCOPE",
      characterSpacing: 2,
      bold: true,
      color: accent,
    },
    { text: spans(name), fontSize: 23, bold: true, margin: [0, 9, 0, 12] },
  );
  for (const g of groups) {
    content.push({
      text: g.title,
      bold: true,
      fontSize: 13,
      color: accent,
      margin: [0, 10, 0, 4],
    });
    for (const l of g.lines)
      content.push({ text: spans("•   " + l), margin: [0, 1, 0, 3] });
  }
  const file = engine.createPdf(
    {
      pageSize: "A4",
      pageMargins: [44, 46, 44, 52],
      defaultStyle: {
        font: "Sans",
        fontSize: 10,
        lineHeight: 1.13,
        color: "#193A36",
      },
      content,
      footer: (page, n) => ({
        text:
          "BriefReady    /    Draft for review                                         " +
          page +
          " of " +
          n,
        margin: [44, 10],
        color: "#387064",
        fontSize: 9,
      }),
    },
    undefined,
    fonts,
    vfs,
  );
  if (preview) {
    await new Promise<void>((resolve) =>
      file.getBlob((blob) => {
        preview(blob);
        resolve();
      }),
    );
    return;
  }
  file.download(
    name === "Scope change report"
      ? "BriefReady-Changes.pdf"
      : "BriefReady.pdf",
  );
}
