import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex items-center justify-center gap-2 rounded-lg border border-[#f5a623]/45 bg-[#1c242b] text-[#f5c76b] hover:bg-[#24303a] active:scale-[0.98] transition whitespace-nowrap shrink-0 min-h-[44px] ${
          compact ? 'px-3 py-2 text-xs font-medium' : 'w-full px-4 py-2.5 text-sm font-semibold'
        }`}
      >
        <Download className="h-4 w-4" />
        <span>Uygulama Olarak Yükle</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#1c242b] text-[#d5dee6] hover:bg-[#24303a] transition whitespace-nowrap shrink-0 min-h-[44px] ${
            compact ? 'px-3 py-2 text-xs font-medium' : 'w-full px-4 py-2.5 text-sm font-medium'
          }`}
        >
          <Download className="h-4 w-4" />
          <span>Ana Ekrana Ekle</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-xl border border-white/15 bg-[#1a2228] p-5 text-[#e8ecef] shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">Ana Ekrana Ekle</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Kapat"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-[#94a3b8] hover:bg-white/5 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#b8c4ce]">
                1. Safari araç çubuğundaki <strong>Paylaş</strong> simgesine dokun.<br />
                2. Aşağı kaydırıp <strong>Ana Ekrana Ekle</strong> seçeneğini seç.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#f5a623] py-2.5 text-sm font-semibold text-[#12171b] hover:bg-[#ffb73f] min-h-[44px]"
              >
                Anladım
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
