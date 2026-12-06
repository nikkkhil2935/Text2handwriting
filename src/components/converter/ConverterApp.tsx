import React, { useState, useEffect, useRef } from 'react';
import {
  Download, RefreshCw, Save, Settings, FileText, Sparkles,
  Info, Check, Upload, Trash2, Image as ImageIcon, Table2, Sigma, Pencil, Loader2,
  Bold, Italic, Underline, List, ListOrdered, AlignLeft, AlignCenter, AlignRight,
  Indent, Outdent, Maximize2, Minimize2, Copy, Shuffle, FileUp, ChevronLeft, ChevronRight, X
} from 'lucide-react';
import { FONTS, CATEGORIES, getFontsByCategory, getDefaultBaselineOffset, resolveFontFamily } from '../../lib/fonts';
import { loadKatex } from '../../lib/katex-loader';
import { getTranslation, SUPPORTED_LANGUAGES } from '../../lib/i18n';

// Self-hosted PDF.js loader — bundled with the app instead of a CDN script.
// The module promise is cached so concurrent imports share a single load.
let pdfJsPromise: Promise<any> | null = null;

const loadPdfJs = (): Promise<any> => {
  if (!pdfJsPromise) {
    pdfJsPromise = (async () => {
      const pdfjsLib = await import('pdfjs-dist');
      // pdf.js v6 always creates the worker with { type: 'module' }, so the
      // worker file must be served with a JS MIME type on every host. Inlining
      // it as a Blob URL sidesteps host-specific MIME maps (e.g. some static
      // hosts serve .mjs as text/plain).
      const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?raw');
      const workerBlobUrl = URL.createObjectURL(
        new Blob([workerModule.default], { type: 'text/javascript' })
      );
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerBlobUrl;
      return pdfjsLib;
    })();
  }
  return pdfJsPromise;
};

// Client-side text extraction preserving lines and page breaks
const extractTextFromPdf = async (file: File): Promise<string> => {
  if (file.size > 25 * 1024 * 1024) throw new Error('PDF exceeds the 25 MB limit');
  const pdfjsLib = await loadPdfJs();
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  try {
  if (pdf.numPages > 250) throw new Error('PDF exceeds the 250 page limit');
  let fullText = '';
  
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const items = textContent.items as any[];
    
    // Group items by line based on their vertical Y coordinate
    const linesMap: Record<number, any[]> = {};
    items.forEach(item => {
      if (!item.transform || typeof item.str !== 'string') return;
      const y = Math.round(item.transform[5]);
      if (!linesMap[y]) {
        linesMap[y] = [];
      }
      linesMap[y].push(item);
    });
    
    // Sort lines from top to bottom
    const sortedY = Object.keys(linesMap)
      .map(Number)
      .sort((a, b) => b - a);
      
    let pageText = '';
    sortedY.forEach(y => {
      // Sort items on the same line from left to right
      const lineItems = linesMap[y].sort((a, b) => a.transform[4] - b.transform[4]);
      const lineText = lineItems.map(item => item.str).join(' ');
      pageText += lineText + '\n';
    });
    
    if (i > 1) {
      fullText += '\n---page break---\n';
    }
    fullText += pageText;
    if (fullText.length > 500000) throw new Error('Extracted text exceeds the character limit');
  }
  if (!fullText.replaceAll('---page break---', '').trim()) throw new Error('No selectable text found. Scanned PDFs require OCR.');
  return fullText;
  } finally { await pdf.destroy(); }
};

interface Preset {
  name: string;
  fontName: string;
  paperStyle: string;
  inkColor: string;
  inkType: string;
  fontSize: number;
  lineHeight: number;
  wordSpacing: number;
  letterSpacing: number;
  alignment: string;
  margins: { top: number; bottom: number; left: number; right: number };
  messiness: number;
  rotation: number;
  vJitter: number;
  hJitter: number;
  baselineDrift: number;
  pressureVariation: number;
  smudge: boolean;
}

const DEFAULT_PRESETS: Record<string, Preset> = {
  'Neat Assignment': {
    name: 'Neat Assignment',
    fontName: 'Architects Daughter',
    paperStyle: 'single-ruled',
    inkColor: '#0000ff',
    inkType: 'ballpoint',
    fontSize: 20,
    lineHeight: 1.5,
    wordSpacing: 1,
    letterSpacing: 0,
    alignment: 'left',
    margins: { top: 60, bottom: 60, left: 60, right: 60 },
    messiness: 0.6,
    rotation: 1.5,
    vJitter: 0.8,
    hJitter: 0.4,
    baselineDrift: 0.5,
    pressureVariation: 0.1,
    smudge: false
  },
  'Cursive Letter': {
    name: 'Cursive Letter',
    fontName: 'Dancing Script',
    paperStyle: 'plain',
    inkColor: '#1c1917',
    inkType: 'fountain',
    fontSize: 22,
    lineHeight: 1.6,
    wordSpacing: 2,
    letterSpacing: 1,
    alignment: 'left',
    margins: { top: 80, bottom: 80, left: 80, right: 80 },
    messiness: 0.8,
    rotation: 2.5,
    vJitter: 1.2,
    hJitter: 0.6,
    baselineDrift: 0.8,
    pressureVariation: 0.15,
    smudge: true
  },
  'Messy Notebook': {
    name: 'Messy Notebook',
    fontName: 'Reenie Beanie',
    paperStyle: 'a4-notebook',
    inkColor: '#0000ff',
    inkType: 'pencil',
    fontSize: 24,
    lineHeight: 1.3,
    wordSpacing: -1,
    letterSpacing: -1,
    alignment: 'left',
    margins: { top: 70, bottom: 60, left: 60, right: 60 },
    messiness: 1.4,
    rotation: 4.5,
    vJitter: 2.2,
    hJitter: 1.2,
    baselineDrift: 1.8,
    pressureVariation: 0.25,
    smudge: true
  }
};

const SAMPLE_TEXT = `Text to Handwriting Converter
==========================================

Write highly realistic handwritten notes instantly. 

Features list:
- Support for 20 handwriting fonts
- Customized paper grids, colors, margins, and headers
- Live multi-page rendering using Web Workers
- High fidelity single & bulk PDF/ZIP exports

---page break---
This is a new page manually inserted using a page break delimiter.

You can customize:
1. Baselines - make text slide slightly uphill/downhill.
2. Jitter - letters slightly rotate or shift up/down to simulate human inconsistency.
3. Stroke variations - opacity changes randomly per character.

Write assignments, cursive letters, signature cards or notebook worksheets seamlessly!`;

interface CanvasElement {
  id: string;
  type: 'image' | 'formula' | 'table' | 'sketch';
  pageIndex: number;
  x: number; // percentage-based X coordinate
  y: number; // percentage-based Y coordinate
  width: number; // percentage-based width
  height: number; // percentage-based height
  dataUrl?: string; // image source URL
  latexSrc?: string; // legacy positioned formula source
  strokes?: Array<{ x: number; y: number; type: 'start' | 'move' }>; // vector sketch paths
}

// Legacy positioned formula preview. New formulas are inserted into the line-flow text.
const FormulaDisplay: React.FC<{ latexSrc: string; inkColor: string }> = ({ latexSrc, inkColor }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    let isMounted = true;
    loadKatex().then(katex => {
      if (isMounted && ref.current) {
        try {
          katex.render(latexSrc, ref.current, { throwOnError: false, displayMode: true });
        } catch {
          if (ref.current) ref.current.textContent = latexSrc;
        }
      }
    }).catch(() => {
      if (isMounted && ref.current) ref.current.textContent = latexSrc;
    });
    return () => { isMounted = false; };
  }, [latexSrc]);
  return (
    <div
      ref={ref}
      className="w-full h-full flex items-center justify-center overflow-hidden pointer-events-none"
      style={{ color: inkColor, fontSize: '14px', padding: '4px' }}
    />
  );
};

const latexToInlineText = (latex: string) => {
  let output = latex.trim();

  const braced = (command: string, replacer: (value: string) => string) => {
    const pattern = new RegExp(`\\\\${command}\\{([^{}]+)\\}`, 'g');
    let previous = '';
    while (previous !== output) {
      previous = output;
      output = output.replace(pattern, (_match, value) => replacer(value));
    }
  };

  let previous = '';
  while (previous !== output) {
    previous = output;
    output = output.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)');
  }

  braced('sqrt', value => `sqrt(${value})`);
  output = output
    .replace(/\\left|\\right/g, '')
    .replace(/\^\{([^{}]+)\}/g, '^$1')
    .replace(/_\{([^{}]+)\}/g, '_$1')
    .replace(/\\pm/g, '+/-')
    .replace(/\\times/g, 'x')
    .replace(/\\cdot/g, '*')
    .replace(/\\div/g, '/')
    .replace(/\\leq?/g, '<=')
    .replace(/\\geq?/g, '>=')
    .replace(/\\neq/g, '!=')
    .replace(/\\approx/g, '~=')
    .replace(/\\infty/g, 'infinity')
    .replace(/\\int/g, 'integral')
    .replace(/\\sum/g, 'sum')
    .replace(/\\prod/g, 'product')
    .replace(/\\pi/g, 'pi')
    .replace(/\\theta/g, 'theta')
    .replace(/\\alpha/g, 'alpha')
    .replace(/\\beta/g, 'beta')
    .replace(/\\gamma/g, 'gamma')
    .replace(/\\delta/g, 'delta')
    .replace(/\\mu/g, 'mu')
    .replace(/\\sigma/g, 'sigma')
    .replace(/\\([a-zA-Z]+)/g, '$1')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return output || latex.trim();
};

const renderLatexToDataUrl = async (latex: string, inkColor: string): Promise<string> => {
  const katex = await loadKatex();
  return new Promise((resolve) => {
    try {
      if (typeof window === 'undefined') {
        resolve('');
        return;
      }
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.top = '-9999px';
      container.style.color = inkColor;
      container.style.fontSize = '26px';
      container.style.padding = '8px 12px';
      container.style.background = 'transparent';
      container.style.display = 'inline-block';
      document.body.appendChild(container);

      try {
        katex.render(latex, container, { displayMode: true, throwOnError: false });
      } catch {
        container.textContent = latex;
      }

      const rect = container.getBoundingClientRect();
      const width = Math.max(140, Math.ceil(rect.width) + 24);
      const height = Math.max(50, Math.ceil(rect.height) + 20);
      const katexHtml = container.innerHTML;
      document.body.removeChild(container);

      const svgString = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
        <foreignObject width="100%" height="100%">
          <div xmlns="http://www.w3.org/1999/xhtml" style="color:${inkColor};font-family:KaTeX_Main, Cambria Math, Times New Roman, serif;font-size:24px;display:flex;align-items:center;justify-content:center;height:100%;background:transparent;">
            <style>
              .katex { font: 1.2em KaTeX_Main, serif; color: ${inkColor}; }
              .katex-display { margin: 0; }
            </style>
            ${katexHtml}
          </div>
        </foreignObject>
      </svg>`;

      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = document.createElement('img');
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width * 2;
        canvas.height = height * 2;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.scale(2, 2);
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0);
          URL.revokeObjectURL(url);
          resolve(canvas.toDataURL('image/png'));
        } else {
          URL.revokeObjectURL(url);
          resolve('');
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        // Fallback: draw text representation with canvas
        const canvas = document.createElement('canvas');
        canvas.width = width * 2;
        canvas.height = height * 2;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.scale(2, 2);
          ctx.clearRect(0, 0, width, height);
          ctx.fillStyle = inkColor;
          ctx.font = 'italic 20px "KaTeX_Main", "Times New Roman", serif';
          ctx.textBaseline = 'middle';
          ctx.fillText(latexToInlineText(latex), 10, height / 2);
          resolve(canvas.toDataURL('image/png'));
        } else {
          resolve('');
        }
      };
      img.src = url;
    } catch (err) {
      console.error('Failed to render latex to image:', err);
      resolve('');
    }
  });
};


const drawTableToDataUrl = (
  rows: string[][],
  fontFamily: string,
  inkColor: string
): Promise<string> => {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx || !rows || !rows.length || !rows[0]?.length) {
      resolve('');
      return;
    }

    const cellWidth = 120;
    const cellHeight = 40;
    const padding = 10;
    const totalWidth = cellWidth * rows[0].length + padding * 2;
    const totalHeight = cellHeight * rows.length + padding * 2;

    canvas.width = totalWidth * 2;
    canvas.height = totalHeight * 2;
    ctx.scale(2, 2);
    ctx.clearRect(0, 0, totalWidth, totalHeight);

    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 1.5;
    ctx.fillStyle = inkColor;

    const drawWobblyLine = (x1: number, y1: number, x2: number, y2: number) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      const dx = x2 - x1;
      const dy = y2 - y1;
      const length = Math.sqrt(dx * dx + dy * dy);
      const segments = Math.max(5, Math.floor(length / 10));
      for (let i = 1; i <= segments; i++) {
        const t = i / segments;
        const px = x1 + dx * t;
        const py = y1 + dy * t;
        const wobble = (Math.random() - 0.5) * 1.2;
        if (dx === 0) {
          ctx.lineTo(px + wobble, py);
        } else {
          ctx.lineTo(px, py + wobble);
        }
      }
      ctx.stroke();
    };

    for (let r = 0; r <= rows.length; r++) {
      const y = padding + r * cellHeight;
      drawWobblyLine(padding, y, totalWidth - padding, y);
    }
    for (let c = 0; c <= rows[0].length; c++) {
      const x = padding + c * cellWidth;
      drawWobblyLine(x, padding, x, totalHeight - padding);
    }

    ctx.font = `14px "${fontFamily}", "Architects Daughter", sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < rows[r].length; c++) {
        const text = rows[r][c] || '';
        const tx = padding + c * cellWidth + 10;
        const ty = padding + r * cellHeight + cellHeight / 2;
        ctx.fillText(text, tx, ty);
      }
    }

    resolve(canvas.toDataURL());
  });
};

const prepareElementsForWorker = async (elements: CanvasElement[]): Promise<any[]> => {
  return Promise.all(
    elements.map(async (el) => {
      if (el.type === 'sketch') {
        return {
          id: el.id,
          type: el.type,
          pageIndex: el.pageIndex,
          x: el.x,
          y: el.y,
          width: el.width,
          height: el.height,
          strokes: el.strokes
        };
      }

      let dataUrl = el.dataUrl;

      if (!dataUrl && el.type === 'formula' && el.latexSrc) {
        dataUrl = await renderLatexToDataUrl(el.latexSrc, '#0000ff');
      }

      if (!dataUrl) {
        return {
          id: el.id,
          type: el.type,
          pageIndex: el.pageIndex,
          x: el.x,
          y: el.y,
          width: el.width,
          height: el.height
        };
      }

      try {
        const img = document.createElement('img');
        img.src = dataUrl;
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
        });
        const bitmap = await createImageBitmap(img);
        return {
          id: el.id,
          type: el.type,
          pageIndex: el.pageIndex,
          x: el.x,
          y: el.y,
          width: el.width,
          height: el.height,
          bitmap
        };
      } catch (err) {
        console.error('Failed to create ImageBitmap for element', el.id, err);
        return {
          id: el.id,
          type: el.type,
          pageIndex: el.pageIndex,
          x: el.x,
          y: el.y,
          width: el.width,
          height: el.height
        };
      }
    })
  );
};

// Font preview page links here with ?font=<family>. Resolve it to a known
// family (case-insensitive) so invalid values silently fall back to defaults.
function getFontFromUrl(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const param = new URLSearchParams(window.location.search).get('font');
    if (!param) return undefined;
    return resolveFontFamily(param);
  } catch {
    return undefined;
  }
}

