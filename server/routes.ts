import type { Express } from "express";
import type { Server } from "http";
import multer from "multer";
import { parse } from "csv-parse/sync";
import * as PptxGenJSModule from "pptxgenjs";
import archiver from "archiver";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { addDays, format, parse as parseDate } from "date-fns";

const PptxGenJS = (PptxGenJSModule as any).default || PptxGenJSModule;

// Multer setup for in-memory file handling
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

// Helper: Parse time string to HH:MM
function parseTime(tStr: string): string {
  if (!tStr) return "";
  let s = String(tStr).trim();

  // Normalize 8:00:PM -> 8:00 PM
  s = s.replace(/:\s*(AM|PM)$/i, " $1");
  s = s.replace(/(\d)(AM|PM)$/i, "$1 $2");

  const formats = ["h:mm a", "h:mm:ss a", "HH:mm"];
  for (const fmt of formats) {
    try {
      const d = parseDate(s, fmt, new Date());
      if (!isNaN(d.getTime())) {
        return format(d, "HH:mm");
      }
    } catch (e) { }
  }
  return s; // fallback
}

// Helper: Get Friday of the weekend
function getWeekendStart(date: Date): Date {
  // Python: weekday() 0=Mon...4=Fri. 
  // JS: getDay() 0=Sun, 1=Mon...5=Fri, 6=Sat.
  // We want to map JS day to Python-like 0-6 (Mon-Sun) to match logic
  const jsDay = date.getDay();
  const pyDay = (jsDay + 6) % 7; // Mon=0, Tue=1, ..., Fri=4, Sat=5, Sun=6
  
  // Logic: days_to_subtract = weekday - 4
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

      // Parse CSV
      const records = parse(csvFile.buffer, {
        columns: true,
        skip_empty_lines: true,
        trim: true
      });

      // Validate columns
      const required = ["event_start_date", "event_start_time", "event_end_time", "location_name", "event_name", "event_type_2"];
      if (records.length > 0) {
        const missing = required.filter(col => !(col in records[0]));
        if (missing.length > 0) {
          return res.status(400).json({ message: `Missing columns in CSV: ${missing.join(", ")}` });
        }
      }

      // Process Data
      const processedEvents = records.map((row: any) => {
        const dateStr = row["event_start_date"]; // Expecting mm/dd/yyyy
        const dateObj = parseDate(dateStr, "M/d/yyyy", new Date());
        
        if (isNaN(dateObj.getTime())) {
          throw new Error(`Invalid date format: ${dateStr}. Expected mm/dd/yyyy`);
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

      // Group by Weekend
      const weekends = new Map<string, any[]>();
      processedEvents.forEach((ev: any) => {
        const key = ev.weekend_start.getTime();
        if (!weekends.has(key)) weekends.set(key, []);
        weekends.get(key).push(ev);
      });

      // Sort weekends to assign IDs
      const sortedKeys = Array.from(weekends.keys()).sort();
      
      // Prepare ZIP
      const archive = archiver('zip', { zlib: { level: 9 } });
      res.attachment(`${folderName}.zip`);
      archive.pipe(res);

      // Generate PPTX for each group
      let weekendIdx = 1;
      for (const key of sortedKeys) {
        const groupEvents = weekends.get(key);
        const folderId = weekendIdx++;
        const folderPath = `${folderId}/`; // Inside ZIP

        // Group by Day (Venres, Sábado)
        const days = ["Venres", "Sábado"];
        
        for (const dayName of days) {
          const dayEvents = groupEvents.filter((e: any) => e.day_name === dayName);
          
          if (dayEvents.length === 0) continue;

          // Create Presentation
          const pres = new PptxGenJS();
          pres.layout = "LAYOUT_16x9"; // Default

          // Layout constants (approximate from Inches/Pt)
          // PptxGenJS uses inches by default
          const slideW = 10; // default 16x9 width
          const slideH = 5.625; // default 16x9 height
          const bannerW = 2.35;
          const padding = 0.25;
          const contentLeft = bannerW + padding;
          const rightPad = 0.35;
          const titleTop = 0.35;
          const titleH = 0.75;
          const titleW = slideW - contentLeft - rightPad;
          const contentTop = titleTop + titleH + 0.15;
          const contentH = slideH - contentTop - 0.35;
          const contentW = titleW;

          // Group by Location
          const locations = [...new Set(dayEvents.map((e: any) => e["location_name"]))];

          for (const loc of locations) {
            const locEvents = dayEvents
              .filter((e: any) => e["location_name"] === loc)
              .sort((a: any, b: any) => a.start_time_24.localeCompare(b.start_time_24));

            const slide = pres.addSlide();

            // Banner Image (Left) or solid background
            if (imageFile) {
              const imageBase64 = `data:image/png;base64,${imageFile.buffer.toString('base64')}`;
              slide.addImage({ 
                data: imageBase64, 
                x: 0, 
                y: 0, 
                w: bannerW, 
                h: slideH 
              });
            } else {
              // Use a solid color background if no image
              slide.addShape("rect", {
                x: 0,
                y: 0,
                w: bannerW,
                h: slideH,
                fill: { color: "4472C4" }
              });
            }

            // Title
            slide.addText(`${dayName} ${loc}`, {
              x: contentLeft,
              y: titleTop,
              w: titleW,
              h: titleH,
              fontFace: "Arial",
              fontSize: 32,
              bold: true,
              color: "000000",
              align: "left",
              // autoFit: true // PptxGenJS handles fit differently, but this is okay
            });

            // Content Events
            // We construct the text content
            const textObjects = [];
            
            locEvents.forEach((ev: any, idx: number) => {
              const start = ev.start_time_24 || "";
              const end = ev.end_time_24 || "";
              const name = ev.event_name || "";
              const etype = String(ev.event_type_2 || "").trim();

              const lineText = [
                { text: `${start}-${end} ${name}`, options: { fontSize: 18, fontFace: "Arial", color: "000000", breakLine: idx > 0 } }
              ];

              if (etype && etype.toLowerCase() !== "nan" && etype !== "12-30") {
                const match = etype.match(/\d+/);
                if (match) {
                  lineText.push({ text: ` +${match[0]}`, options: { fontSize: 18, fontFace: "Arial", color: "FF0000" } });
                }
              }
              
              textObjects.push(...lineText);
            });

            slide.addText(textObjects, {
              x: contentLeft,
              y: contentTop,
              w: contentW,
              h: contentH,
              valign: "top"
            });
          }

          // Save to buffer and add to ZIP
          const pptxBuffer = await pres.write({ outputType: "nodebuffer" }) as Buffer;
          archive.append(pptxBuffer, { name: `${folderPath}${dayName}.pptx` });
        }
      }

      await archive.finalize();
      
      // Log generation
      await storage.logGeneration({ folderName });

    } catch (error) {
      console.error("Generation error:", error);
      res.status(500).json({ message: "Error processing files", error: String(error) });
    }
  });

  return httpServer;
}
