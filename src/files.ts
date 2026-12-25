import { Platform, Linking } from "react-native";
import * as Picker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import { shareAsync } from "expo-sharing";
import { db, request, type Payload } from "./api";
import { workbook, xml, parseSheet } from "./excel";
const web = Platform.OS === "web";
export async function saveXlsx(title: string, values: string[][]) {
  const bytes = workbook(values);
  const name = title.replace(/[^a-z0-9]/gi, "-") + ".xlsx";
  if (web) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([new Uint8Array(bytes)], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
    );
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 15000);
  } else {
    const file = new File(Paths.cache, name);
    file.write(bytes);
    try {
      await shareAsync(file.uri);
    } finally {
      file.delete();
    }
  }
}
export async function printReport(title: string, values: string[][]) {
  const html =
    '<html><meta charset="utf-8"><style>body{font:14px sans-serif;color:#12294a;padding:22px}table{border-collapse:collapse;width:100%}td{padding:10px;border-bottom:1px solid #dae0ed}tr:first-child{background:#eff5ff;font-weight:bold}</style><h1>' +
    xml(title) +
    "</h1><table>" +
    values
      .map(
        (row) =>
          "<tr>" + row.map((v) => "<td>" + xml(v) + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</table></html>";
  if (web) {
    const frame = document.createElement("iframe");
    frame.style.position = "fixed";
    frame.style.left = "-9999px";
    frame.onload = () => {
      frame.contentWindow?.print();
      setTimeout(() => frame.remove(), 30000);
    };
    frame.srcdoc = html;
    document.body.appendChild(frame);
  } else {
    const { uri } = await Print.printToFileAsync({ html });
    try {
      await shareAsync(uri);
    } finally {
      new File(uri).delete();
    }
  }
}
async function pick(excel: boolean) {
  const picked = await Picker.getDocumentAsync({
    type: excel
      ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      : ["application/pdf", "image/jpeg", "image/png"],
    copyToCacheDirectory: true,
    base64: false,
  });
  if (picked.canceled) return;
  const file = picked.assets[0];
  if ((file.size ?? 0) > 5242880) throw Error("Maximum file size is 5 MB");
  const bytes = web
    ? new Uint8Array(await file.file!.arrayBuffer())
    : await new File(file.uri).bytes();
  return { file, bytes };
}
export async function readSheet(header: string[]) {
  const input = await pick(true);
  if (!input) return;
  if (!/\.xlsx$/i.test(input.file.name)) throw Error("Choose an .xlsx file");
  return parseSheet(input.bytes, header);
}
export async function upload(s: string, p: Payload) {
  const selected = await pick(false);
  if (!selected || !db) return;
  const { file, bytes } = selected;
  const signature = Array.from(bytes.slice(0, 4)).join(",");
  const mime =
    signature === "37,80,68,70"
      ? "application/pdf"
      : signature === "137,80,78,71"
        ? "image/png"
        : signature.startsWith("255,216,255,")
          ? "image/jpeg"
          : null;
  if (!mime || bytes.length > 5242880)
    throw Error("Choose a PDF, JPEG or PNG up to 5 MB");
  const stage = await request(s, "stage", { ...p, name: file.name });
  try {
    const { error } = await db.storage
      .from(stage.bucket)
      .upload(stage.path, new Uint8Array(bytes).buffer, { contentType: mime });
    if (error) throw error;
    await request(s, "finish", { id: stage.id });
  } catch (error) {
    // Cancellation never removes a finalized file, even after a lost success response.
    await db.functions.invoke("document-access", {
      body: { school: s, id: stage.id, cancel: true },
    });
    throw error;
  }
}
export async function openFile(school: string, id: string) {
  const { data, error } = await db!.functions.invoke("document-access", {
    body: { school, id },
  });
  if (error || !data?.url)
    throw Error("This file is unavailable. Refresh and check your access.");
  await Linking.openURL(data.url);
}
