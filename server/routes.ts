import type { Express } from "express";
import type { Server } from "http";
import multer from "multer";
import { parse } from "csv-parse/sync";
import pptxgen from "pptxgenjs";
import archiver from "archiver";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { addDays, format, parse as parseDate } from "date-fns";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }
});

function parseTime(tStr: string): string {
  if (!tStr) return "";
  let s = String(tStr).trim();
  s = s.replace(/:\s*(AM|PM)$/i, " $1");
  s = s.replace(/(\d)(AM|PM)$/i, "$1 $2");

  const formats = ["h:mm a", "h:mm:ss a", "HH:mm"];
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

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.post(api.generate.path, upload.fields([{ name: 'csv', maxCount: 1 }, { name: 'image', maxCount: 1 }]), async (req, res) => {
    try {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      const csvFile = files['csv']?.[0];
      const imageFile = files['image']?.[0];
      const folderName = req.body.folderName || `Presentaciones_${format(new Date(), "yyyyMMdd_HHmmss")}`;

      if (!csvFile) {
        return res.status(400).json({ message: "CSV file is required" });
      }

      const records = parse(csvFile.buffer, {
        columns: true,
        skip_empty_lines: true,
        trim: true
      }) as Array<Record<string, string>>;

      const required = ["event_start_date", "event_start_time", "event_end_time", "location_name", "event_name", "event_type_2"];
      if (records.length > 0) {
        const missing = required.filter(col => !(col in records[0]));
        if (missing.length > 0) {
          return res.status(400).json({ message: `Missing columns: ${missing.join(", ")}` });
        }
      }

      const processedEvents = records.map((row: any) => {
        const dateStr = row["event_start_date"];
        const dateObj = parseDate(dateStr, "M/d/yyyy", new Date());
        
        if (isNaN(dateObj.getTime())) {
          throw new Error(`Invalid date: ${dateStr}`);
        }

        return {
          ...row,
          dt_date: dateObj,
          start_time_24: parseTime(row["event_start_time"]),
          end_time_24: parseTime(row["event_end_time"]),
          weekend_start: getWeekendStart(dateObj),
          day_name: dateObj.getDay() === 5 ? "Venres" : (dateObj.getDay() === 6 ? "Sábado" : "Otro")
        };
      });

      const weekends = new Map<string, any[]>();
      processedEvents.forEach((ev: any) => {
        const key = ev.weekend_start.getTime();
        if (!weekends.has(String(key))) weekends.set(String(key), []);
        const arr = weekends.get(String(key))!;
        arr.push(ev);
      });

      const sortedKeys = Array.from(weekends.keys()).sort();
      
      const archive = archiver('zip', { zlib: { level: 9 } });
      res.attachment(`${folderName}.zip`);
      archive.pipe(res);

      let weekendIdx = 1;
      for (const key of sortedKeys) {
        const groupEvents = weekends.get(key);
        const folderId = weekendIdx++;
        const folderPath = `${folderId}/`;

        const days = ["Venres", "Sábado"];
        
        for (const dayName of days) {
          if (!groupEvents) continue;
          const dayEvents = groupEvents.filter((e: any) => e.day_name === dayName);
          
          if (dayEvents.length === 0) continue;

          try {
            // @ts-ignore
            const pres = new pptxgen.default();

            const slideW = 10;
            const slideH = 5.625;
            // Updated layout: Image is square top-left, 25% width (approx 2.5 inches)
            const imageSize = 2.5;
            const padding = 0.25;
            const contentLeft = imageSize + padding;
            const rightPad = 0.35;
            const titleTop = 0.35;
            const titleH = 0.75;
            const titleW = slideW - contentLeft - rightPad;
            const contentTop = titleTop + titleH + 0.35; // Increased spacing to avoid overlap
            const contentH = slideH - contentTop - 0.35;

            const locations = Array.from(new Set(dayEvents.map((e: any) => e["location_name"])));

            for (const loc of locations) {
              const locEvents = dayEvents
                .filter((e: any) => e["location_name"] === loc)
                .sort((a: any, b: any) => a.start_time_24.localeCompare(b.start_time_24));

              const slide = pres.addSlide();

              if (imageFile) {
                try {
                  const imageData = imageFile.buffer;
                  const base64Data = imageData.toString('base64');
                  const mimeType = imageFile.mimetype || 'image/png';
                  const dataUrl = `data:${mimeType};base64,${base64Data}`;
                  
                  slide.addImage({
                    data: dataUrl,
                    x: 0,
                    y: 0,
                    w: imageSize,
                    h: imageSize
                  });
                } catch (imgErr) {
                  console.error("Image error, using fallback:", imgErr);
                  slide.addShape("rect", {
                    x: 0,
                    y: 0,
                    w: imageSize,
                    h: imageSize,
                    fill: { color: "FFFFFF" }
                  });
                }
              } else {
                slide.addShape("rect", {
                  x: 0,
                  y: 0,
                  w: imageSize,
                  h: imageSize,
                  fill: { color: "FFFFFF" }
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
                valign: "middle"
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
                return { text: line, options: { breakLine: true } };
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

            const pptxBuffer = await pres.write({ outputType: "nodebuffer" }) as Buffer;
            archive.append(pptxBuffer, { name: `${folderPath}${dayName}.pptx` });
          } catch (dayErr) {
            console.error(`Error generating ${dayName} presentation:`, dayErr);
          }
        }
      }

      await archive.finalize();
      await storage.logGeneration({ folderName });

    } catch (error) {
      console.error("Generation error:", error);
      res.status(500).json({ message: "Error processing files", error: String(error) });
    }
  });

  return httpServer;
}
