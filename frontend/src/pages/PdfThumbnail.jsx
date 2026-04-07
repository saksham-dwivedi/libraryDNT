import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { BookOpen } from 'lucide-react';

// Point pdfjs to its CDN worker so Vite doesn't need to bundle it
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

/**
 * PdfThumbnail
 * Renders the first page of a PDF URL as a canvas image.
 *
 * Props:
 *  pdfUrl  - full URL to the PDF file
 *  height  - CSS height string for the container (default "160px")
 */
export default function PdfThumbnail({ pdfUrl, height = '160px' }) {
  const canvasRef = useRef(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!pdfUrl) return;

    let cancelled = false;

    const render = async () => {
      try {
        setLoading(true);
        setError(false);

        const loadingTask = pdfjsLib.getDocument(pdfUrl);
        const pdf = await loadingTask.promise;
        if (cancelled) return;

        const page = await pdf.getPage(1);
        if (cancelled) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const containerWidth = canvas.parentElement?.clientWidth || 200;

        const viewport = page.getViewport({ scale: 1 });
        const scale = containerWidth / viewport.width;
        const scaledViewport = page.getViewport({ scale });

        canvas.width = scaledViewport.width;
        canvas.height = scaledViewport.height;

        await page.render({ canvasContext: ctx, viewport: scaledViewport }).promise;
        if (!cancelled) setLoading(false);
      } catch (e) {
        if (!cancelled) {
          setError(true);
          setLoading(false);
        }
      }
    };

    render();

    return () => {
      cancelled = true;
    };
  }, [pdfUrl]);

  if (!pdfUrl) {
    return (
      <div
        style={{ height }}
        className="w-full bg-gray-100 dark:bg-gray-700 rounded-xl flex items-center justify-center"
      >
        <BookOpen className="h-12 w-12 text-gray-300 dark:text-gray-500" />
      </div>
    );
  }

  return (
    <div
      style={{ height, overflow: 'hidden' }}
      className="w-full bg-gray-100 dark:bg-gray-700 rounded-xl relative"
    >
      {loading && !error && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="animate-spin h-6 w-6 border-2 border-blue-500 border-t-transparent rounded-full" />
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center">
          <BookOpen className="h-12 w-12 text-gray-300 dark:text-gray-500" />
        </div>
      )}
      <canvas
        ref={canvasRef}
        className="w-full h-full object-cover rounded-xl"
        style={{ display: loading || error ? 'none' : 'block' }}
      />
    </div>
  );
}
