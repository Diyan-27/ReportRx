// src/utils/ocrEngine.js
// ============================================================
// STABLE OCR ENGINE — IMAGE + PDF (NO RUNTIME ERRORS)
// Fixes:
// - rawText initialization error
// - PDF OCR crashes
// - Worker mismatch
// - Webpack fs/path errors
// ============================================================

import Tesseract from "tesseract.js";
import * as pdfjsLib from "pdfjs-dist";

// ✅ Correct PDF worker (safe for React)
pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

// Synonym dictionary
const parameterSynonyms = {
  hemoglobin: ["hb", "hgb", "hemoglobin", "haemoglobin"],
  glucose: ["glucose", "sugar", "fbs", "rbs", "fasting glucose"],
  cholesterol: ["cholesterol", "total cholesterol", "chol", "tc"],
  tsh: ["tsh", "thyroid"],
  wbc: ["wbc", "white blood cells"],
  creatinine: ["creatinine", "creat"],
  hba1c: ["hba1c", "a1c", "glycated hemoglobin"]
};

function extractValue(text, synonyms) {
  if (!text) return null;

  for (const synonym of synonyms) {
    const pattern = new RegExp(
      `${synonym}\\s*[:\\-]?\\s*(\\d+\\.?\\d*)`,
      "i"
    );
    const match = text.match(pattern);
    if (match) return parseFloat(match[1]);
  }
  return null;
}

function extractBloodPressure(text) {
  if (!text) return null;

  const bpMatch = text.match(/(\d{2,3})\s*\/\s*(\d{2,3})/);
  if (bpMatch) {
    return {
      systolic: parseInt(bpMatch[1]),
      diastolic: parseInt(bpMatch[2])
    };
  }
  return null;
}

function extractMedications(text) {
  if (!text) return [];
  const drugs = [
    "metformin",
    "insulin",
    "aspirin",
    "atorvastatin",
    "amlodipine",
    "losartan"
  ];

  const lower = text.toLowerCase();
  return drugs.filter((d) => lower.includes(d));
}

// ✅ Convert PDF → Image Canvas (SAFE)
async function convertPDFToImage(file) {
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const page = await pdf.getPage(1);

  const viewport = page.getViewport({ scale: 2.0 });
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  canvas.width = viewport.width;
  canvas.height = viewport.height;

  await page.render({
    canvasContext: context,
    viewport
  }).promise;

  return canvas;
}

export async function runOCR(file, onProgress) {
  try {
    if (!file) {
      return {
        success: false,
        error: "No file selected",
        extracted: {},
        medications: []
      };
    }

    let imageSource = file;

    // 📄 If PDF → convert to image first
    if (file.type === "application/pdf") {
      imageSource = await convertPDFToImage(file);
    }

    // 🔥 OCR (NO custom worker → avoids all version errors)
    const result = await Tesseract.recognize(
      imageSource,
      "eng",
      {
        logger: (m) => {
          if (onProgress && m.status === "recognizing text") {
            onProgress(Math.round(m.progress * 100));
          }
        }
      }
    );

    // ✅ FIX: rawText defined BEFORE any usage
    const rawText = result?.data?.text || "";
    const confidence = result?.data?.confidence || 0;

    if (!rawText || rawText.trim().length === 0) {
      return {
        success: false,
        error: "No readable text found in report",
        extracted: {},
        medications: []
      };
    }

    // Extract parameters safely
    const extracted = {};
    Object.entries(parameterSynonyms).forEach(([key, synonyms]) => {
      const val = extractValue(rawText, synonyms);
      if (val !== null) extracted[key] = val;
    });

    const bp = extractBloodPressure(rawText);
    if (bp) {
      extracted.systolic = bp.systolic;
      extracted.diastolic = bp.diastolic;
    }

    const medications = extractMedications(rawText);

    return {
      success: true,
      rawText,
      confidence,
      extracted,
      medications,
      lowConfidence: confidence < 60
    };
  } catch (err) {
    console.error("OCR ENGINE ERROR:", err);
    return {
      success: false,
      error: err.message || "OCR failed. Try a clearer report.",
      extracted: {},
      medications: []
    };
  }
}