import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { XMLParser } from "fast-xml-parser";
export const columns = [
  "admission",
  "roll",
  "name",
  "phone",
  "guardian",
  "guardian_phone",
];
export const xml = (v: unknown) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
const main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const rel =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const relationship = (type: string, target: string) =>
  strToU8(
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' +
      rel +
      "/" +
      type +
      '" Target="' +
      target +
      '"/></Relationships>',
  );
// Inline text cells preserve leading zeroes and cannot execute as formulas.
export function workbook(rows: string[][]) {
  const sheet = rows
    .map(
      (row, i) =>
        '<row r="' +
        (i + 1) +
        '">' +
        row
          .map(
            (v, j) =>
              '<c r="' +
              String.fromCharCode(65 + j) +
              (i + 1) +
              '" t="inlineStr"><is><t xml:space="preserve">' +
              xml(v) +
              "</t></is></c>",
          )
          .join("") +
        "</row>",
    )
    .join("");
  return zipSync({
    "[Content_Types].xml": strToU8(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    ),
    "_rels/.rels": relationship("officeDocument", "xl/workbook.xml"),
    "xl/workbook.xml": strToU8(
      '<workbook xmlns="' +
        main +
        '" xmlns:r="' +
        rel +
        '"><sheets><sheet name="School Office" sheetId="1" r:id="rId1"/></sheets></workbook>',
    ),
    "xl/_rels/workbook.xml.rels": relationship(
      "worksheet",
      "worksheets/sheet1.xml",
    ),
    "xl/worksheets/sheet1.xml": strToU8(
      '<worksheet xmlns="' +
        main +
        '"><cols><col min="1" max="26" width="24" customWidth="1"/></cols><sheetData>' +
        sheet +
        "</sheetData></worksheet>",
    ),
  });
}
export function parseSheet(bytes: Uint8Array, header = columns) {
  if (bytes.length > 3 * 1024 * 1024) throw Error("Workbook exceeds 3 MB");
  let size = 0;
  const files = unzipSync(bytes, {
    filter: (f) => {
      if (
        !["xl/worksheets/sheet1.xml", "xl/sharedStrings.xml"].includes(f.name)
      )
        return false;
      size += f.originalSize;
      if (size > 8000000) throw Error("Workbook is too large");
      return true;
    },
  });
  const parse = (file: string) => {
    if (!files[file]) throw Error("Use the Excel template with one worksheet");
    const text = strFromU8(files[file]);
    if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw Error("Unsupported XML");
    return new XMLParser({
      ignoreAttributes: false,
      parseTagValue: false,
      removeNSPrefix: true,
      trimValues: false,
      isArray: (n) => ["si", "c", "row", "r"].includes(n),
    }).parse(text);
  };
  const strings = files["xl/sharedStrings.xml"]
    ? parse("xl/sharedStrings.xml").sst.si
    : [];
  const rows = parse("xl/worksheets/sheet1.xml").worksheet.sheetData.row;
  if (!rows || rows.length < 2 || rows.length > 1001)
    throw Error("Enter 1–1000 rows");
  const result: Record<string, string>[] = [];
  for (const [i, row] of rows.entries()) {
    const values = header.map(() => "");
    if (Number(row["@_r"]) !== i + 1)
      throw Error("Remove blank spreadsheet rows");
    for (const cell of row.c ?? []) {
      const ref = cell["@_r"] ?? "";
      const j = ref.charCodeAt(0) - 65;
      if (!/^[A-Z]\d+$/.test(ref) || j >= header.length || cell.f !== undefined)
        throw Error("Unexpected column or formula in row " + (i + 1));
      const t = cell["@_t"];
      const content = t === "s" ? strings[Number(cell.v)] : cell.is;
      const val = content?.t ?? cell.v ?? "";
      values[j] = String(val["#text"] ?? val).trim();
    }
    if (!i) {
      if (header.some((h, j) => values[j] !== h))
        throw Error("Column names must match the template");
      continue;
    }
    result.push(Object.fromEntries(header.map((h, j) => [h, values[j]])));
  }
  return result;
}
