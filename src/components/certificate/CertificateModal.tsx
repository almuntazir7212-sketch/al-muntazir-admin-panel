'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  X,
  Download,
  Printer,
  Copy,
  Check,
  Award,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { Certificate } from '@/types';
import { generateFlatCertificateImage } from '@/lib/certificate-generator';

interface ModalProps {
  certificate: Certificate | null;
  onClose: () => void;
}

export const CertificateModal: React.FC<ModalProps> = ({ certificate, onClose }) => {
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!certificate) {
      setImageDataUrl(null);
      return;
    }

    const renderImage = async () => {
      setGenerating(true);
      setError(null);
      try {
        const verifyBase =
          process.env.NEXT_PUBLIC_VERIFY_BASE_URL || 'https://almuntazirttc.com/verify';
        const url = await generateFlatCertificateImage(certificate, verifyBase);
        setImageDataUrl(url);
      } catch (err) {
        console.error('Error generating flat certificate image:', err);
        setError('Failed to render certificate image. Please try again.');
      } finally {
        setGenerating(false);
      }
    };

    renderImage();
  }, [certificate]);

  if (!certificate) return null;

  const verifyUrl = `https://almuntazirttc.com/verify/${certificate.certificate_id}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(verifyUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownload = (format: 'png' | 'jpeg') => {
    if (!imageDataUrl) return;
    const a = document.createElement('a');
    a.href = imageDataUrl;
    a.download = `${certificate.certificate_id}-${certificate.student_name.replace(/\s+/g, '_')}.${format === 'png' ? 'png' : 'jpg'}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handlePrint = () => {
    if (!imageDataUrl) return;
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`
      <html>
        <head>
          <title>Print Certificate - ${certificate.certificate_id}</title>
          <style>
            @page { size: A4 landscape; margin: 0; }
            body { margin: 0; display: flex; align-items: center; justify-content: center; height: 100vh; background: #fff; }
            img { width: 100vw; height: 100vh; object-fit: contain; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <img src="${imageDataUrl}" />
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-5xl w-full shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[95vh] animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-navy-900 px-6 py-4 text-white flex items-center justify-between border-b border-gold-500/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gold-500/20 text-gold-400 flex items-center justify-center border border-gold-500/40">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-heading font-black text-base sm:text-lg text-white">
                  {certificate.certificate_id}
                </h3>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    certificate.status === 'active'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-red-500/20 text-red-300 border border-red-500/40'
                  }`}
                >
                  {certificate.status === 'active' ? 'VERIFIED ACTIVE' : 'REVOKED'}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                {certificate.student_name} • {certificate.course_name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Certificate Viewport (Flat On-Demand Image) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-900/10 flex items-center justify-center min-h-[350px]">
          {generating ? (
            <div className="text-center py-12">
              <div className="w-10 h-10 border-4 border-navy-900 border-t-gold-500 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm font-semibold text-navy-900">
                Generating On-Demand Flat Certificate Image...
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Applying V13 double borders, QR code, logo watermark, stamps & signatures
              </p>
            </div>
          ) : error ? (
            <div className="text-center py-8 text-red-600">
              <AlertTriangle className="w-10 h-10 mx-auto mb-2 text-red-500" />
              <p className="font-semibold text-sm">{error}</p>
            </div>
          ) : imageDataUrl ? (
            <div className="w-full max-w-4xl rounded-xl shadow-2xl overflow-hidden border border-slate-300 bg-white">
              <img
                src={imageDataUrl}
                alt={`Certificate ${certificate.certificate_id}`}
                className="w-full h-auto object-contain select-none"
              />
            </div>
          ) : null}
        </div>

        {/* Bottom Actions Bar */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold shadow-sm transition-all"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700 font-bold">Link Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                  <span>Copy QR Link</span>
                </>
              )}
            </button>

            <a
              href={verifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold shadow-sm transition-all"
            >
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              <span>Open Public Verify</span>
            </a>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              disabled={!imageDataUrl || generating}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-navy-900 bg-navy-900 text-white hover:bg-navy-800 text-xs font-bold shadow transition-all disabled:opacity-50"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print (A4)</span>
            </button>

            <button
              onClick={() => handleDownload('png')}
              disabled={!imageDataUrl || generating}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-gold-400 to-gold-600 hover:from-gold-500 hover:to-gold-700 text-navy-950 text-xs font-bold shadow-md shadow-gold-500/20 transition-all disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Flat PNG</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