export default function ConverterApp({
  defaultFont,
  defaultPaper,
  isAssignmentMode = false,
  initialText,
  lang = 'en'
}: {
  defaultFont?: string;
  defaultPaper?: string;
  isAssignmentMode?: boolean;
  initialText?: string;
  lang?: string;
}) {
  const [currentLang, setCurrentLang] = useState<string>(() => {
    if (lang && lang !== 'en') return lang;
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.toLowerCase();
      if (p.startsWith('/hi') || p.startsWith('/hindi')) return 'hi';
      if (p.startsWith('/es')) return 'es';
      if (p.startsWith('/fr')) return 'fr';
      if (p.startsWith('/de')) return 'de';
      if (p.startsWith('/pt')) return 'pt';
      if (p.startsWith('/id')) return 'id';
      if (p.startsWith('/ar')) return 'ar';
      if (p.startsWith('/en')) return 'en';
    }
    return lang || 'en';
  });

  useEffect(() => {
    if (lang) {
      setCurrentLang(lang);
    }
  }, [lang]);

  const t = getTranslation(currentLang);
  const startingText = initialText || SAMPLE_TEXT;
  // Config state
  const [text, setText] = useState(startingText);
  const [fontFamily, setFontFamily] = useState(() => (typeof window !== 'undefined' ? getFontFromUrl() : undefined) || defaultFont || 'Architects Daughter');
  const [paperStyle, setPaperStyle] = useState(defaultPaper || 'single-ruled');
  const [gridSize, setGridSize] = useState(30);
  const [inkColor, setInkColor] = useState('#0000ff');
  const [inkType, setInkType] = useState('ballpoint');
  const [fontSize, setFontSize] = useState(20);
  const [lineHeight, setLineHeight] = useState(1.4);
  const [wordSpacing, setWordSpacing] = useState(0);
  const [letterSpacing, setLetterSpacing] = useState(0);
  const [alignment, setAlignment] = useState('left');

  const [margins, setMargins] = useState({ top: 60, bottom: 60, left: 60, right: 60 });
  const [messiness, setMessiness] = useState(0.8);
  const [rotation, setRotation] = useState(2.0);
  const [vJitter, setVJitter] = useState(1.2);
  const [hJitter, setHJitter] = useState(0.6);
  const [baselineDrift, setBaselineDrift] = useState(0.8);
  const [baselineOffset, setBaselineOffset] = useState(0);
  const [fontBuffer, setFontBuffer] = useState<ArrayBuffer | null>(null);
  const [pressureVariation, setPressureVariation] = useState(0.12);
  const [smudge, setSmudge] = useState(false);
  const [seed, setSeed] = useState(12345);

  const [headerLeft, setHeaderLeft] = useState('Name: ____________');
  const [headerCenter, setHeaderCenter] = useState('');
  const [headerRight, setHeaderRight] = useState('Date: ________');
  const [footerLeft, setFooterLeft] = useState('');
  const [footerCenter, setFooterCenter] = useState('');
  const [footerRight, setFooterRight] = useState('Page {page} of {pages}');
  const [sameHeaderAllPages, setSameHeaderAllPages] = useState(true);

  // Assignment Header States
  const [isAssignmentHeaderEnabled, setIsAssignmentHeaderEnabled] = useState(isAssignmentMode);
  const [assignmentFields, setAssignmentFields] = useState<Array<{
    id: string;
    label: string;
    value: string;
    alignment: 'left' | 'right';
  }>>([
    { id: '1', label: 'Name', value: '', alignment: 'left' },
    { id: '2', label: 'Roll No', value: '', alignment: 'right' },
    { id: '3', label: 'Subject', value: '', alignment: 'left' },
    { id: '4', label: 'Class/Sec', value: '', alignment: 'right' },
    {
      id: '5', label: 'Date', value: (() => {
        const d = new Date();
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = d.getFullYear();
        return `${day}-${month}-${year}`;
      })(), alignment: 'left'
    }
  ]);

  // Left Margin Padding State
  const [lineMarginPadding, setLineMarginPadding] = useState(15);

  // Custom paper background
  const [customBgBitmap, setCustomBgBitmap] = useState<ImageBitmap | null>(null);
  const [customBgName, setCustomBgName] = useState<string>('');

  // Exporter Config
  const [exportDpi, setExportDpi] = useState('1.0'); // 1.0 = screen, 2.0 = medium, 3.0 = 300dpi print
  const [exportPaper, setExportPaper] = useState<'a4' | 'letter' | 'legal'>('a4');
  const [jpgQuality, setJpgQuality] = useState(0.9);

  // Layout toggles
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activePanel, setActivePanel] = useState<'fonts' | 'paper' | 'realism' | 'header'>('fonts');
  const [presets, setPresets] = useState<Record<string, Preset>>(DEFAULT_PRESETS);
  const [newPresetName, setNewPresetName] = useState('');

  // Canvas elements state
  const [canvasElements, setCanvasElements] = useState<CanvasElement[]>([]);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);

  // Sketching mode state
  const [isDrawingMode, setIsDrawingMode] = useState(false);
  const [currentSketchStrokes, setCurrentSketchStrokes] = useState<Array<{ x: number; y: number; type: 'start' | 'move' }>>([]);

  // Formula dialog/input state
  const [latexInput, setLatexInput] = useState('\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}');

  // Table input state
  const [tableRowsInput, setTableRowsInput] = useState(3);
  const [tableColsInput, setTableColsInput] = useState(3);
  const [tableCells, setTableCells] = useState<string[][]>([
    ['Header 1', 'Header 2', 'Header 3'],
    ['Value A', 'Value B', 'Value C'],
    ['Value D', 'Value E', 'Value F']
  ]);

  // History state for undo/redo
  const [history, setHistory] = useState<string[]>([startingText]);
  const [historyIndex, setHistoryIndex] = useState(0);

  // Render output state
  const [pages, setPages] = useState<string[]>([]);
  const [pagesBuffers, setPagesBuffers] = useState<ArrayBuffer[]>([]);
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState('');
  const [previewPageIdx, setPreviewPageIdx] = useState(0);

  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [editMode, setEditMode] = useState<'edit' | 'preview'>('edit');
  const [scale, setScale] = useState(0.6);
  const [isCanvasExpanded, setIsCanvasExpanded] = useState(false);

  // New Modals & PDF Import states
  const [isFormulaModalOpen, setIsFormulaModalOpen] = useState(false);
  const [isTableModalOpen, setIsTableModalOpen] = useState(false);
  const [isPdfImporting, setIsPdfImporting] = useState(false);
  const pdfFileInputRef = useRef<HTMLInputElement>(null);

  const formulaPreviewRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let isCurrent = true;
    if (isFormulaModalOpen && formulaPreviewRef.current) {
      loadKatex().then(katex => {
        if (isCurrent && formulaPreviewRef.current) {
          try {
            katex.render(latexInput, formulaPreviewRef.current, {
              throwOnError: false,
              displayMode: true
            });
          } catch (err) {
            console.error(err);
          }
        }
      });
    }
    return () => {
      isCurrent = false;
    };
  }, [latexInput, isFormulaModalOpen]);

  const [tablePreviewUrl, setTablePreviewUrl] = useState('');
  useEffect(() => {
    if (isTableModalOpen) {
      drawTableToDataUrl(tableCells, fontFamily, inkColor).then(url => {
        setTablePreviewUrl(url);
      });
    }
  }, [tableCells, fontFamily, inkColor, isTableModalOpen]);

  const [customFonts, setCustomFonts] = useState<Array<{ name: string; family: string; buffer: ArrayBuffer }>>([]);

  const handleFontUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) { showToast('Font exceeds the 5 MB limit', true); e.target.value = ''; return; }
    const reader = new FileReader();
    reader.onerror = () => showToast('Could not read font file', true);
    reader.onload = async (event) => {
      try {
        const buffer = event.target?.result as ArrayBuffer;
        const fontName = file.name.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9\s-]/g, "");

        // Register the font in the browser main thread
        const fontFace = new FontFace(fontName, buffer);
        const loadedFace = await fontFace.load();
        document.fonts.add(loadedFace);

        const newCustomFont = {
          name: fontName,
          family: fontName,
          buffer
        };

        setCustomFonts(prev => [...prev, newCustomFont]);
        setFontFamily(fontName);
        showToast(`Custom font loaded: ${fontName}`);
      } catch (err) {
        console.error('Failed to load custom font', err);
        showToast('Invalid font file', true);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Preload selected fonts programmatically to ensure instant render
  useEffect(() => {
    // 1. Reset baseline offset to font's default so it aligns on the line automatically
    setBaselineOffset(getDefaultBaselineOffset(fontFamily));

    const font = FONTS.find(f => f.family === fontFamily);
    if (!font) return;

    // 2. Load on main thread
    document.fonts.load(`1em "${fontFamily}"`).then(() => {
      triggerRender();
    });
  }, [fontFamily]);

  const workerRef = useRef<Worker | null>(null);
  const renderTimeoutRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pagesRef = useRef<string[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // Tracks which font buffers were already posted to the persistent worker so
  // re-renders don't re-send (and re-clone) them on every keystroke.
  const renderGenerationRef = useRef(0);
  const activeRenderRef = useRef(false);
  const createPreviewWorkerRef = useRef<(() => Worker) | null>(null);

  const insertTextAtCursor = (insertedText: string) => {
    const el = textareaRef.current;
    if (!el) {
      handleTextChange(text + insertedText);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const newText = text.substring(0, start) + insertedText + text.substring(end);
    handleTextChange(newText);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + insertedText.length, start + insertedText.length);
    }, 0);
  };

  const handleToggleFormat = (tag: '**' | '*' | '__') => {
    const el = textareaRef.current;
    if (!el) {
      if (tag === '**') setIsBold(!isBold);
      if (tag === '*') setIsItalic(!isItalic);
      if (tag === '__') setIsUnderline(!isUnderline);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selText = text.substring(start, end);
    if (start !== end) {
      let newText;
      if (selText.startsWith(tag) && selText.endsWith(tag)) {
        newText = text.substring(0, start) + selText.slice(tag.length, -tag.length) + text.substring(end);
      } else {
        newText = text.substring(0, start) + tag + selText + tag + text.substring(end);
      }
      handleTextChange(newText);
      setTimeout(() => {
        el.focus();
        el.setSelectionRange(start, start + newText.length - text.length + (end - start));
      }, 0);
    } else {
      const newText = text.substring(0, start) + tag + tag + text.substring(end);
      handleTextChange(newText);
      setTimeout(() => {
        el.focus();
        el.setSelectionRange(start + tag.length, start + tag.length);
      }, 0);
    }
  };

  // Keep pagesRef in sync with state
  useEffect(() => {
    pagesRef.current = pages;
  }, [pages]);

  // Load presets from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('scribble_presets');
      if (saved) {
        setPresets(JSON.parse(saved));
      }
    } catch (e) {
      console.error('Failed to load user presets', e);
    }
  }, []);

  // Apply the font picked on the font preview page (?font=<family>).
  useEffect(() => {
    const urlFont = getFontFromUrl();
    if (urlFont) {
      if (urlFont !== fontFamily) {
        setFontFamily(urlFont);
      }
      showToast(`Font loaded: ${urlFont}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Initialize Web Worker
  useEffect(() => {
    const createWorker = () => {
      const worker = new Worker('/workers/render.worker.js');
      worker.onmessage = (e) => {
      if (worker !== workerRef.current) return;
      activeRenderRef.current = false;
      const { type, pages: buffers, message, requestId } = e.data;
      if (requestId !== renderGenerationRef.current) return;

      if (type === 'success') {
        // Revoke old object URLs after a short delay to let browser transition images smoothly
        const urlsToRevoke = [...pagesRef.current];
        setTimeout(() => {
          urlsToRevoke.forEach(URL.revokeObjectURL);
        }, 3000);

        const urls = buffers.map((buf: ArrayBuffer) =>
          URL.createObjectURL(new Blob([buf], { type: 'image/png' }))
        );

        setPages(urls);
        setPagesBuffers(buffers);
        setRendering(false);
        setError('');

        setPreviewPageIdx(curr => curr >= urls.length ? 0 : curr);
      } else if (type === 'error') {
        setError(message || 'Failed to render canvas');
        setRendering(false);
      }
    };

    worker.onerror = (e) => {
      if (worker !== workerRef.current) return;
      activeRenderRef.current = false;
      console.error('Render worker error:', e);
      setError('Worker encountered an error while rendering.');
      setRendering(false);
    };
      return worker;
    };
    createPreviewWorkerRef.current = createWorker;
    workerRef.current = createWorker();

    return () => {
      createPreviewWorkerRef.current = null;
      activeRenderRef.current = false;
      renderGenerationRef.current++;
      if (renderTimeoutRef.current !== null) window.clearTimeout(renderTimeoutRef.current);
      workerRef.current?.terminate();
      workerRef.current = null;
      pagesRef.current.forEach(URL.revokeObjectURL);
    };
  }, []);

  // Debounced trigger to post settings to worker
  const triggerRender = () => {
    const requestId = ++renderGenerationRef.current;
    if (renderTimeoutRef.current) {
      window.clearTimeout(renderTimeoutRef.current);
    }

    setRendering(true);

    renderTimeoutRef.current = window.setTimeout(async () => {
      try {
      const font = FONTS.find(f => f.family === fontFamily);
      const fontName = fontFamily;
      const fontUrl = font ? font.path : '';

      let paperWidth = 800;
      let paperHeight = 1130;
      if (exportPaper === 'letter') {
        paperHeight = 1035;
      } else if (exportPaper === 'legal') {
        paperHeight = 1318;
      }

      // Prepare overlay elements for worker
      const workerElements = await prepareElementsForWorker(canvasElements);

      if (requestId !== renderGenerationRef.current) {
        workerElements.forEach(el => el.bitmap?.close());
        return;
      }
      // Send the selected custom font on each request; the worker caches successful loads.
      const customFontsPayload = customFonts.filter(cf => cf.name === fontFamily)
        .map(cf => ({ name: cf.name, buffer: cf.buffer }));
      if (fontBuffer && !customFontsPayload.some(cf => cf.name === fontFamily)) {
        customFontsPayload.push({ name: fontFamily, buffer: fontBuffer });
      }

      const payload = {
        requestId,
        text,
        fontName,
        fontUrl,
        customFonts: customFontsPayload,
        paperStyle,
        gridSize,
        inkColor,
        inkType,
        fontSize,
        lineHeight,
        wordSpacing,
        letterSpacing,
        alignment,
        margins,
        realism: {
          messiness,
          rotation,
          vJitter,
          hJitter,
          baselineDrift,
          pressureVariation,
          smudge,
          seed
        },
        headerLeft,
        headerCenter,
        headerRight,
        footerLeft,
        footerCenter,
        footerRight,
        sameHeaderAllPages,
        isAssignmentHeaderEnabled,
        assignmentFields,
        lineMarginPadding,
        backgroundImageBitmap: paperStyle === 'custom' ? customBgBitmap : null,
        dpiMultiplier: 1.0, // Render on screen at 1x
        paperWidth,
        paperHeight,
        elements: workerElements,
        isBold,
        isItalic,
        isUnderline,
        baselineOffset
      };

      const transferList: Transferable[] = [];
      workerElements.forEach(el => {
        if (el.bitmap) {
          transferList.push(el.bitmap);
        }
      });

      // Stop obsolete CPU-intensive rendering before dispatching a new generation.
      if (activeRenderRef.current) {
        workerRef.current?.terminate();
        workerRef.current = createPreviewWorkerRef.current?.() ?? null;
      }
      if (!workerRef.current) throw new Error('Preview worker is unavailable');
      workerRef.current.postMessage(payload, transferList);
      activeRenderRef.current = true;
      } catch (err) {
        if (requestId === renderGenerationRef.current) {
          setError(err instanceof Error ? err.message : 'Failed to prepare preview');
          setRendering(false);
        }
      }
    }, 250);
  };

  // Re-run render when parameters change
  useEffect(() => {
    triggerRender();
  }, [
    text, fontFamily, paperStyle, gridSize, inkColor, inkType, fontSize, lineHeight,
    wordSpacing, letterSpacing, alignment, margins, messiness, rotation, vJitter,
    hJitter, baselineDrift, pressureVariation, smudge, seed, headerLeft, headerCenter, headerRight, footerLeft, footerCenter, footerRight, sameHeaderAllPages,
    isAssignmentHeaderEnabled, assignmentFields, lineMarginPadding,
    customBgBitmap, exportPaper, canvasElements, isBold, isItalic, isUnderline, customFonts,
    baselineOffset, fontBuffer
  ]);

  // Handle text undo/redo history
  const handleTextChange = (val: string) => {
    setText(val);

    // Add to history
    const nextHistory = history.slice(0, historyIndex + 1);
    nextHistory.push(val);

    // Cap history length at 50
    if (nextHistory.length > 50) {
      nextHistory.shift();
    }

    setHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const idx = historyIndex - 1;
      setHistoryIndex(idx);
      setText(history[idx]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const idx = historyIndex + 1;
      setHistoryIndex(idx);
      setText(history[idx]);
    }
  };

  // Keybindings
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCtrl = e.ctrlKey || e.metaKey;

      if (isCtrl && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (isCtrl && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (isCtrl && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleDownloadPdf();
      } else if (isCtrl && e.key === 'Enter') {
        e.preventDefault();
        triggerRender();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [historyIndex, history, pagesBuffers]);

  // Load Layout Preset
  const applyPreset = (preset: Preset) => {
    setFontFamily(preset.fontName);
    setPaperStyle(preset.paperStyle);
    setInkColor(preset.inkColor);
    setInkType(preset.inkType);
    setFontSize(preset.fontSize);
    setLineHeight(preset.lineHeight);
    setWordSpacing(preset.wordSpacing);
    setLetterSpacing(preset.letterSpacing);
    setAlignment(preset.alignment);
    setMargins(preset.margins);
    setMessiness(preset.messiness);
    setRotation(preset.rotation);
    setVJitter(preset.vJitter);
    setHJitter(preset.hJitter);
    setBaselineDrift(preset.baselineDrift);
    setPressureVariation(preset.pressureVariation);
    setSmudge(preset.smudge);
    showToast(`Loaded Preset: ${preset.name}`);
  };

  // Save Preset
  const savePreset = () => {
    if (!newPresetName.trim()) return;

    const presetObj: Preset = {
      name: newPresetName,
      fontName: fontFamily,
      paperStyle,
      inkColor,
      inkType,
      fontSize,
      lineHeight,
      wordSpacing,
      letterSpacing,
      alignment,
      margins,
      messiness,
      rotation,
      vJitter,
      hJitter,
      baselineDrift,
      pressureVariation,
      smudge
    };

    const nextPresets = { ...presets, [newPresetName]: presetObj };
    setPresets(nextPresets);
    try {
      localStorage.setItem('scribble_presets', JSON.stringify(nextPresets));
    } catch (e) {
      console.warn('Unable to persist preset to localStorage', e);
    }
    setNewPresetName('');
    showToast(`Saved Layout Preset: ${newPresetName}`);
  };

  const deletePreset = (name: string) => {
    const nextPresets = { ...presets };
    delete nextPresets[name];
    setPresets(nextPresets);
    try {
      localStorage.setItem('scribble_presets', JSON.stringify(nextPresets));
    } catch (e) {
      console.warn('Unable to update presets in localStorage', e);
    }
  };

  const [customBgUrl, setCustomBgUrl] = useState<string>('');
  const customBgUrlRef = useRef(customBgUrl);
  customBgUrlRef.current = customBgUrl;

  useEffect(() => {
    return () => {
      if (customBgUrlRef.current) URL.revokeObjectURL(customBgUrlRef.current);
    };
  }, []);

  // Custom paper file upload
  const handleBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      if (file.size > 15 * 1024 * 1024) throw new Error('Image exceeds the 15 MB limit');
      const bitmap = await createImageBitmap(file);
      if (bitmap.width * bitmap.height > 20000000) { bitmap.close(); throw new Error('Image exceeds the 20 megapixel limit'); }
      setCustomBgBitmap(bitmap);
      if (customBgUrl) URL.revokeObjectURL(customBgUrl);
      setCustomBgUrl(URL.createObjectURL(file));
      setCustomBgName(file.name);
      setPaperStyle('custom');
      showToast(`Uploaded background: ${file.name}`);
    } catch (err) {
      console.error('Failed to parse uploaded image', err);
      showToast(err instanceof Error ? err.message : 'Error uploading background image', true);
    }
  };

  // Exporters
  const exportInProgressRef = useRef(false);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<{ message: string; isError?: boolean } | null>(null);

  const showToast = (message: string, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3000);
  };

  // Run render specifically at high DPI to export
  const renderHighDpi = async (dpi: number): Promise<ArrayBuffer[]> => {
    const workerElements = await prepareElementsForWorker(canvasElements);
    return new Promise((resolve, reject) => {
      const exportWorker = new Worker('/workers/render.worker.js');
      const timeout = window.setTimeout(() => {
        exportWorker.terminate();
        reject(new Error('Export timed out. Try fewer pages or a lower resolution.'));
      }, 120000);
      const cleanup = () => { window.clearTimeout(timeout); exportWorker.terminate(); };
      const font = FONTS.find(f => f.family === fontFamily);
      const fontName = fontFamily;
      const fontUrl = font ? font.path : '';

      let paperWidth = 800;
      let paperHeight = 1130;
      if (exportPaper === 'letter') {
        paperHeight = 1035;
      } else if (exportPaper === 'legal') {
        paperHeight = 1318;
      }

      exportWorker.onmessage = (e) => {
        const { type, pages: buffers, message } = e.data;
        cleanup();
        if (type === 'success') {
          resolve(buffers);
        } else {
          reject(new Error(message || 'Failed render'));
        }
      };

      exportWorker.onerror = (err) => {
        cleanup();
        reject(err instanceof Error ? err : new Error((err as ErrorEvent).message || 'Worker render error'));
      };

      const transferList: Transferable[] = [];
      workerElements.forEach(el => {
        if (el.bitmap) {
          transferList.push(el.bitmap);
        }
      });

      const customFontsPayload = [
        ...customFonts.map(cf => ({ name: cf.name, buffer: cf.buffer }))
      ];
      if (fontBuffer) {
        customFontsPayload.push({ name: fontFamily, buffer: fontBuffer });
      }

      try {
      exportWorker.postMessage({
        text,
        fontName,
        fontUrl,
        customFonts: customFontsPayload,
        paperStyle,
        gridSize,
        inkColor,
        inkType,
        fontSize,
        lineHeight,
        wordSpacing,
        letterSpacing,
        alignment,
        margins,
        realism: {
          messiness,
          rotation,
          vJitter,
          hJitter,
          baselineDrift,
          pressureVariation,
          smudge,
          seed
        },
        headerLeft,
        headerCenter,
        headerRight,
        footerLeft,
        footerCenter,
        footerRight,
        sameHeaderAllPages,
        isAssignmentHeaderEnabled,
        assignmentFields,
        lineMarginPadding,
        backgroundImageBitmap: paperStyle === 'custom' ? customBgBitmap : null,
        dpiMultiplier: dpi,
        paperWidth,
        paperHeight,
        elements: workerElements,
        isBold,
        isItalic,
        isUnderline,
        baselineOffset
      }, transferList);
      } catch (err) { cleanup(); reject(err); }
    });
  };

  const handleDownloadImages = async () => {
    if (exportInProgressRef.current) return;
    exportInProgressRef.current = true;
    setExporting(true);
    try {
      showToast('Compiling ZIP of handwritten pages...');
      const dpi = parseFloat(exportDpi);
      const buffers = await renderHighDpi(dpi);
      if (!buffers || buffers.length === 0) {
        showToast('No handwritten pages to export. Please add some text.', true);
        return;
      }

      const { createZipFromImages, downloadBlob } = await import('../../lib/exporter');
      const zipBlob = await createZipFromImages(buffers, 'handwritten-note');
      downloadBlob(zipBlob, 'handwritten-notes.zip');
      showToast('Downloaded ZIP successfully!');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'ZIP export failed.', true);
    } finally { exportInProgressRef.current = false; setExporting(false); }
  };

  const handleDownloadPdf = async () => {
    if (exportInProgressRef.current) return;
    exportInProgressRef.current = true;
    setExporting(true);
    try {
      showToast('Compiling high fidelity PDF...');
      const dpi = parseFloat(exportDpi);
      const buffers = await renderHighDpi(dpi);
      if (!buffers || buffers.length === 0) {
        showToast('No handwritten pages to export. Please add some text.', true);
        return;
      }

      const { createPdfFromImages, downloadBlob } = await import('../../lib/exporter');
      const pdfBytes = await createPdfFromImages(buffers, exportPaper);
      const pdfBlob = new Blob([pdfBytes as any], { type: 'application/pdf' });
      downloadBlob(pdfBlob, 'handwritten-document.pdf');
      showToast('Downloaded PDF successfully!');
    } catch (e) {
      console.error(e);
      showToast(e instanceof Error ? e.message : 'PDF export failed.', true);
    } finally { exportInProgressRef.current = false; setExporting(false); }
  };

  const wordCount = text.trim() ? text.trim().split(/\s+/).filter(Boolean).length : 0;
  const charCount = text.length;
  const estReadTime = Math.max(1, Math.ceil(wordCount / 180));

  const randomizeRealism = () => {
    setMessiness(Number((0.4 + Math.random() * 0.8).toFixed(2)));
    setRotation(Number((1.0 + Math.random() * 2.0).toFixed(1)));
    setVJitter(Number((0.8 + Math.random() * 1.2).toFixed(1)));
    setHJitter(Number((0.4 + Math.random() * 0.8).toFixed(1)));
    setBaselineDrift(Number((0.5 + Math.random() * 1.0).toFixed(1)));
    setSeed(Math.floor(Math.random() * 100000));
    showToast('Realism randomized!');
  };

  const copyRawText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Text copied to clipboard!');
    } catch {
      showToast('Could not copy text to clipboard', true);
    }
  };

  const clearSheetText = () => {
    if (window.confirm('Clear all text from the current document?')) {
      handleTextChange('');
      showToast('Sheet cleared');
    }
  };

  const handleDragStart = (e: React.MouseEvent | React.TouchEvent, el: CanvasElement) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedElementId(el.id);

    const isTouch = 'touches' in e;
    const startClientX = isTouch ? (e as React.TouchEvent).touches[0].clientX : (e as React.MouseEvent).clientX;
    const startClientY = isTouch ? (e as React.TouchEvent).touches[0].clientY : (e as React.MouseEvent).clientY;
    const startElX = el.x;
    const startElY = el.y;

    const container = document.getElementById('preview-container');
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const containerWidth = rect.width;
    const containerHeight = rect.height;

    const handleMove = (clientX: number, clientY: number) => {
      const deltaX = ((clientX - startClientX) / containerWidth) * 100;
      const deltaY = ((clientY - startClientY) / containerHeight) * 100;

      const newX = Math.max(0, Math.min(100 - el.width, startElX + deltaX));
      const newY = Math.max(0, Math.min(100 - el.height, startElY + deltaY));

      setCanvasElements(prev => prev.map(item => item.id === el.id ? { ...item, x: newX, y: newY } : item));
    };

    const handleMouseMove = (moveEvent: MouseEvent) => handleMove(moveEvent.clientX, moveEvent.clientY);
    const handleTouchMove = (moveEvent: TouchEvent) => {
      moveEvent.preventDefault();
      handleMove(moveEvent.touches[0].clientX, moveEvent.touches[0].clientY);
    };

    const cleanup = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', cleanup);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', cleanup);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', cleanup);
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', cleanup);
  };

  const handleResizeStart = (e: React.MouseEvent | React.TouchEvent, el: CanvasElement) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedElementId(el.id);

    const isTouch = 'touches' in e;
    const startClientX = isTouch ? (e as React.TouchEvent).touches[0].clientX : (e as React.MouseEvent).clientX;
    const startClientY = isTouch ? (e as React.TouchEvent).touches[0].clientY : (e as React.MouseEvent).clientY;
    const startElWidth = el.width;
    const startElHeight = el.height;

    const container = document.getElementById('preview-container');
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const containerWidth = rect.width;
    const containerHeight = rect.height;

    const handleMove = (clientX: number, clientY: number) => {
      const deltaWidth = ((clientX - startClientX) / containerWidth) * 100;
      const deltaHeight = ((clientY - startClientY) / containerHeight) * 100;

      const newWidth = Math.max(5, Math.min(100 - el.x, startElWidth + deltaWidth));
      const newHeight = Math.max(5, Math.min(100 - el.y, startElHeight + deltaHeight));

      setCanvasElements(prev => prev.map(item => item.id === el.id ? { ...item, width: newWidth, height: newHeight } : item));
    };

    const handleMouseMove = (moveEvent: MouseEvent) => handleMove(moveEvent.clientX, moveEvent.clientY);
    const handleTouchMove = (moveEvent: TouchEvent) => {
      moveEvent.preventDefault();
      handleMove(moveEvent.touches[0].clientX, moveEvent.touches[0].clientY);
    };

    const cleanup = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', cleanup);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', cleanup);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', cleanup);
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', cleanup);
  };

  const getPercentCoordinatesFromEvent = (clientX: number, clientY: number) => {
    const container = document.getElementById('preview-container');
    if (!container) return { x: 0, y: 0 };
    const rect = container.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    return { x, y };
  };

  const handleSketchStart = (e: React.MouseEvent) => {
    e.preventDefault();
    const coords = getPercentCoordinatesFromEvent(e.clientX, e.clientY);
    setCurrentSketchStrokes([{ x: coords.x, y: coords.y, type: 'start' }]);
  };

  const handleSketchMove = (e: React.MouseEvent) => {
    if (currentSketchStrokes.length === 0) return;
    const coords = getPercentCoordinatesFromEvent(e.clientX, e.clientY);
    setCurrentSketchStrokes(prev => [...prev, { x: coords.x, y: coords.y, type: 'move' }]);
  };

  const handleSketchEnd = () => {
    if (currentSketchStrokes.length === 0) return;
    if (currentSketchStrokes.length < 2) {
      setCurrentSketchStrokes([]);
      return;
    }

    const newElement: CanvasElement = {
      id: String(Date.now()),
      type: 'sketch',
      pageIndex: previewPageIdx,
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      strokes: currentSketchStrokes
    };

    setCanvasElements(prev => [...prev, newElement]);
    setCurrentSketchStrokes([]);
  };

  const handleSketchTouchStart = (e: React.TouchEvent) => {
    e.preventDefault();
    if (e.touches.length === 0) return;
    const touch = e.touches[0];
    const coords = getPercentCoordinatesFromEvent(touch.clientX, touch.clientY);
    setCurrentSketchStrokes([{ x: coords.x, y: coords.y, type: 'start' }]);
  };

  const handleSketchTouchMove = (e: React.TouchEvent) => {
    e.preventDefault();
    if (currentSketchStrokes.length === 0) return;
    const touch = e.touches[0];
    const coords = getPercentCoordinatesFromEvent(touch.clientX, touch.clientY);
    setCurrentSketchStrokes(prev => [...prev, { x: coords.x, y: coords.y, type: 'move' }]);
  };

  const handleSketchTouchEnd = () => {
    handleSketchEnd();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const newElement: CanvasElement = {
        id: String(Date.now()),
        type: 'image',
        pageIndex: previewPageIdx,
        x: 20,
        y: 20,
        width: 30,
        height: 20,
        dataUrl
      };
      setCanvasElements(prev => [...prev, newElement]);
      showToast('Image inserted!');
    };
    reader.readAsDataURL(file);
  };

  // Measure preview container scale relative to 800px design width
  useEffect(() => {
    const container = document.getElementById('preview-container');
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setScale(entry.contentRect.width / 800);
        }
      }
    });
    observer.observe(container);

    return () => observer.disconnect();
  }, [editMode, paperStyle]);

  const getPaperBackgroundStyle = (): React.CSSProperties => {
    if (paperStyle === 'plain') {
      return { backgroundColor: '#ffffff' };
    }

    const scaledGridSize = gridSize * scale;
    const scaledLeftMargin = margins.left * scale;
    const scaledTopMargin = margins.top * scale;

    if (paperStyle === 'single-ruled' || paperStyle === 'a4-notebook') {
      return {
        backgroundColor: '#ffffff',
        backgroundImage: `
          linear-gradient(to right, transparent ${scaledLeftMargin - 1}px, #ff8a8a ${scaledLeftMargin - 1}px, #ff8a8a ${scaledLeftMargin + 1}px, transparent ${scaledLeftMargin + 1}px),
          repeating-linear-gradient(transparent, transparent ${scaledGridSize - 1}px, #e5e7eb ${scaledGridSize - 1}px, #e5e7eb ${scaledGridSize}px)
        `,
        backgroundSize: `100% 100%, 100% ${scaledGridSize}px`,
        backgroundPosition: `0 0, 0 ${scaledTopMargin - (baselineOffset * scale)}px`
      };
    }

    if (paperStyle === 'legal') {
      return {
        backgroundColor: '#fdfbbe',
        backgroundImage: `
          linear-gradient(to right, transparent ${scaledLeftMargin - 3}px, #ff8a8a ${scaledLeftMargin - 3}px, #ff8a8a ${scaledLeftMargin - 1}px, transparent ${scaledLeftMargin - 1}px, transparent ${scaledLeftMargin + 1}px, #ff8a8a ${scaledLeftMargin + 1}px, #ff8a8a ${scaledLeftMargin + 3}px, transparent ${scaledLeftMargin + 3}px),
          repeating-linear-gradient(transparent, transparent ${scaledGridSize - 1}px, #cbd5e1 ${scaledGridSize - 1}px, #cbd5e1 ${scaledGridSize}px)
        `,
        backgroundSize: `100% 100%, 100% ${scaledGridSize}px`,
        backgroundPosition: `0 0, 0 ${scaledTopMargin - (baselineOffset * scale)}px`
      };
    }

    if (paperStyle === 'double-ruled') {
      const innerStep = scaledGridSize * 0.35;
      return {
        backgroundColor: '#ffffff',
        backgroundImage: `
          linear-gradient(to right, transparent ${scaledLeftMargin - 1}px, #ff8a8a ${scaledLeftMargin - 1}px, #ff8a8a ${scaledLeftMargin + 1}px, transparent ${scaledLeftMargin + 1}px),
          repeating-linear-gradient(
            transparent, 
            transparent 0px, 
            #b8cce8 0px, #b8cce8 1px, 
            transparent 1px, transparent ${innerStep}px, 
            #aaaaaa ${innerStep}px, #aaaaaa ${innerStep + 1}px, 
            transparent ${innerStep + 1}px, transparent ${innerStep * 2}px, 
            #b8cce8 ${innerStep * 2}px, #b8cce8 ${innerStep * 2 + 1}px, 
            transparent ${innerStep * 2 + 1}px, transparent ${scaledGridSize}px
          )
        `,
        backgroundSize: `100% 100%, 100% ${scaledGridSize}px`,
        backgroundPosition: `0 0, 0 ${scaledTopMargin - (baselineOffset * scale)}px`
      };
    }

    if (paperStyle === 'graph') {
      return {
        backgroundColor: '#ffffff',
        backgroundImage: `
          repeating-linear-gradient(transparent, transparent ${scaledGridSize - 1}px, #e2e8f0 ${scaledGridSize - 1}px, #e2e8f0 ${scaledGridSize}px),
          repeating-linear-gradient(to right, transparent, transparent ${scaledGridSize - 1}px, #e2e8f0 ${scaledGridSize - 1}px, #e2e8f0 ${scaledGridSize}px)
        `,
        backgroundSize: `${scaledGridSize}px ${scaledGridSize}px`
      };
    }

    if (paperStyle === 'dot-grid') {
      return {
        backgroundColor: '#ffffff',
        backgroundImage: `radial-gradient(#94a3b8 1px, transparent 1px)`,
        backgroundSize: `${scaledGridSize}px ${scaledGridSize}px`
      };
    }

    if (paperStyle === 'custom' && customBgUrl) {
      return {
        backgroundImage: `url(${customBgUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundColor: '#ffffff'
      };
    }

    return { backgroundColor: '#ffffff' };
  };

  const getSketchPath = (strokes?: CanvasElement['strokes']) => {
    return (strokes || []).reduce((acc, pt) => {
      return `${acc} ${pt.type === 'start' ? 'M' : 'L'} ${pt.x} ${pt.y}`;
    }, '');
  };

  const renderSketchLayer = (showSavedSketches: boolean) => (
    <div
      className="absolute inset-0 bg-transparent cursor-crosshair pointer-events-auto touch-none z-30"
      onMouseDown={handleSketchStart}
      onMouseMove={handleSketchMove}
      onMouseUp={handleSketchEnd}
      onMouseLeave={handleSketchEnd}
      onTouchStart={handleSketchTouchStart}
      onTouchMove={handleSketchTouchMove}
      onTouchEnd={handleSketchTouchEnd}
      onTouchCancel={handleSketchTouchEnd}
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="w-full h-full pointer-events-none"
        style={{ position: 'absolute', inset: 0 }}
      >
        {showSavedSketches && canvasElements
          .filter(el => el.pageIndex === previewPageIdx && el.type === 'sketch')
          .map(el => (
            <path
              key={el.id}
              d={getSketchPath(el.strokes)}
              fill="none"
              stroke={inkColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.9"
              vectorEffect="non-scaling-stroke"
            />
          ))
        }
        {currentSketchStrokes.length > 0 && (
          <path
            d={getSketchPath(currentSketchStrokes)}
            fill="none"
            stroke={inkColor}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.9"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
    </div>
  );

  const renderElementsOverlay = (isInteractive: boolean) => {
    return canvasElements
      .filter(el => el.pageIndex === previewPageIdx && el.type !== 'sketch')
      .map(el => (
        <div
          key={el.id}
          onClick={(e) => {
            if (!isInteractive) return;
            e.stopPropagation();
            setSelectedElementId(el.id);
          }}
          style={{
            position: 'absolute',
            left: `${el.x}%`,
            top: `${el.y}%`,
            width: `${el.width}%`,
            height: `${el.height}%`,
            border: selectedElementId === el.id
              ? '1.5px dashed #0070f3'
              : isInteractive ? '1.5px dashed #cbd5e1' : 'none',
            backgroundColor: 'transparent',
            pointerEvents: isInteractive ? 'auto' : 'none',
            zIndex: 10
          }}
          className="group"
        >
          {el.type === 'image' && el.dataUrl && (
            <img src={el.dataUrl} alt="Canvas image element" className="w-full h-full object-contain pointer-events-none" />
          )}
          {el.type === 'formula' && (
            el.latexSrc
              ? <FormulaDisplay latexSrc={el.latexSrc} inkColor={inkColor} />
              : el.dataUrl
                ? <img src={el.dataUrl} alt="Canvas formula element" className="w-full h-full object-contain pointer-events-none" />
                : null
          )}
          {el.type === 'table' && el.dataUrl && (
            <img src={el.dataUrl} alt="Canvas table element" className="w-full h-full object-contain pointer-events-none" />
          )}

          {isInteractive && (
            <>
              {/* Drag Handle (top/center bar) */}
              <div
                className="absolute -top-1 left-4 right-4 h-2 bg-transparent cursor-move group-hover:bg-primary/20 rounded transition-colors touch-none"
                onMouseDown={(e) => handleDragStart(e, el)}
                onTouchStart={(e) => handleDragStart(e, el)}
                title="Drag Element"
              />

              {/* Resize Handle (bottom right corner) */}
              <div
                className="absolute right-0 bottom-0 w-5 h-5 bg-link border border-white cursor-se-resize rounded-full opacity-0 group-hover:opacity-100 transition-opacity touch-none"
                onMouseDown={(e) => handleResizeStart(e, el)}
                onTouchStart={(e) => handleResizeStart(e, el)}
                title="Resize Element"
              />

              {/* Delete Handle (top right corner) */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setCanvasElements(prev => prev.filter(item => item.id !== el.id));
                  setSelectedElementId(null);
                }}
                className="absolute -top-2.5 -right-2.5 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition-opacity shadow cursor-pointer font-bold"
                title="Delete Element"
              >
                <X size={12} />
              </button>
            </>
          )}
        </div>
      ));
  };

  return (
    <div className="w-full flex flex-col gap-4 relative min-h-[calc(100vh-100px)]">

      {/* Toast Notification */}
      {toast && (
        <div role={toast.isError ? 'alert' : 'status'} className={`fixed bottom-6 right-6 px-4 py-3 rounded-lg shadow-lg z-50 text-xs font-medium border flex items-center space-x-2 transition-all transform translate-y-0 ${toast.isError
          ? 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-900 text-red-600 dark:text-red-300'
          : 'bg-canvas border-hairline-strong text-primary'
          }`}>
          <span className="w-1.5 h-1.5 bg-current rounded-full animate-ping"></span>
          <span>{toast.message}</span>
        </div>
      )}

      {/* Top Document Metrics & Quick Action Bar */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3 p-3 bg-canvas border border-hairline rounded-lg shadow-xs font-mono text-xs">
        {/* Left: Document Metrics Badge */}
        <div className="flex flex-wrap items-center gap-2 text-mute text-[11px]">
          <span className="font-bold text-primary flex items-center gap-1.5">
            <FileText size={13} className="text-link" />
            <span>{pages.length} {pages.length === 1 ? t.page : t.pages}</span>
          </span>
          <span>•</span>
          <span>{wordCount.toLocaleString()} {t.words}</span>
          <span>•</span>
          <span>{charCount.toLocaleString()} {t.chars}</span>
          <span className="hidden sm:inline">•</span>
          <span className="hidden sm:inline">~{estReadTime} {t.minRead}</span>
        </div>

        {/* Right: Quick Actions & Export Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Language Switcher */}
          <div className="flex items-center gap-1 bg-canvas-soft-2 px-2 py-0.5 rounded-md border border-hairline text-xs font-mono h-8">
            <span className="text-[10px] text-mute font-bold uppercase hidden sm:inline">{t.language}:</span>
            <select
              value={currentLang}
              onChange={(e) => {
                const newLang = e.target.value;
                setCurrentLang(newLang);
              }}
              aria-label={t.selectLanguage || "Select Converter Language"}
              className="bg-transparent border-none text-[11px] font-mono text-primary font-bold cursor-pointer outline-none focus:ring-0"
              title={t.selectLanguage}
            >
              {SUPPORTED_LANGUAGES.map(l => (
                <option key={l.code} value={l.code} className="bg-canvas text-body">
                  {l.flag} {l.native}
                </option>
              ))}
            </select>
          </div>

          {/* Randomize Realism */}
          <button
            onClick={randomizeRealism}
            aria-label={t.randomizeTitle || "Randomize Realism settings"}
            className="btn-secondary h-8 px-2.5 text-[11px] flex items-center gap-1.5 cursor-pointer font-medium"
            title={t.randomizeTitle}
          >
            <Shuffle size={12} className="text-amber-500" />
            <span className="hidden sm:inline">{t.randomize}</span>
          </button>

          {/* Copy Text */}
          <button
            onClick={copyRawText}
            aria-label={t.copyTextTitle || "Copy raw text"}
            className="btn-secondary h-8 px-2.5 text-[11px] flex items-center gap-1.5 cursor-pointer font-medium"
            title={t.copyTextTitle}
          >
            <Copy size={12} />
            <span className="hidden sm:inline">{t.copyText}</span>
          </button>

          <details className="relative text-[11px] font-mono">
            <summary className="btn-secondary h-8 px-2 flex items-center cursor-pointer">Draft</summary>
            <div className="absolute z-40 right-0 top-full mt-1 w-56 bg-canvas border border-hairline rounded-md p-2 shadow-lg space-y-2">
              <p className="text-mute">Save text only on this device. Avoid saving sensitive documents on shared devices.</p>
              <button type="button" className="btn-secondary w-full p-2" onClick={() => {
                try { localStorage.setItem('handwriting-local-draft-v1', text); showToast('Draft saved on this device'); }
                catch { showToast('Unable to save draft on this device', true); }
              }}>Save text draft</button>
              <button type="button" className="btn-secondary w-full p-2" onClick={() => {
                try { const saved = localStorage.getItem('handwriting-local-draft-v1');
                  if (saved === null) { showToast('No saved draft found', true); return; }
                  if (text !== saved && text.trim() && !window.confirm('Replace the current text with your saved draft?')) return;
                  handleTextChange(saved); showToast('Draft restored'); }
                catch { showToast('Unable to restore draft', true); }
              }}>Restore text draft</button>
              <button type="button" className="btn-secondary w-full p-2" onClick={() => {
                try { localStorage.removeItem('handwriting-local-draft-v1'); showToast('Saved draft removed'); }
                catch { showToast('Unable to remove draft', true); }
              }}>Remove saved draft</button>
            </div>
          </details>

          {/* Clear Sheet */}
          <button
            onClick={clearSheetText}
            aria-label={t.clearTextTitle || "Clear sheet text"}
            className="btn-secondary h-8 px-2 text-[11px] flex items-center gap-1 cursor-pointer text-mute hover:text-red-500"
            title={t.clearTextTitle}
          >
            <Trash2 size={12} />
          </button>

          <div className="w-[1px] h-5 bg-hairline hidden sm:block"></div>

          {/* DPI Multiplier Quick Selector */}
          <select
            value={exportDpi}
            onChange={(e) => setExportDpi(e.target.value)}
            aria-label="PDF Export Quality"
            className="input-field h-8 text-[11px] bg-canvas border border-hairline py-0 px-2 rounded-md outline-none cursor-pointer w-auto"
            title="PDF Export Quality / Resolution"
          >
            <option value="1.0">{t.exportDpiFast}</option>
            <option value="2.0">{t.exportDpiMedium}</option>
            <option value="3.0">{t.exportDpiHigh}</option>
          </select>

          {/* Primary Quick Download PDF */}
          <button
            onClick={handleDownloadPdf}
            onMouseEnter={() => import('../../lib/exporter')}
            onFocus={() => import('../../lib/exporter')}
            aria-label={`${t.exportPdf} - ${t.exportPdfTitle || 'Download PDF Document'}`}
            disabled={rendering || exporting}
            className="btn-primary h-8 px-3.5 text-[11px] flex items-center gap-1.5 font-bold cursor-pointer shadow-xs disabled:opacity-50"
            title={t.exportPdfTitle}
          >
            {rendering || exporting ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
            <span>{t.exportPdf}</span>
          </button>
        </div>
      </div>

      {/* Modern Formatting Toolbar */}
      <div className="w-full flex flex-col md:flex-row md:flex-wrap items-stretch md:items-center justify-between gap-3 md:gap-4 p-3 bg-canvas border border-hairline rounded-lg shadow-sm font-mono text-xs">
        <div className="flex flex-wrap items-center gap-3 md:gap-4">

          {/* Select Handwriting Font */}
          <div className="flex flex-col min-w-0">
            <span className="text-[10px] text-mute font-bold uppercase mb-1">{t.handwritingStyle}</span>
            <select
              value={fontFamily}
              onChange={(e) => setFontFamily(e.target.value)}
              aria-label={t.handwritingStyle || 'Handwriting Style'}
              className="input-field h-8 bg-canvas text-xs font-mono py-1 px-2 border border-hairline rounded-md outline-none cursor-pointer min-w-0 w-full"
            >
              <optgroup label={t.standardFonts}>
                {FONTS.map(font => (
                  <option key={font.name} value={font.family}>
                    {font.family} ({font.category})
                  </option>
                ))}
              </optgroup>
              {customFonts.length > 0 && (
                <optgroup label={t.customFonts}>
                  {customFonts.map(cf => (
                    <option key={cf.name} value={cf.family}>
                      {cf.family} (custom)
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          {/* Text Formatting Toolbar */}
          <div className="flex flex-col">
            <span className="text-[10px] text-mute font-bold uppercase mb-1">{t.format}</span>
            <div className="flex flex-wrap items-center border border-hairline rounded-md bg-canvas min-h-8">
              <button
                onClick={() => handleToggleFormat('**')}
                className={`w-8 h-8 flex items-center justify-center border-r border-hairline transition-colors cursor-pointer ${isBold ? 'bg-primary text-on-primary font-bold' : 'hover:bg-canvas-soft text-body'}`}
                title={t.toggleBold}
                aria-label="Toggle Bold"
              >
                <Bold size={13} />
              </button>
              <button
                onClick={() => handleToggleFormat('*')}
                className={`w-8 h-8 flex items-center justify-center border-r border-hairline transition-colors cursor-pointer ${isItalic ? 'bg-primary text-on-primary font-bold' : 'hover:bg-canvas-soft text-body'}`}
                title={t.toggleItalic}
                aria-label="Toggle Italic"
              >
                <Italic size={13} />
              </button>
              <button
                onClick={() => handleToggleFormat('__')}
                className={`w-8 h-8 flex items-center justify-center border-r border-hairline transition-colors cursor-pointer ${isUnderline ? 'bg-primary text-on-primary font-bold' : 'hover:bg-canvas-soft text-body'}`}
                title={t.toggleUnderline}
                aria-label="Toggle Underline"
              >
                <Underline size={13} />
              </button>
              <button
                onClick={() => insertTextAtCursor('\n- ')}
                className="w-8 h-8 flex items-center justify-center border-r border-hairline transition-colors cursor-pointer hover:bg-canvas-soft text-body"
                title={t.bulletList}
                aria-label="Insert Bullet List"
              >
                <List size={13} />
              </button>
              <button
                onClick={() => insertTextAtCursor('\n1. ')}
                className="w-8 h-8 flex items-center justify-center border-r border-hairline transition-colors cursor-pointer hover:bg-canvas-soft text-body"
                title={t.numberedList}
                aria-label="Insert Numbered List"
              >
                <ListOrdered size={13} />
              </button>
              <button
                onClick={() => {
                  const nextAlign = alignment === 'left' ? 'center' : alignment === 'center' ? 'right' : 'left';
                  setAlignment(nextAlign);
                }}
                className="w-8 h-8 flex items-center justify-center border-r border-hairline transition-colors cursor-pointer hover:bg-canvas-soft text-body"
                title={`Text Alignment: currently ${alignment}. Click to cycle.`}
                aria-label={`Alignment: ${alignment}`}
              >
                {alignment === 'left' && <AlignLeft size={13} />}
                {alignment === 'center' && <AlignCenter size={13} />}
                {alignment === 'right' && <AlignRight size={13} />}
              </button>
              <button
                onClick={() => setLineMarginPadding(prev => Math.max(0, prev - 10))}
                className="w-8 h-8 flex items-center justify-center border-r border-hairline transition-colors cursor-pointer hover:bg-canvas-soft text-body"
                title="Outdent Margin"
                aria-label="Outdent Margin"
              >
                <Outdent size={13} />
              </button>
              <button
                onClick={() => setLineMarginPadding(prev => Math.min(150, prev + 10))}
                className="w-8 h-8 flex items-center justify-center transition-colors cursor-pointer hover:bg-canvas-soft text-body"
                title="Indent Margin"
                aria-label="Indent Margin"
              >
                <Indent size={13} />
              </button>
            </div>
          </div>

          {/* Insert Elements Toolbar */}
          <div className="flex flex-col">
            <span className="text-[10px] text-mute font-bold uppercase mb-1">{t.tools}</span>
            <div className="flex flex-wrap items-center border border-hairline rounded-md bg-canvas min-h-8">
              <button
                onClick={() => {
                  const fileInput = document.createElement('input');
                  fileInput.type = 'file';
                  fileInput.accept = 'image/*';
                  fileInput.onchange = (e: any) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        const dataUrl = event.target?.result as string;
                        const newElement: CanvasElement = {
                          id: String(Date.now()),
                          type: 'image',
                          pageIndex: previewPageIdx,
                          x: 25,
                          y: 25,
                          width: 35,
                          height: 25,
                          dataUrl
                        };
                        setCanvasElements(prev => [...prev, newElement]);
                        showToast('Image inserted!');
                      };
                      reader.readAsDataURL(file);
                    }
                  };
                  fileInput.click();
                }}
                className="px-2.5 h-8 border-r border-hairline transition-colors cursor-pointer hover:bg-canvas-soft text-body flex items-center gap-1 font-mono text-[11px]"
                title="Insert Diagram / Image"
              >
                <ImageIcon size={13} /> <span>{t.toolImage}</span>
              </button>
              <button
                onClick={() => setIsTableModalOpen(true)}
                className="px-2.5 h-8 border-r border-hairline transition-colors cursor-pointer hover:bg-canvas-soft text-body flex items-center gap-1 font-mono text-[11px]"
                title="Insert Hand-Drawn Wobbly Table"
              >
                <Table2 size={13} /> <span>{t.toolTable}</span>
              </button>
              <button
                onClick={() => setIsFormulaModalOpen(true)}
                className="px-2.5 h-8 border-r border-hairline transition-colors cursor-pointer hover:bg-canvas-soft text-body flex items-center gap-1 font-mono text-[11px]"
                title="Insert LaTeX Math Formula"
              >
                <Sigma size={13} /> <span>{t.toolMath}</span>
              </button>
              <button
                onClick={() => {
                  setIsDrawingMode(!isDrawingMode);
                }}
                className={`px-2.5 h-8 border-r border-hairline transition-colors cursor-pointer flex items-center gap-1 font-mono text-[11px] ${isDrawingMode ? 'bg-primary text-on-primary font-bold shadow-xs' : 'hover:bg-canvas-soft text-body'}`}
                title="Toggle Sketch Drawing Overlay"
              >
                <Pencil size={13} /> <span>{t.toolSketch}</span>
              </button>
              <button
                disabled={isPdfImporting}
                onClick={() => pdfFileInputRef.current?.click()}
                className="px-2.5 h-8 transition-colors cursor-pointer hover:bg-canvas-soft text-body disabled:opacity-50 flex items-center gap-1 font-mono text-[11px]"
                title="Import Text from PDF"
              >
                {isPdfImporting ? <Loader2 size={13} className="animate-spin" /> : <FileUp size={13} />}
                <span>{isPdfImporting ? (t.readingPdf || 'Reading...') : t.toolPdf}</span>
              </button>
              <input
                type="file"
                ref={pdfFileInputRef}
                accept=".pdf"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setIsPdfImporting(true);
                  try {
                    showToast('Extracting text from PDF...');
                    const textContent = await extractTextFromPdf(file);
                    insertTextAtCursor(textContent);
                    showToast('PDF text imported successfully!');
                  } catch (err) {
                    console.error(err);
                    showToast(err instanceof Error ? err.message : 'Failed to parse PDF.', true);
                  } finally {
                    setIsPdfImporting(false);
                    if (e.target) e.target.value = '';
                  }
                }}
                className="hidden"
              />
            </div>
          </div>

          {/* Ruled Paper Style */}
          <div className="flex flex-col min-w-0">
            <span className="text-[10px] text-mute font-bold uppercase mb-1">{t.paperLines}</span>
            <select
              value={paperStyle}
              onChange={(e) => setPaperStyle(e.target.value)}
              aria-label={t.paperLines || 'Paper lines style'}
              className="input-field h-8 bg-canvas text-xs py-1 px-2 border border-hairline rounded-md outline-none cursor-pointer min-w-0 w-full"
            >
              <option value="plain">{t.paperPlain}</option>
              <option value="single-ruled">{t.paperSingleRuled}</option>
              <option value="double-ruled">{t.paperDoubleRuled}</option>
              <option value="a4-notebook">{t.paperA4Notebook}</option>
              <option value="legal">{t.paperLegal}</option>
              <option value="graph">{t.paperGraph}</option>
              <option value="dot-grid">{t.paperDotGrid}</option>
              <option value="custom">{t.paperCustom}</option>
            </select>
          </div>

          {/* Ink Color */}
          <div className="flex flex-col">
            <span className="text-[10px] text-mute font-bold uppercase mb-1">{t.inkColor}</span>
            <div className="flex items-center gap-1.5 h-8 px-2 border border-hairline rounded-md bg-canvas shrink-0">
              {['#0000ff', '#1c1917', '#dc2626'].map(color => (
                <button
                  key={color}
                  onClick={() => setInkColor(color)}
                  className="w-6 h-6 rounded-full border border-hairline cursor-pointer relative flex items-center justify-center shrink-0 hover:scale-105 transition-transform"
                  style={{ backgroundColor: color }}
                  title={color === '#0000ff' ? t.inkBlue : color === '#1c1917' ? t.inkBlack : t.inkRed}
                  aria-label={color === '#0000ff' ? t.inkBlue : color === '#1c1917' ? t.inkBlack : t.inkRed}
                >
                  {inkColor === color && (
                    <span className="w-1.5 h-1.5 bg-white rounded-full"></span>
                  )}
                </button>
              ))}
              <input
                type="color"
                value={inkColor}
                onChange={(e) => setInkColor(e.target.value)}
                className="w-6 h-6 rounded cursor-pointer border border-hairline p-0 bg-transparent shrink-0"
                title={t.customInk}
                aria-label={t.customInk || 'Custom ink color'}
              />
            </div>
          </div>

          {/* Font Size */}
          <div className="flex flex-col">
            <span className="text-[10px] text-mute font-bold uppercase mb-1">{t.size} ({fontSize}px)</span>
            <div className="flex items-center gap-2 h-8">
              <input
                type="range"
                min="14"
                max="40"
                value={fontSize}
                onChange={(e) => setFontSize(parseInt(e.target.value))}
                aria-label={`${t.size || 'Font size'}: ${fontSize}px`}
                className="w-20 md:w-28 accent-primary bg-hairline h-1 rounded-lg cursor-pointer mt-1"
              />
            </div>
          </div>
        </div>

        {/* View Mode Tabs */}
        <div className="flex flex-col items-center md:items-end">
          <span className="text-[10px] text-mute font-bold uppercase mb-1">{t.viewMode}</span>
          <div className="flex items-center bg-canvas-soft-2 p-0.5 rounded-md border border-hairline h-8 text-[11px]">
            <button
              onClick={() => setEditMode('edit')}
              className={`px-3 py-1 rounded transition-colors cursor-pointer ${editMode === 'edit' ? 'bg-canvas text-primary font-semibold shadow-xs' : 'text-mute hover:text-body'}`}
            >
              {t.editPaper}
            </button>
            <button
              onClick={() => {
                setEditMode('preview');
                triggerRender();
              }}
              className={`px-3 py-1 rounded transition-colors cursor-pointer ${editMode === 'preview' ? 'bg-canvas text-primary font-semibold shadow-xs' : 'text-mute hover:text-body'}`}
            >
              {t.realismPreview}
            </button>
          </div>
        </div>
      </div>

      {/* Main Workspace Layout */}
      <div className="flex flex-col lg:flex-row gap-6 items-stretch w-full">

        {/* Left Column: Interactive A4 Paper (65%) */}
        <div className="w-full lg:w-[65%] flex flex-col items-center justify-start py-4 bg-canvas-soft border border-hairline rounded-lg shadow-sm min-h-[500px]">

          {/* Preview Header Bar */}
          <div className={`w-full ${isCanvasExpanded ? 'max-w-[700px]' : 'max-w-[480px]'} flex items-center justify-between border-b border-hairline pb-2 mb-4 px-2 font-mono text-xs text-mute uppercase font-bold tracking-wider select-none transition-[max-width] duration-200`}>
            <span className="flex items-center gap-1.5 text-primary">
              <span className={`w-2 h-2 rounded-full ${editMode === 'edit' ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
              {editMode === 'edit' ? t.editPaper : t.realismPreview}
            </span>

            <div className="flex items-center gap-3">
              <span className="min-w-[68px] text-right inline-block">
                {pages.length > 0
                  ? t.pageOf.replace('{0}', String(previewPageIdx + 1)).replace('{1}', String(pages.length))
                  : t.pageOf.replace('{0}', '1').replace('{1}', '1')}
              </span>

              {/* Sheet Width Expand / Focus Mode */}
              <button
                onClick={() => setIsCanvasExpanded(!isCanvasExpanded)}
                className="p-1 rounded hover:bg-canvas text-body hover:text-primary transition-colors cursor-pointer flex items-center gap-1 text-[10px] font-mono"
                title={isCanvasExpanded ? t.standardWidthMode : t.expandFocusMode}
              >
                {isCanvasExpanded ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
                <span className="hidden sm:inline">{isCanvasExpanded ? t.standardWidth : t.expandWidth}</span>
              </button>
            </div>
          </div>

          {/* A4 Bounding Sheet Container */}
          <div
            id="preview-container"
            className={`relative w-full ${isCanvasExpanded ? 'max-w-[700px]' : 'max-w-[480px]'} aspect-[800/1130] bg-white rounded border border-hairline shadow-md overflow-hidden select-none transition-[max-width] duration-200`}
          >
            {editMode === 'edit' ? (
              /* Inline Editable Textarea styled exactly like ruled notebook paper */
              <div className="relative w-full h-full">
                {/* Editable standard headers in Edit Mode if not assignment header */}
                {!isAssignmentHeaderEnabled && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: `${margins.top * scale}px`,
                      paddingLeft: `${margins.left * scale}px`,
                      paddingRight: `${margins.right * scale}px`,
                      pointerEvents: 'none',
                      display: 'flex',
                      alignItems: 'flex-end',
                      paddingBottom: `${fontSize * 0.4 * scale}px`,
                      zIndex: 30
                    }}
                    className="font-mono"
                  >
                    <input
                      type="text"
                      value={headerLeft}
                      onChange={(e) => setHeaderLeft(e.target.value)}
                      placeholder={t.leftHeaderPlaceholder}
                      aria-label="Left Header"
                      className="w-1/3 bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-left placeholder:text-gray-300 hover:border-dashed hover:border-gray-300 focus:bg-canvas-soft/30 p-1 font-mono text-[11px] pointer-events-auto min-h-[28px]"
                      style={{
                        fontFamily: `"${fontFamily}", "Architects Daughter", sans-serif`,
                        fontSize: `${fontSize * 0.7 * scale}px`,
                        color: inkColor,
                        opacity: 0.8,
                      }}
                    />
                    <input
                      type="text"
                      value={headerCenter}
                      onChange={(e) => setHeaderCenter(e.target.value)}
                      placeholder={t.centerHeaderPlaceholder}
                      aria-label="Center Header"
                      className="w-1/3 bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-center placeholder:text-gray-300 hover:border-dashed hover:border-gray-300 focus:bg-canvas-soft/30 p-1 font-mono text-[11px] pointer-events-auto min-h-[28px]"
                      style={{
                        fontFamily: `"${fontFamily}", "Architects Daughter", sans-serif`,
                        fontSize: `${fontSize * 0.7 * scale}px`,
                        color: inkColor,
                        opacity: 0.8,
                      }}
                    />
                    <input
                      type="text"
                      value={headerRight}
                      onChange={(e) => setHeaderRight(e.target.value)}
                      placeholder={t.rightHeaderPlaceholder}
                      aria-label="Right Header"
                      className="w-1/3 bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-right placeholder:text-gray-300 hover:border-dashed hover:border-gray-300 focus:bg-canvas-soft/30 p-1 font-mono text-[11px] pointer-events-auto min-h-[28px]"
                      style={{
                        fontFamily: `"${fontFamily}", "Architects Daughter", sans-serif`,
                        fontSize: `${fontSize * 0.7 * scale}px`,
                        color: inkColor,
                        opacity: 0.8,
                      }}
                    />
                  </div>
                )}

                {/* Editable Assignment Header in Edit Mode */}
                {isAssignmentHeaderEnabled && assignmentFields && assignmentFields.length > 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: `${(margins.top - baselineOffset) * scale}px`,
                      left: 0,
                      width: '100%',
                      height: `${(Math.max(
                        assignmentFields.filter(f => f.alignment === 'left').length,
                        assignmentFields.filter(f => f.alignment === 'right').length
                      ) + 1) * gridSize * scale}px`,
                      paddingLeft: `${(margins.left + lineMarginPadding) * scale}px`,
                      paddingRight: `${margins.right * scale}px`,
                      pointerEvents: 'none',
                      zIndex: 30,
                      display: 'flex',
                      flexDirection: 'column',
                      paddingBottom: `${8 * scale}px`
                    }}
                    className="font-mono"
                  >
                    {/* Render fields row by row */}
                    {(() => {
                      const leftFields = assignmentFields.filter(f => f.alignment === 'left');
                      const rightFields = assignmentFields.filter(f => f.alignment === 'right');
                      const maxRows = Math.max(leftFields.length, rightFields.length);
                      const rows = [];
                      for (let r = 0; r < maxRows; r++) {
                        const leftField = leftFields[r];
                        const rightField = rightFields[r];
                        rows.push(
                          <div
                            key={r}
                            className="flex justify-between items-center"
                            style={{ height: `${gridSize * scale}px` }}
                          >
                            {leftField ? (
                              <div className="flex items-center gap-1 w-[48%] h-full pointer-events-auto">
                                <span className="shrink-0 select-none font-bold opacity-80" style={{ fontSize: `${fontSize * 0.95 * scale}px` }}>{leftField.label}:</span>
                                <input
                                  type="text"
                                  value={leftField.value}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setAssignmentFields(prev => prev.map(f => f.id === leftField.id ? { ...f, value: val } : f));
                                  }}
                                  placeholder="Value..."
                                  className="flex-grow bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-left placeholder:text-gray-300 hover:border-dashed hover:border-gray-300 focus:bg-canvas-soft/30 p-1 font-mono text-[11px]"
                                  style={{
                                    fontFamily: `"${fontFamily}", "Architects Daughter", sans-serif`,
                                    fontSize: `${fontSize * 0.95 * scale}px`,
                                    color: inkColor,
                                  }}
                                />
                              </div>
                            ) : (
                              <div className="w-[48%]" />
                            )}

                            {rightField ? (
                              <div className="flex items-center justify-end gap-1 w-[48%] h-full pr-4 text-right pointer-events-auto">
                                <span className="shrink-0 select-none font-bold opacity-80" style={{ fontSize: `${fontSize * 0.95 * scale}px` }}>{rightField.label}:</span>
                                <input
                                  type="text"
                                  value={rightField.value}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setAssignmentFields(prev => prev.map(f => f.id === rightField.id ? { ...f, value: val } : f));
                                  }}
                                  placeholder="Value..."
                                  className="w-[120px] bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-right placeholder:text-gray-300 hover:border-dashed hover:border-gray-300 focus:bg-canvas-soft/30 p-1 font-mono text-[11px]"
                                  style={{
                                    fontFamily: `"${fontFamily}", "Architects Daughter", sans-serif`,
                                    fontSize: `${fontSize * 0.95 * scale}px`,
                                    color: inkColor,
                                  }}
                                />
                              </div>
                            ) : (
                              <div className="w-[48%]" />
                            )}
                          </div>
                        );
                      }
                      return rows;
                    })()}

                    {/* Divider Line on the last ruled line */}
                    <div
                      className="absolute left-0 right-0 border-t-2 border-double border-[#ff8a8a] pointer-events-none"
                      style={{
                        top: `${Math.max(
                          assignmentFields.filter(f => f.alignment === 'left').length,
                          assignmentFields.filter(f => f.alignment === 'right').length
                        ) * gridSize * scale}px`,
                        left: `${margins.left * scale}px`,
                        right: `${margins.right * scale}px`
                      }}
                    />
                  </div>
                )}

                {/* Editable Footers in Edit Mode */}
                <div
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    width: '100%',
                    height: `${margins.bottom * scale}px`,
                    paddingLeft: `${margins.left * scale}px`,
                    paddingRight: `${margins.right * scale}px`,
                    pointerEvents: 'none',
                    display: 'flex',
                    alignItems: 'flex-start',
                    paddingTop: `${fontSize * 0.4 * scale}px`,
                    zIndex: 30
                  }}
                  className="font-mono"
                >
                  <input
                    type="text"
                    value={footerLeft}
                    onChange={(e) => setFooterLeft(e.target.value)}
                    placeholder="Left Footer..."
                    aria-label="Left Footer"
                    className="w-1/3 bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-left placeholder:text-gray-300 hover:border-dashed hover:border-gray-300 focus:bg-canvas-soft/30 p-1 font-mono text-[11px] pointer-events-auto min-h-[28px]"
                    style={{
                      fontFamily: `"${fontFamily}", "Architects Daughter", sans-serif`,
                      fontSize: `${fontSize * 0.7 * scale}px`,
                      color: inkColor,
                      opacity: 0.8,
                    }}
                  />
                  <input
                    type="text"
                    value={footerCenter}
                    onChange={(e) => setFooterCenter(e.target.value)}
                    placeholder="Center Footer..."
                    aria-label="Center Footer"
                    className="w-1/3 bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-center placeholder:text-gray-300 hover:border-dashed hover:border-gray-300 focus:bg-canvas-soft/30 p-1 font-mono text-[11px] pointer-events-auto min-h-[28px]"
                    style={{
                      fontFamily: `"${fontFamily}", "Architects Daughter", sans-serif`,
                      fontSize: `${fontSize * 0.7 * scale}px`,
                      color: inkColor,
                      opacity: 0.8,
                    }}
                  />
                  <input
                    type="text"
                    value={footerRight}
                    onChange={(e) => setFooterRight(e.target.value)}
                    placeholder="Right Footer..."
                    aria-label="Right Footer"
                    className="w-1/3 bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-right placeholder:text-gray-300 hover:border-dashed hover:border-gray-300 focus:bg-canvas-soft/30 p-1 font-mono text-[11px] pointer-events-auto min-h-[28px]"
                    style={{
                      fontFamily: `"${fontFamily}", "Architects Daughter", sans-serif`,
                      fontSize: `${fontSize * 0.7 * scale}px`,
                      color: inkColor,
                      opacity: 0.8,
                    }}
                  />
                </div>

                <textarea
                  ref={textareaRef}
                  aria-label="Document text"
                  value={text}
                  onChange={(e) => handleTextChange(e.target.value)}
                  placeholder="Type or paste your text directly on the page. Use Draft to save your text on this device."
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: '100%',
                    height: '100%',
                    paddingTop: `${(margins.top - baselineOffset + (isAssignmentHeaderEnabled ? (Math.max(
                      assignmentFields.filter(f => f.alignment === 'left').length,
                      assignmentFields.filter(f => f.alignment === 'right').length
                    ) + 1) * (gridSize || 30) : 0)) * scale}px`,
                    paddingBottom: `${margins.bottom * scale}px`,
                    paddingLeft: `${(margins.left + lineMarginPadding) * scale}px`,
                    paddingRight: `${margins.right * scale}px`,
                    fontSize: `${fontSize * scale}px`,
                    lineHeight: paperStyle === 'plain'
                      ? `${fontSize * lineHeight * scale}px`
                      // Ruled paper: match the worker's line reservation so text
                      // taller than one grid step never overlaps the next line
                      : `${Math.max(1, Math.ceil(fontSize / gridSize)) * gridSize * scale}px`,
                    color: inkColor,
                    fontFamily: `"${fontFamily}", "Architects Daughter", sans-serif`,
                    textAlign: alignment as any,
                    border: 'none',
                    outline: 'none',
                    resize: 'none',
                    letterSpacing: `${letterSpacing * scale}px`,
                    wordSpacing: `${wordSpacing * scale}px`,
                    fontWeight: isBold ? 'bold' : 'normal',
                    fontStyle: isItalic ? 'italic' : 'normal',
                    textDecoration: isUnderline ? 'underline' : 'none',
                    backgroundAttachment: 'local',
                    overflowY: 'auto',
                    ...getPaperBackgroundStyle()
                  }}
                  className="select-text focus:outline-none placeholder:text-gray-300 transition-colors"
                />
                <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
                  {renderElementsOverlay(true)}
                </div>
                {isDrawingMode && renderSketchLayer(true)}
              </div>
            ) : (
              /* Realistic handwriting preview from worker */
              <div className="relative w-full h-full">
                {rendering && pages.length === 0 ? (
                  <div className="absolute inset-0 bg-white/95 flex flex-col items-center justify-center space-y-3">
                    <RefreshCw size={24} className="animate-spin text-mute" />
                    <span className="text-[10px] text-mute font-mono tracking-widest uppercase">{t.renderingRealismEngine}</span>
                  </div>
                ) : error ? (
                  <div className="absolute inset-0 bg-white flex flex-col items-center justify-center p-6 text-center text-xs text-red-500 font-mono">
                    <Info size={20} className="mb-2" />
                    <span>{error}</span>
                  </div>
                ) : pages.length > 0 ? (
                  <div className="relative w-full h-full">
                    <img
                      src={pages[previewPageIdx]}
                      alt={`Handwritten page ${previewPageIdx + 1}`}
                      className="w-full h-full object-contain"
                      draggable={false}
                    />

                    {/* Elements Overlay Layer (draggable/resizable on top of the preview) */}
                    <div className="absolute inset-0 top-0 left-0 w-full h-full pointer-events-auto">
                      {canvasElements
                        .filter(el => el.pageIndex === previewPageIdx && el.type !== 'sketch')
                        .map(el => (
                          <div
                            key={el.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedElementId(el.id);
                            }}
                            style={{
                              position: 'absolute',
                              left: `${el.x}%`,
                              top: `${el.y}%`,
                              width: `${el.width}%`,
                              height: `${el.height}%`,
                              border: selectedElementId === el.id ? '1.5px dashed #0070f3' : '1px dashed transparent',
                              backgroundColor: 'transparent'
                            }}
                            className="group hover:border-hairline-strong pointer-events-auto"
                          >
                            {/* Render content */}
                            {el.type === 'image' && el.dataUrl && (
                              <img src={el.dataUrl} alt="Canvas image element" className="w-full h-full object-contain pointer-events-none" />
                            )}
                            {el.type === 'formula' && (
                              el.latexSrc
                                ? <FormulaDisplay latexSrc={el.latexSrc} inkColor={inkColor} />
                                : el.dataUrl
                                  ? <img src={el.dataUrl} alt="Canvas formula element" className="w-full h-full object-contain pointer-events-none" />
                                  : null
                            )}
                            {el.type === 'table' && el.dataUrl && (
                              <img src={el.dataUrl} alt="Canvas table element" className="w-full h-full object-contain pointer-events-none" />
                            )}

                            {/* Drag Handle (top/center bar) */}
                            <div
                              className="absolute -top-1 left-4 right-4 h-2 bg-transparent cursor-move group-hover:bg-primary/20 rounded transition-colors touch-none"
                              onMouseDown={(e) => handleDragStart(e, el)}
                              onTouchStart={(e) => handleDragStart(e, el)}
                              title="Drag Element"
                            />

                            {/* Resize Handle (bottom right corner) */}
                            <div
                              className="absolute right-0 bottom-0 w-5 h-5 bg-link border border-white cursor-se-resize rounded-full opacity-0 group-hover:opacity-100 transition-opacity touch-none"
                              onMouseDown={(e) => handleResizeStart(e, el)}
                              onTouchStart={(e) => handleResizeStart(e, el)}
                              title="Resize Element"
                            />

                            {/* Delete Handle (top right corner) */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setCanvasElements(prev => prev.filter(item => item.id !== el.id));
                                setSelectedElementId(null);
                              }}
                              className="absolute -top-2.5 -right-2.5 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition-opacity shadow cursor-pointer font-bold"
                              title="Delete Element"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ))
                      }

                      {isDrawingMode && renderSketchLayer(false)}
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-mute font-mono text-xs">
                    <span>{t.clickGeneratePrompt}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Action Trigger Buttons & Page Indicators */}
          <div className="flex flex-col items-center gap-3 mt-4 w-full px-8">

            {/* Generate Image Button */}
            <div className="flex gap-2 w-full max-w-[480px]">
              <button
                onClick={() => {
                  setEditMode('preview');
                  triggerRender();
                  showToast('Realism rendering triggered!');
                }}
                className="btn-primary w-full py-2.5 rounded-full font-mono text-xs font-bold uppercase tracking-wider cursor-pointer shadow flex items-center justify-center gap-1.5"
              >
                <Sparkles size={13} />
                <span>{t.generateRealisticImage}</span>
              </button>
            </div>

            {/* Pagination Controls */}
            {pages.length > 1 && (
              <div className="flex items-center space-x-4 text-xs font-mono bg-canvas border border-hairline px-4 py-1.5 rounded-full shadow-sm mt-1">
                <button
                  disabled={previewPageIdx === 0}
                  onClick={() => setPreviewPageIdx(p => Math.max(0, p - 1))}
                  className="font-semibold disabled:opacity-30 cursor-pointer text-primary inline-flex items-center gap-1"
                  title="Previous Page"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>{t.prevPage}</span>
                </button>
                <span className="text-body font-medium select-none">
                  {t.pageOf.replace('{0}', String(previewPageIdx + 1)).replace('{1}', String(pages.length))}
                </span>
                <button
                  disabled={previewPageIdx >= pages.length - 1}
                  onClick={() => setPreviewPageIdx(p => Math.min(pages.length - 1, p + 1))}
                  className="font-semibold disabled:opacity-30 cursor-pointer text-primary inline-flex items-center gap-1"
                  title="Next Page"
                >
                  <span>{t.nextPage}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Advanced Customization Sidebar (35%) */}
        <div className="w-full lg:w-[35%] flex flex-col border border-hairline bg-canvas rounded-lg p-5 shadow-sm min-h-[500px]">

          {/* Sidebar tabs */}
          <div className="grid grid-cols-4 gap-1 bg-canvas-soft-2 p-1 rounded-md text-[10px] font-mono mb-4 text-center">
            <button
              onClick={() => setActivePanel('fonts')}
              className={`py-1.5 rounded transition-all cursor-pointer ${activePanel === 'fonts' ? 'bg-canvas text-primary font-semibold shadow-sm' : 'text-mute hover:text-body'}`}
            >
              {t.tabLayout}
            </button>
            <button
              onClick={() => setActivePanel('realism')}
              className={`py-1.5 rounded transition-all cursor-pointer ${activePanel === 'realism' ? 'bg-canvas text-primary font-semibold shadow-sm' : 'text-mute hover:text-body'}`}
            >
              {t.tabRealism}
            </button>
            <button
              onClick={() => setActivePanel('header')}
              className={`py-1.5 rounded transition-all cursor-pointer ${activePanel === 'header' ? 'bg-canvas text-primary font-semibold shadow-sm' : 'text-mute hover:text-body'}`}
            >
              {t.tabHeaders}
            </button>
            <button
              onClick={() => setActivePanel('paper')}
              className={`py-1.5 rounded transition-all cursor-pointer ${activePanel === 'paper' ? 'bg-canvas text-primary font-semibold shadow-sm' : 'text-mute hover:text-body'}`}
            >
              {t.tabPresets}
            </button>
          </div>

          {/* Active Sidebar Panels */}
          <div className="flex-grow overflow-y-auto space-y-6 text-xs text-body">

            {/* Panel: Layout & Margins */}
            {activePanel === 'fonts' && (
              <div className="space-y-4">
                <h3 className="font-mono font-bold uppercase text-primary border-b border-hairline pb-1 text-[10px]">{t.spacingOptions}</h3>

                <div className="grid grid-cols-2 gap-3 font-mono">
                  <div>
                    <div className="flex justify-between">
                      <span>{t.wordSpacing}</span>
                      <span>{wordSpacing}px</span>
                    </div>
                    <input
                      type="range"
                      min="-5"
                      max="15"
                      value={wordSpacing}
                      onChange={(e) => setWordSpacing(parseInt(e.target.value))}
                      aria-label={`${t.wordSpacing || 'Word Spacing'}: ${wordSpacing}px`}
                      className="w-full accent-primary h-1 bg-hairline rounded-lg mt-1"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <span>{t.letterSpacing}</span>
                      <span>{letterSpacing}px</span>
                    </div>
                    <input
                      type="range"
                      min="-5"
                      max="10"
                      value={letterSpacing}
                      onChange={(e) => setLetterSpacing(parseInt(e.target.value))}
                      aria-label={`${t.letterSpacing || 'Letter Spacing'}: ${letterSpacing}px`}
                      className="w-full accent-primary h-1 bg-hairline rounded-lg mt-1"
                    />
                  </div>
                </div>

                <div className="space-y-2 font-mono">
                  <div className="flex justify-between">
                    <span>{t.lineHeight}</span>
                    <span>{lineHeight}x</span>
                  </div>
                  <input
                    type="range"
                    min="1.0"
                    max="2.5"
                    step="0.05"
                    value={lineHeight}
                    onChange={(e) => setLineHeight(parseFloat(e.target.value))}
                    aria-label={`${t.lineHeight || 'Line Height'}: ${lineHeight}x`}
                    className="w-full accent-primary h-1 bg-hairline rounded-lg mt-1"
                  />
                </div>

                <div className="space-y-2 font-mono">
                  <div className="flex justify-between">
                    <span>{t.ruleGridSize}</span>
                    <span>{gridSize}px</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="60"
                    value={gridSize}
                    onChange={(e) => setGridSize(parseInt(e.target.value))}
                    aria-label={`${t.ruleGridSize || 'Rule Grid Size'}: ${gridSize}px`}
                    className="w-full accent-primary h-1 bg-hairline rounded-lg mt-1"
                  />
                </div>

                <div className="space-y-2 font-mono">
                  <div className="flex justify-between">
                    <span>{t.verticalPosition}</span>
                    <span>{baselineOffset}px</span>
                  </div>
                  <input
                    type="range"
                    min="-20"
                    max="20"
                    step="1"
                    value={baselineOffset}
                    onChange={(e) => setBaselineOffset(parseInt(e.target.value))}
                    aria-label={`${t.verticalPosition || 'Vertical Position'}: ${baselineOffset}px`}
                    className="w-full accent-primary h-1 bg-hairline rounded-lg mt-1"
                  />
                </div>

                <div className="space-y-2 font-mono">
                  <span>{t.textAlignment}</span>
                  <div className="grid grid-cols-3 gap-1 bg-canvas-soft-2 p-0.5 rounded text-[10px] mt-1">
                    {['left', 'center', 'right'].map(align => (
                      <button
                        key={align}
                        onClick={() => setAlignment(align)}
                        className={`py-1 rounded capitalize cursor-pointer ${alignment === align ? 'bg-canvas text-primary font-semibold shadow-sm' : 'text-mute hover:text-body'}`}
                      >
                        {align}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-hairline pt-3 space-y-2 font-mono">
                  <span className="block font-bold text-primary text-[10px] uppercase">{t.customFontUploadTitle}</span>
                  <p className="text-[10px] text-mute leading-normal">{t.customFontUploadDesc}</p>
                  <input
                    type="file"
                    accept=".ttf,.otf,.woff,.woff2"
                    onChange={handleFontUpload}
                    aria-label={t.customFontUploadTitle || 'Upload custom handwriting font'}
                    className="text-[10px] file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-[9px] file:font-mono file:bg-canvas-soft-2 file:text-body hover:file:bg-hairline w-full"
                  />
                  {customFonts.length > 0 && (
                    <div className="space-y-1.5 mt-2">
                      <span className="block text-[9px] uppercase text-mute">{t.uploadedCustomFonts}</span>
                      <div className="flex flex-wrap gap-1">
                        {customFonts.map(cf => (
                          <div key={cf.name} className="flex items-center bg-canvas-soft-2 text-[9px] px-2 py-0.5 rounded">
                            <span className="text-body font-medium truncate max-w-[100px]">{cf.family}</span>
                            <button
                              onClick={() => {
                                setCustomFonts(prev => prev.filter(item => item.name !== cf.name));
                                if (fontFamily === cf.name) {
                                  setFontFamily(FONTS[0].family);
                                }
                              }}
                              className="text-red-500 hover:text-red-700 ml-1.5 font-bold cursor-pointer p-0.5 rounded hover:bg-canvas"
                              title={t.deleteCustomFont}
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Panel: Realism Parameters */}
            {activePanel === 'realism' && (
              <div className="space-y-4">
                <h3 className="font-mono font-bold uppercase text-primary border-b border-hairline pb-1 text-[10px]">{t.realismJitters}</h3>

                <div className="space-y-3 font-mono">
                  <div>
                    <div className="flex justify-between">
                      <span>{t.overallMessiness}</span>
                      <span>{messiness}x</span>
                    </div>
                    <input
                      type="range"
                      min="0.0"
                      max="2.5"
                      step="0.1"
                      value={messiness}
                      onChange={(e) => setMessiness(parseFloat(e.target.value))}
                      aria-label={`${t.overallMessiness || 'Overall Messiness'}: ${messiness}x`}
                      className="w-full accent-primary h-1 bg-hairline rounded-lg mt-1"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <span>{t.baselineDrift}</span>
                      <span>{baselineDrift}px</span>
                    </div>
                    <input
                      type="range"
                      min="0.0"
                      max="3.0"
                      step="0.1"
                      value={baselineDrift}
                      onChange={(e) => setBaselineDrift(parseFloat(e.target.value))}
                      aria-label={`${t.baselineDrift || 'Baseline Drift'}: ${baselineDrift}px`}
                      className="w-full accent-primary h-1 bg-hairline rounded-lg mt-1"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <span>{t.characterJitter}</span>
                      <span>{vJitter}px</span>
                    </div>
                    <input
                      type="range"
                      min="0.0"
                      max="4.0"
                      step="0.1"
                      value={vJitter}
                      onChange={(e) => {
                        setVJitter(parseFloat(e.target.value));
                        setHJitter(parseFloat(e.target.value) / 2);
                      }}
                      aria-label={`${t.characterJitter || 'Character Jitter'}: ${vJitter}px`}
                      className="w-full accent-primary h-1 bg-hairline rounded-lg mt-1"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <span>{t.letterRotation}</span>
                      <span>{rotation}°</span>
                    </div>
                    <input
                      type="range"
                      min="0.0"
                      max="8.0"
                      step="0.2"
                      value={rotation}
                      onChange={(e) => setRotation(parseFloat(e.target.value))}
                      aria-label={`${t.letterRotation || 'Letter Rotation'}: ${rotation} degrees`}
                      className="w-full accent-primary h-1 bg-hairline rounded-lg mt-1"
                    />
                  </div>
                </div>

                <div className="border-t border-hairline pt-3 space-y-3">
                  <span className="font-mono font-bold uppercase text-[9px] text-mute">{t.texturesPenPresets}</span>
                  <div className="grid grid-cols-3 gap-1 font-mono text-[10px]">
                    {[
                      { type: 'ballpoint', label: t.ballpointPen },
                      { type: 'fountain', label: t.fountainPen },
                      { type: 'pencil', label: t.pencilGraphite }
                    ].map(({ type, label }) => (
                      <button
                        key={type}
                        onClick={() => setInkType(type)}
                        className={`py-1 rounded capitalize border border-hairline cursor-pointer ${inkType === type ? 'bg-primary text-on-primary border-primary font-semibold' : 'bg-canvas hover:bg-canvas-soft text-body'}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between font-mono mt-2">
                    <span>{t.smudgeOverlay}</span>
                    <input
                      type="checkbox"
                      checked={smudge}
                      onChange={(e) => setSmudge(e.target.checked)}
                      aria-label={t.smudgeOverlay || 'Smudge overlay effect'}
                      className="accent-primary w-4 h-4 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center justify-between font-mono">
                    <span>{t.consistencySeed}</span>
                    <button
                      onClick={() => setSeed(Math.floor(Math.random() * 100000))}
                      className="text-[10px] font-mono hover:underline text-link font-semibold cursor-pointer"
                    >
                      {seed} ({t.regenSeed})
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Panel: Margins, Headers & Footers */}
            {activePanel === 'header' && (
              <div className="space-y-4">
                <h3 className="font-mono font-bold uppercase text-primary border-b border-hairline pb-1 text-[10px]">{t.marginsAndHeaderSettings}</h3>

                {isAssignmentMode && (
                  <div className="space-y-3 border-b border-hairline pb-3">
                    <div className="flex items-center justify-between">
                      <span className="block font-bold text-primary text-[10px] uppercase">{t.assignmentCoverHeader}</span>
                      <input
                        type="checkbox"
                        checked={isAssignmentHeaderEnabled}
                        onChange={(e) => setIsAssignmentHeaderEnabled(e.target.checked)}
                        aria-label={t.assignmentCoverHeader || 'Assignment Cover Header'}
                        className="accent-primary w-4 h-4 cursor-pointer"
                      />
                    </div>
                    {isAssignmentHeaderEnabled && (
                      <div className="space-y-3 text-[10px] font-mono">
                        {assignmentFields.map((field, index) => (
                          <div key={field.id} className="p-2 border border-hairline bg-canvas-soft rounded space-y-2">
                            <div className="flex items-center justify-between gap-1">
                              <input
                                type="text"
                                value={field.label}
                                onChange={(e) => {
                                  const nextFields = [...assignmentFields];
                                  nextFields[index] = { ...field, label: e.target.value };
                                  setAssignmentFields(nextFields);
                                }}
                                placeholder="Field Label"
                                aria-label="Field Label"
                                className="font-bold bg-transparent border-b border-hairline focus:border-hairline-strong outline-none text-xs w-[60%] py-0.5 text-primary"
                              />
                              <div className="flex items-center gap-1">
                                <select
                                  value={field.alignment}
                                  onChange={(e) => {
                                    const nextFields = [...assignmentFields];
                                    nextFields[index] = { ...field, alignment: e.target.value as 'left' | 'right' };
                                    setAssignmentFields(nextFields);
                                  }}
                                  aria-label={`${field.label || 'Field'} alignment`}
                                  className="bg-canvas border border-hairline rounded text-[9px] py-0.5 px-1 cursor-pointer outline-none text-body"
                                >
                                  <option value="left">{t.left}</option>
                                  <option value="right">{t.right}</option>
                                </select>
                                <button
                                  onClick={() => {
                                    setAssignmentFields(assignmentFields.filter(f => f.id !== field.id));
                                  }}
                                  className="text-red-500 hover:text-red-600 font-bold p-1 text-xs cursor-pointer rounded hover:bg-canvas"
                                  title="Delete Field"
                                >
                                  <X size={12} />
                                </button>
                              </div>
                            </div>
                            <input
                              type="text"
                              value={field.value}
                              onChange={(e) => {
                                const nextFields = [...assignmentFields];
                                nextFields[index] = { ...field, value: e.target.value };
                                setAssignmentFields(nextFields);
                              }}
                              placeholder={`Enter ${field.label || 'value'}...`}
                              aria-label={`Enter ${field.label || 'value'}`}
                              className="input-field h-7 bg-canvas text-xs w-full"
                            />
                          </div>
                        ))}
                        <button
                          onClick={() => {
                            const newId = String(Date.now());
                            setAssignmentFields([
                              ...assignmentFields,
                              { id: newId, label: 'Custom Field', value: '', alignment: 'left' }
                            ]);
                          }}
                          className="btn-secondary h-7 text-[10px] w-full cursor-pointer flex items-center justify-center font-bold"
                        >
                          {t.addCustomField}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 font-mono text-[10px]">
                  <div>
                    <span>{t.marginTop}</span>
                    <input
                      type="number"
                      value={margins.top}
                      onChange={(e) => setMargins(m => ({ ...m, top: Math.max(0, parseInt(e.target.value) || 0) }))}
                      aria-label={t.marginTop || "Top Margin"}
                      className="input-field h-7 bg-canvas text-xs"
                    />
                  </div>
                  <div>
                    <span>{t.marginBottom}</span>
                    <input
                      type="number"
                      value={margins.bottom}
                      onChange={(e) => setMargins(m => ({ ...m, bottom: Math.max(0, parseInt(e.target.value) || 0) }))}
                      aria-label={t.marginBottom || "Bottom Margin"}
                      className="input-field h-7 bg-canvas text-xs"
                    />
                  </div>
                  <div>
                    <span>{t.marginLeft}</span>
                    <input
                      type="number"
                      value={margins.left}
                      onChange={(e) => setMargins(m => ({ ...m, left: Math.max(0, parseInt(e.target.value) || 0) }))}
                      aria-label={t.marginLeft || "Left Margin"}
                      className="input-field h-7 bg-canvas text-xs"
                    />
                  </div>
                  <div>
                    <span>{t.marginRight}</span>
                    <input
                      type="number"
                      value={margins.right}
                      onChange={(e) => setMargins(m => ({ ...m, right: Math.max(0, parseInt(e.target.value) || 0) }))}
                      aria-label={t.marginRight || "Right Margin"}
                      className="input-field h-7 bg-canvas text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 font-mono text-[10px] border-t border-hairline pt-3">
                  <div className="flex justify-between font-bold text-primary uppercase">
                    <span>{t.leftMarginPadding}</span>
                    <span>{lineMarginPadding}px</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={lineMarginPadding}
                    onChange={(e) => setLineMarginPadding(parseInt(e.target.value) || 0)}
                    aria-label={`${t.leftMarginPadding || "Left margin padding"}: ${lineMarginPadding}px`}
                    className="w-full accent-primary bg-hairline h-1 rounded-lg cursor-pointer"
                  />
                  <span className="text-[9px] text-mute">{t.leftMarginPaddingDesc}</span>
                </div>

                <div className="space-y-3 border-t border-hairline pt-3 font-mono">
                  <span className="block font-bold text-primary text-[10px] uppercase">{t.pageHeader}</span>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <span className="text-[9px] text-mute">{t.left}</span>
                      <input
                        type="text"
                        value={headerLeft}
                        onChange={(e) => setHeaderLeft(e.target.value)}
                        placeholder="Name: ____"
                        aria-label="Header Left text"
                        className="input-field h-8 bg-canvas text-xs mt-0.5"
                      />
                    </div>
                    <div>
                      <span className="text-[9px] text-mute">{t.center}</span>
                      <input
                        type="text"
                        value={headerCenter}
                        onChange={(e) => setHeaderCenter(e.target.value)}
                        placeholder="Title"
                        aria-label="Header Center text"
                        className="input-field h-8 bg-canvas text-xs mt-0.5"
                      />
                    </div>
                    <div>
                      <span className="text-[9px] text-mute">{t.right}</span>
                      <input
                        type="text"
                        value={headerRight}
                        onChange={(e) => setHeaderRight(e.target.value)}
                        placeholder="Date: ____"
                        aria-label="Header Right text"
                        className="input-field h-8 bg-canvas text-xs mt-0.5"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-1 text-[10px]">
                    <span className="text-mute">{t.sameHeaderAllPages}</span>
                    <input
                      type="checkbox"
                      checked={sameHeaderAllPages}
                      onChange={(e) => setSameHeaderAllPages(e.target.checked)}
                      aria-label={t.sameHeaderAllPages || "Same header on all pages"}
                      className="accent-primary w-4 h-4 cursor-pointer"
                    />
                  </div>

                  <span className="block font-bold text-primary text-[10px] uppercase pt-2 border-t border-hairline/50">{t.pageFooter}</span>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <span className="text-[9px] text-mute">{t.left}</span>
                      <input
                        type="text"
                        value={footerLeft}
                        onChange={(e) => setFooterLeft(e.target.value)}
                        placeholder=""
                        aria-label="Footer Left text"
                        className="input-field h-8 bg-canvas text-xs mt-0.5"
                      />
                    </div>
                    <div>
                      <span className="text-[9px] text-mute">{t.center}</span>
                      <input
                        type="text"
                        value={footerCenter}
                        onChange={(e) => setFooterCenter(e.target.value)}
                        placeholder=""
                        aria-label="Footer Center text"
                        className="input-field h-8 bg-canvas text-xs mt-0.5"
                      />
                    </div>
                    <div>
                      <span className="text-[9px] text-mute">{t.right}</span>
                      <input
                        type="text"
                        value={footerRight}
                        onChange={(e) => setFooterRight(e.target.value)}
                        placeholder="Page {page}"
                        aria-label="Footer Right text"
                        className="input-field h-8 bg-canvas text-xs mt-0.5"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Panel: Presets & Layout loading */}
            {activePanel === 'paper' && (
              <div className="space-y-4">
                <h3 className="font-mono font-bold uppercase text-primary border-b border-hairline pb-1 text-[10px]">{t.presetsAndPageBackgrounds}</h3>

                {paperStyle === 'custom' && (
                  <div className="border border-dashed border-hairline rounded-lg p-3 bg-canvas-soft-2/50 text-center space-y-2">
                    {customBgName ? (
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-mono text-body truncate">{customBgName}</p>
                        <button
                          onClick={() => { setCustomBgBitmap(null); if (customBgUrl) URL.revokeObjectURL(customBgUrl); setCustomBgUrl(''); setPaperStyle('plain'); }}
                          className="text-[10px] font-mono text-red-500 hover:underline flex items-center justify-center mx-auto"
                        >
                          {t.clearBgImage}
                        </button>
                      </div>
                    ) : (
                      <div>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleBgUpload}
                          aria-label="Upload custom background image"
                          className="text-[10px] font-mono w-full"
                        />
                      </div>
                    )}
                  </div>
                )}
                {paperStyle !== 'custom' && (
                  <div className="border border-hairline p-3 rounded bg-canvas-soft font-mono text-[10px]">
                    <span>{t.uploadCustomRuledScan}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBgUpload}
                      aria-label="Upload custom ruled paper scan"
                      className="mt-2 text-[10px] w-full"
                    />
                  </div>
                )}

                <div className="border-t border-hairline pt-3 space-y-2 font-mono">
                  <span className="block font-bold text-primary text-[10px] uppercase">{t.loadPresetStyles}</span>
                  <div className="flex flex-wrap gap-1 max-h-[85px] overflow-y-auto">
                    {Object.keys(presets).map(name => (
                      <div key={name} className="group flex items-center bg-canvas-soft-2 text-[9px] font-mono px-2 py-0.5 rounded">
                        <button
                          onClick={() => applyPreset(presets[name])}
                          className="hover:text-primary mr-1 text-body font-medium cursor-pointer"
                        >
                          {name}
                        </button>
                        {!DEFAULT_PRESETS[name] && (
                          <button
                            onClick={() => deletePreset(name)}
                            className="text-red-500 hover:text-red-700 ml-1 font-bold cursor-pointer p-0.5 rounded hover:bg-canvas"
                            title={t.deletePreset}
                          >
                            <X size={11} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-1 mt-2">
                    <input
                      type="text"
                      value={newPresetName}
                      onChange={(e) => setNewPresetName(e.target.value)}
                      placeholder={t.presetNamePlaceholder}
                      aria-label={t.presetNamePlaceholder || "Preset Name"}
                      className="input-field h-7 text-xs bg-canvas"
                    />
                    <button
                      onClick={savePreset}
                      disabled={!newPresetName.trim()}
                      className="p-1 border border-hairline bg-canvas hover:bg-canvas-soft text-body rounded disabled:opacity-40 cursor-pointer flex items-center justify-center shrink-0 w-7 h-7"
                      title={t.saveLayoutTooltip}
                    >
                      <Save size={12} />
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* Exporter Block (Always anchored at the bottom of the sidebar) */}
          <div className="border-t border-hairline pt-4 space-y-3 mt-4">
            <h4 className="text-[10px] font-mono font-bold uppercase text-primary flex items-center">
              <Download size={12} className="mr-1.5" />
              <span>{t.exportDocOptions}</span>
            </h4>
            <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
              <div>
                <span>{t.dpiQuality}</span>
                <select
                  value={exportDpi}
                  onChange={(e) => setExportDpi(e.target.value)}
                  aria-label={t.dpiQuality || "Export DPI Quality"}
                  className="input-field h-7 text-xs bg-canvas mt-1 outline-none"
                >
                  <option value="1.0">{t.dpiScreen}</option>
                  <option value="2.0">{t.dpiMedium}</option>
                  <option value="3.0">{t.dpiPrint}</option>
                </select>
              </div>
              <div>
                <span>{t.exportPaperSize}</span>
                <select
                  value={exportPaper}
                  onChange={(e) => setExportPaper(e.target.value as any)}
                  aria-label={t.exportPaperSize || "Export Paper Size"}
                  className="input-field h-7 text-xs bg-canvas mt-1 outline-none"
                >
                  <option value="a4">{t.pageA4}</option>
                  <option value="letter">{t.pageLetter}</option>
                  <option value="legal">{t.pageLegal}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-3">
              <button
                disabled={pagesBuffers.length === 0 || exporting || rendering}
                onClick={handleDownloadImages}
                onMouseEnter={() => import('../../lib/exporter')}
                onFocus={() => import('../../lib/exporter')}
                className="btn-secondary text-[11px] w-full py-1.5 cursor-pointer font-mono font-bold disabled:opacity-30 flex items-center justify-center"
              >
                {t.zipPngs}
              </button>
              <button
                disabled={pagesBuffers.length === 0 || exporting || rendering}
                onClick={handleDownloadPdf}
                onMouseEnter={() => import('../../lib/exporter')}
                onFocus={() => import('../../lib/exporter')}
                className="btn-primary text-[11px] w-full py-1.5 cursor-pointer font-mono font-bold disabled:opacity-30 flex items-center justify-center"
              >
                {t.pdfDoc}
              </button>
            </div>
          </div>

        </div>

      </div>

      {/* LaTeX Formula Modal */}
      {isFormulaModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-canvas border border-hairline-strong rounded-xl shadow-2xl max-w-md w-full p-5 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-hairline pb-2">
              <h3 className="font-mono font-bold text-primary text-xs uppercase flex items-center gap-1.5">
                <Sigma size={14} />
                <span>{t.latexModalTitle}</span>
              </h3>
              <button
                onClick={() => setIsFormulaModalOpen(false)}
                className="text-mute hover:text-primary p-1 rounded-full hover:bg-canvas-soft transition-colors cursor-pointer"
                title={t.close}
              >
                <X size={14} />
              </button>
            </div>
            
            <div className="space-y-3 font-mono text-xs text-body">
              <div className="space-y-1">
                <span>{t.latexCodeLabel}</span>
                <textarea
                  value={latexInput}
                  onChange={(e) => setLatexInput(e.target.value)}
                  placeholder="\int_0^\infty e^{-x^2} dx = \frac{\sqrt{\pi}}{2}"
                  className="w-full h-20 border border-hairline bg-canvas p-2 rounded text-xs outline-none focus:border-hairline-strong resize-none"
                />
              </div>

              <div className="space-y-1">
                <span>{t.livePreviewLabel}</span>
                <div 
                  ref={formulaPreviewRef}
                  className="border border-hairline bg-canvas-soft rounded p-3 min-h-[60px] flex items-center justify-center overflow-x-auto text-primary"
                  style={{ color: inkColor }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-hairline">
              <button
                type="button"
                onClick={() => setIsFormulaModalOpen(false)}
                className="btn-secondary py-1 text-xs px-3 h-8 cursor-pointer font-bold font-mono"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!latexInput.trim()) {
                    showToast('Please enter a LaTeX expression', true);
                    return;
                  }
                  insertTextAtCursor(` ${latexToInlineText(latexInput)} `);
                  setIsFormulaModalOpen(false);
                  showToast('Formula inserted as editable text.');
                }}
                className="btn-secondary py-1 text-xs px-2.5 h-8 cursor-pointer font-medium font-mono text-[11px]"
                title="Insert as inline text into the editor"
              >
                {t.insertAsText}
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!latexInput.trim()) {
                    showToast('Please enter a LaTeX expression', true);
                    return;
                  }
                  setIsFormulaModalOpen(false);
                  showToast('Rendering math formula...');
                  const dataUrl = await renderLatexToDataUrl(latexInput, inkColor);
                  const newEl: CanvasElement = {
                    id: String(Date.now()),
                    type: 'formula',
                    pageIndex: previewPageIdx,
                    x: 20,
                    y: 35,
                    width: 45,
                    height: 18,
                    latexSrc: latexInput,
                    dataUrl: dataUrl || undefined
                  };
                  setCanvasElements(prev => [...prev, newEl]);
                  showToast('Math formula inserted on sheet!');
                }}
                className="btn-primary py-1 text-xs px-3 h-8 cursor-pointer font-bold font-mono"
              >
                {t.insertOnSheet}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table Builder Modal */}
      {isTableModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-canvas border border-hairline-strong rounded-xl shadow-2xl max-w-lg w-full p-5 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-hairline pb-2">
              <h3 className="font-mono font-bold text-primary text-xs uppercase flex items-center gap-1.5">
                <Table2 size={14} />
                <span>{t.tableModalTitle}</span>
              </h3>
              <button
                onClick={() => setIsTableModalOpen(false)}
                className="text-mute hover:text-primary p-1 rounded-full hover:bg-canvas-soft transition-colors cursor-pointer"
                title={t.close}
              >
                <X size={14} />
              </button>
            </div>

            <div className="space-y-3 font-mono text-xs text-body">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span>{t.tableRows}</span>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={tableRowsInput}
                    onChange={(e) => {
                      const val = Math.max(1, parseInt(e.target.value) || 1);
                      setTableRowsInput(val);
                      const newCells = Array(val).fill(null).map((_, rIdx) =>
                        Array(tableColsInput).fill(null).map((_, cIdx) =>
                          (tableCells[rIdx]?.[cIdx] || '')
                        )
                      );
                      setTableCells(newCells);
                    }}
                    aria-label={t.tableRows || "Table Rows count"}
                    className="input-field h-8 bg-canvas text-xs"
                  />
                </div>
                <div>
                  <span>{t.tableCols}</span>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={tableColsInput}
                    onChange={(e) => {
                      const val = Math.max(1, parseInt(e.target.value) || 1);
                      setTableColsInput(val);
                      const newCells = Array(tableRowsInput).fill(null).map((_, rIdx) =>
                        Array(val).fill(null).map((_, cIdx) =>
                          (tableCells[rIdx]?.[cIdx] || '')
                        )
                      );
                      setTableCells(newCells);
                    }}
                    aria-label={t.tableCols || "Table Columns count"}
                    className="input-field h-8 bg-canvas text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <span>{t.cellContentLabel}</span>
                <div className="max-h-[140px] overflow-y-auto border border-hairline rounded p-2 space-y-1 bg-canvas-soft-2/50">
                  {tableCells.map((row, rIdx) => (
                    <div key={rIdx} className="flex gap-1">
                      {row.map((cell, cIdx) => (
                        <input
                          key={cIdx}
                          type="text"
                          value={cell}
                          onChange={(e) => {
                            const newCells = [...tableCells];
                            newCells[rIdx] = [...newCells[rIdx]];
                            newCells[rIdx][cIdx] = e.target.value;
                            setTableCells(newCells);
                          }}
                          placeholder={`R${rIdx + 1}C${cIdx + 1}`}
                          aria-label={`Table cell Row ${rIdx + 1} Column ${cIdx + 1}`}
                          className="w-full border border-hairline bg-canvas p-1 rounded font-mono text-[9px] outline-none focus:border-hairline-strong text-primary"
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <span>{t.livePreviewLabel}</span>
                <div className="border border-hairline bg-canvas-soft rounded p-3 min-h-[100px] flex items-center justify-center overflow-auto bg-white">
                  {tablePreviewUrl ? (
                    <img 
                      src={tablePreviewUrl} 
                      alt="Wobbly Table Preview" 
                      className="max-h-[160px] object-contain border border-dashed border-hairline"
                    />
                  ) : (
                    <span className="text-mute">Generating preview...</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-hairline">
              <button
                onClick={() => setIsTableModalOpen(false)}
                className="btn-secondary py-1 text-xs px-3 h-8 cursor-pointer font-bold font-mono"
              >
                {t.cancel}
              </button>
              <button
                onClick={async () => {
                  showToast('Generating hand-drawn table...');
                  setIsTableModalOpen(false);
                  const url = await drawTableToDataUrl(tableCells, fontFamily, inkColor);
                  if (url) {
                    const newElement: CanvasElement = {
                      id: String(Date.now()),
                      type: 'table',
                      pageIndex: previewPageIdx,
                      x: 15,
                      y: 40,
                      width: 50,
                      height: 25,
                      dataUrl: url
                    };
                    setCanvasElements(prev => [...prev, newElement]);
                    showToast('Grid Table inserted!');
                  }
                }}
                className="btn-primary py-1 text-xs px-3 h-8 cursor-pointer font-bold font-mono"
              >
                {t.insertTable}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
