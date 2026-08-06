import { useState, useEffect } from 'react';
import { X, Download, ExternalLink, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { documentsApi } from '@/services';
import { getErrorMessage } from '@/utils';
import { cn } from '@/utils';

interface PdfViewerProps {
  documentId: string;
  documentTitle: string;
  onClose: () => void;
}

export function PdfViewer({ documentId, documentTitle, onClose }: PdfViewerProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(100);

  useEffect(() => {
    setLoading(true);
    setError(null);

    documentsApi
      .getPresignedUrl(documentId)
      .then((res) => {
        setUrl(res.data.data.url);
        setLoading(false);
      })
      .catch((err) => {
        setError(getErrorMessage(err));
        setLoading(false);
      });
  }, [documentId]);

  const zoomIn  = () => setZoom((z) => Math.min(z + 25, 200));
  const zoomOut = () => setZoom((z) => Math.max(z - 25, 50));

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-surface-950/95 backdrop-blur-sm">
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-4 py-3 bg-surface-900 border-b border-surface-800 flex-shrink-0">
        <button
          onClick={onClose}
          className="p-2 rounded-lg hover:bg-surface-800 text-surface-400 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <span className="text-sm font-medium text-surface-200 flex-1 truncate">
          {documentTitle}
        </span>

        {/* Zoom controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={zoomOut}
            disabled={zoom <= 50}
            className="p-2 rounded-lg hover:bg-surface-800 text-surface-400 hover:text-white disabled:opacity-30 transition-colors"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono text-surface-400 w-12 text-center">{zoom}%</span>
          <button
            onClick={zoomIn}
            disabled={zoom >= 200}
            className="p-2 rounded-lg hover:bg-surface-800 text-surface-400 hover:text-white disabled:opacity-30 transition-colors"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>

        {url && (
          <>
            <a
              href={url}
              download={documentTitle}
              className="p-2 rounded-lg hover:bg-surface-800 text-surface-400 hover:text-white transition-colors"
              title="Download PDF"
            >
              <Download className="w-4 h-4" />
            </a>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-lg hover:bg-surface-800 text-surface-400 hover:text-white transition-colors"
              title="Open in new tab"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          </>
        )}
      </div>

      {/* PDF content */}
      <div className="flex-1 overflow-auto flex items-start justify-center p-6 bg-surface-950">
        {loading && (
          <div className="flex flex-col items-center justify-center h-full gap-4 text-surface-400">
            <Loader2 className="w-8 h-8 animate-spin text-brand-400" />
            <p className="text-sm">Loading PDF…</p>
          </div>
        )}

        {error && (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
            <p className="text-sm font-medium text-red-400">Failed to load PDF</p>
            <p className="text-xs text-surface-500">{error}</p>
            <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
          </div>
        )}

        {url && !loading && (
          <div
            className="rounded-lg overflow-hidden shadow-2xl transition-all duration-200"
            style={{ width: `${zoom}%`, minWidth: '300px', maxWidth: '100%' }}
          >
            {/* Native browser PDF renderer via iframe */}
            <iframe
              src={`${url}#toolbar=1&navpanes=0&scrollbar=1`}
              title={documentTitle}
              className="w-full border-0"
              style={{ height: 'calc(100vh - 140px)', minHeight: '400px' }}
              allow="fullscreen"
            />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Lightweight trigger button that opens the PdfViewer.
 */
interface PdfViewerButtonProps {
  documentId: string;
  documentTitle: string;
  className?: string;
}

export function PdfViewerButton({ documentId, documentTitle, className }: PdfViewerButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={cn('btn-ghost text-xs', className)}
      >
        <ExternalLink className="w-3.5 h-3.5" />
        View PDF
      </button>

      {open && (
        <PdfViewer
          documentId={documentId}
          documentTitle={documentTitle}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
