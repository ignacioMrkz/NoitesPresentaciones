import { useMutation } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
// Lightweight CSV parser compatible with browser (supports quotes, commas)
function parseCsv(text: string): Array<Record<string, string>> {
  const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").filter(l => l.length > 0);
  if (lines.length === 0) return [];
  const parseLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && i + 1 < line.length && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur);
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out.map(s => s.trim());
  };
  const headers = parseLine(lines[0]);
  const rows: Array<Record<string, string>> = [];
  for (let idx = 1; idx < lines.length; idx++) {
    const fields = parseLine(lines[idx]);
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => { obj[h] = fields[i] ?? ""; });
    rows.push(obj);
  }
  return rows;
}
import JSZip from "jszip";
import pptxgen from "pptxgenjs";
import { addDays, format, parse as parseDate } from "date-fns";

interface GenerateParams {
  csvFile: File;
  imageFile: File | null;
  folderName: string;
}

export function useGeneratePPTX() {
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ csvFile, imageFile, folderName }: GenerateParams) => {
      const base = (import.meta as any).env?.VITE_API_BASE_URL?.replace(/\/$/, "");
      if (base) {
        const formData = new FormData();
        formData.append("csv", csvFile);
        if (imageFile) {
          formData.append("image", imageFile);
        }
        formData.append("folderName", folderName);
        const endpoint = `${base}${api.generate.path}`;
        const res = await fetch(endpoint, {
          method: api.generate.method,
          body: formData,
        });
        if (!res.ok) {
          const errorData = await res.json().catch(() => ({}));
          throw new Error(errorData.message || "Failed to generate presentations");
        }
        const blob = await res.blob();
        return { blob, skipped: 0 };
      }

      const csvText = await csvFile.text();
      const records = parseCsv(csvText) as Array<Record<string, string>>;

      const required = [
        "event_start_date",
        "event_start_time",
        "event_end_time",
        "location_name",
        "event_name",
        "event_type_2",
      ];
      if (records.length > 0) {
        const missing = required.filter((col) => !(col in records[0]));
        if (missing.length > 0) {
          throw new Error(`Missing columns: ${missing.join(", ")}`);
        }
      }

      function parseTime(tStr: string): string {
        if (!tStr) return "";
        let s = String(tStr).trim();
        s = s.replace(/:\s*(AM|PM)\.?$/i, " $1");
        s = s.replace(/(\d)(AM|PM)\.?$/i, "$1 $2");
        s = s.replace(/\./g, ":");
        s = s.replace(/\s+/g, " ");
        const formats = ["h:mm a", "h:mm:ss a", "HH:mm", "H:mm", "HH:mm:ss"];
        for (const fmt of formats) {
          try {
            const d = parseDate(s, fmt, new Date());
            if (!isNaN(d.getTime())) {
              const result = format(d, "HH:mm");
              if (result === "23:59") return "00:00";
              return result;
            }
          } catch (e) {}
        }
        return s;
      }

      function getWeekendStart(date: Date): Date {
        const jsDay = date.getDay();
        const pyDay = (jsDay + 6) % 7;
        const daysToSubtract = pyDay - 4;
        return addDays(date, -daysToSubtract);
      }

      function parseDateFlexible(dateStr: string): Date | null {
        const candidates = [
          "M/d/yyyy",
          "MM/dd/yyyy",
          "d/M/yyyy",
          "dd/MM/yyyy",
          "yyyy-MM-dd",
        ];
        for (const fmt of candidates) {
          try {
            const d = parseDate(dateStr, fmt, new Date());
            if (!isNaN(d.getTime())) return d;
          } catch (e) {}
        }
        return null;
      }

      let skipped = 0;
      const processedEvents = records.flatMap((row: any) => {
        const dateStr = row["event_start_date"] || row["date"] || "";
        const dateObj = parseDateFlexible(dateStr);
        if (!dateObj) {
          skipped++;
          return [] as any[];
        }
        return [
          {
            ...row,
            dt_date: dateObj,
            start_time_24: parseTime(row["event_start_time"] || row["start_time"] || ""),
            end_time_24: parseTime(row["event_end_time"] || row["end_time"] || ""),
            weekend_start: getWeekendStart(dateObj),
            day_name:
              dateObj.getDay() === 5
                ? "Venres"
                : dateObj.getDay() === 6
                ? "Sábado"
                : "Otro",
          },
        ];
      });

      const weekends = new Map<string, any[]>();
      processedEvents.forEach((ev: any) => {
        const key = String(ev.weekend_start.getTime());
        if (!weekends.has(key)) weekends.set(key, []);
        weekends.get(key)!.push(ev);
      });

      const sortedKeys = Array.from(weekends.keys()).sort();
      const zip = new JSZip();
      let weekendIdx = 1;

      async function fileToDataURL(file: File): Promise<string> {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      }

      const imageDataUrl = imageFile ? await fileToDataURL(imageFile) : null;

      for (const key of sortedKeys) {
        const groupEvents = weekends.get(key);
        const folderId = weekendIdx++;
        const folderPath = `${folderId}/`;
        const days = ["Venres", "Sábado"];
        for (const dayName of days) {
          if (!groupEvents) continue;
          const dayEvents = groupEvents.filter((e: any) => e.day_name === dayName);
          if (dayEvents.length === 0) continue;
          const PptxCtor = (pptxgen as any).default ?? (pptxgen as any);
          // @ts-ignore
          const pres = new PptxCtor();
          const slideW = 10;
          const slideH = 5.625;
          const imageSize = 2.5;
          const padding = 0.25;
          const contentLeft = imageSize + padding;
          const rightPad = 0.35;
          const titleTop = 0.35;
          const titleH = 0.75;
          const titleW = slideW - contentLeft - rightPad;
          const contentTop = titleTop + titleH + 0.35;
          const contentH = slideH - contentTop - 0.35;
          const locations = Array.from(
            new Set(dayEvents.map((e: any) => e["location_name"]))
          );
          for (const loc of locations) {
            const locEvents = dayEvents
              .filter((e: any) => e["location_name"] === loc)
              .sort((a: any, b: any) =>
                String(a.start_time_24).localeCompare(String(b.start_time_24))
              );
            const slide = pres.addSlide();
            if (imageDataUrl) {
              slide.addImage({
                data: imageDataUrl,
                x: 0,
                y: 0,
                w: imageSize,
                h: imageSize,
              });
            } else {
              slide.addShape("rect", {
                x: 0,
                y: 0,
                w: imageSize,
                h: imageSize,
                fill: { color: "FFFFFF" },
              });
            }
            slide.addText(`${dayName} ${loc}`, {
              x: 0,
              y: titleTop,
              w: slideW,
              h: titleH,
              fontFace: "Arial",
              fontSize: 32,
              bold: true,
              color: "000000",
              align: "center",
              valign: "middle",
            });
            const textItems = locEvents.map((ev: any) => {
              const start = ev.start_time_24 || "";
              const end = ev.end_time_24 || "";
              const name = ev.event_name || "";
              const etype = String(ev.event_type_2 || "").trim();
              let line = `${start}-${end} ${name}`;
              if (etype && etype.toLowerCase() !== "nan" && etype !== "12-30") {
                const match = etype.match(/\d+/);
                if (match) {
                  line += ` +${match[0]}`;
                }
              }
              return { text: line, options: { breakLine: true } } as any;
            });
            slide.addText(textItems, {
              x: contentLeft,
              y: contentTop,
              w: titleW,
              h: contentH,
              fontFace: "Arial",
              fontSize: 16,
              color: "000000",
              valign: "top",
              align: "left",
              lineSpacing: 28,
            });
          }
          try {
            const blob = (await pres.write({ outputType: "blob" })) as Blob;
            zip.file(`${folderPath}${dayName}.pptx`, blob);
          } catch (e) {
            // ignore slide write errors and continue
          }
        }
      }

      const zipBlob = await zip.generateAsync({ type: "blob" });
      return { blob: zipBlob, skipped };
    },
    onSuccess: (payload, variables) => {
      const { blob, skipped } = payload as { blob: Blob; skipped: number };
      // Create a link to download the blob
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      // Use the folder name + .zip, or a default
      const filename = variables.folderName 
        ? `${variables.folderName}.zip` 
        : "presentaciones.zip";
        
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      link.remove();
      window.URL.revokeObjectURL(url);

      toast({
        title: "¡Éxito!",
        description: skipped > 0
          ? `Presentaciones generadas. ${skipped} filas se omitieron por formato inválido.`
          : "Presentaciones generadas y descargadas correctamente.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}
