'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { CloseIcon, DownloadIcon } from './ui/icons';

/**
 * The QR renderer is fetched only when someone opens this dialog, so the public
 * pages never pay for it up front.
 */
const QRCode = dynamic(() => import('antd/es/qr-code'), {
  ssr: false,
  loading: () => <div className="qr__placeholder" aria-hidden="true" />,
});

/** Native `<dialog>`: focus trapping, Escape to close and the backdrop come from the browser. */
export function QrDialog({ url, onClose }: { url: string | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (url && !dialog.open) dialog.showModal();
    if (!url && dialog.open) dialog.close();
    setError(null);
  }, [url]);

  const download = () => {
    const canvas = ref.current?.querySelector<HTMLCanvasElement>('canvas');
    if (!canvas || !url) {
      setError('The QR code is still rendering. Try again in a moment.');
      return;
    }
    const anchor = document.createElement('a');
    anchor.download = `shorty-${url.split('/').pop() ?? 'qr'}.png`;
    anchor.href = canvas.toDataURL('image/png');
    anchor.click();
    void api.trackQr(url);
  };

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="qr-title"
      onClose={onClose}
      // A click on the backdrop lands on the <dialog> element itself.
      onClick={(event) => event.target === ref.current && onClose()}
    >
      <div className="dialog__head">
        <h2 id="qr-title" className="dialog__title">
          QR code
        </h2>
        <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </button>
      </div>

      {url && (
        <>
          <div className="qr">
            {/* Black on white regardless of theme: scanners need the contrast. */}
            <QRCode value={url} size={208} errorLevel="M" color="#000000" bgColor="#ffffff" bordered={false} />
          </div>
          <p className="dialog__url mono">{url.replace(/^https?:\/\//, '')}</p>
          {error && (
            <p className="field__error" role="alert">
              {error}
            </p>
          )}
          <button type="button" className="btn btn--primary btn--block" onClick={download}>
            <DownloadIcon /> Download PNG
          </button>
        </>
      )}
    </dialog>
  );
}
