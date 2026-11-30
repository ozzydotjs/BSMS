import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Building2, Printer, X } from 'lucide-react';
import type { DocumentRequest } from '../../types/database';
import { getCertificateContent } from '../../utils/certificates';
import { formatCurrencyPhp, formatShortDate } from '../../utils/risk';

interface PrintableCertificateModalProps {
  request: DocumentRequest | null;
  onClose: () => void;
}

export function PrintableCertificateModal({
  request,
  onClose,
}: PrintableCertificateModalProps) {
  const [sealError, setSealError] = useState(false);
  const [cachedRequest, setCachedRequest] = useState<DocumentRequest | null>(request);

  useEffect(() => {
    if (request) {
      setCachedRequest(request);
    }
  }, [request]);

  useEffect(() => {
    if (!request) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [request, onClose]);

  const isOpen = Boolean(request);
  const activeRequest = request ?? cachedRequest;

  const residentName = activeRequest?.residents
    ? `${activeRequest.residents.first_name} ${activeRequest.residents.last_name}`
    : 'Registered Resident';
  const documentTitle = activeRequest?.document_types?.name ?? 'Barangay Clearance';
  const fee = activeRequest?.document_types?.fee ?? 0;
  const issuedDate = formatShortDate(new Date().toISOString());
  const requestedDate = activeRequest ? formatShortDate(activeRequest.requested_at) : '';
  const certContent = getCertificateContent(documentTitle, residentName);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${
        isOpen ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      aria-hidden={!isOpen}
    >
      <AnimatePresence onExitComplete={() => setCachedRequest(null)}>
        {isOpen && activeRequest && (
          <>
            <motion.div
              key="print-cert-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onClose}
              className="no-print fixed inset-0 bg-slate-900/55"
              aria-hidden="true"
            />
            <motion.div
              key="print-cert-box"
              role="dialog"
              aria-modal="true"
              aria-labelledby="printable-cert-heading"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="relative z-10 w-full max-w-2xl rounded-lg border border-slate-200 bg-white shadow-2xl overflow-hidden"
            >
              {/* Modal Header (Hidden during print) */}
              <div className="no-print flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
                <div className="flex items-center gap-2">
                  <Printer className="h-4.5 w-4.5 text-[#1e3a8a]" aria-hidden="true" />
                  <h2
                    id="printable-cert-heading"
                    className="font-display text-sm font-bold text-slate-900"
                  >
                    Printable Official Certificate Preview
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close certificate preview"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Printable Document Body */}
              <div className="printable-sheet max-h-[75vh] overflow-y-auto p-8 sm:p-10 text-slate-900 bg-white">
                {/* Official Header with Barangay Seal */}
                <div className="flex flex-col items-center border-b-2 border-[#1e3a8a] pb-6 text-center">
                  <div className="mb-3">
                    {!sealError ? (
                      <img
                        src="/src/assets/images/barangay_civic_seal_1795224924120.jpg"
                        alt="Official Seal of Barangay Sugcad"
                        onError={() => setSealError(true)}
                        className="h-20 w-20 rounded-full border-2 border-[#1e3a8a]/30 object-cover shadow-sm"
                      />
                    ) : (
                      <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#1e3a8a]/30 bg-[#1e3a8a]/10 text-[#1e3a8a]">
                        <Building2 className="h-9 w-9" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-600">
                    Republic of the Philippines
                  </p>
                  <p className="text-xs font-medium text-slate-600">
                    Province of Albay · Municipality of Polangui
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold uppercase tracking-wide text-[#1e3a8a]">
                    Barangay Sugcad
                  </h3>
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                    Office of the Punong Barangay
                  </p>
                </div>

                {/* Document Title */}
                <div className="my-7 text-center">
                  <h4 className="font-display text-2xl font-bold uppercase tracking-wider text-slate-900 underline decoration-[#1e3a8a]/40 underline-offset-8">
                    {documentTitle}
                  </h4>
                  <p className="mt-2 font-mono text-xs text-slate-500 tabular-nums">
                    Reference No.: SUGCAD-{activeRequest.id.slice(0, 8).toUpperCase()}
                  </p>
                </div>

                {/* Salutation & Certification Text */}
                <div className="space-y-4 text-sm leading-relaxed text-slate-800">
                  <p className="font-semibold uppercase tracking-wide text-slate-900">
                    To Whom It May Concern:
                  </p>
                  <p className="indent-8 text-justify">
                    {certContent.primaryParagraph}
                  </p>
                  <p className="indent-8 text-justify">
                    {certContent.purposeParagraph}
                  </p>
                  <p className="indent-8 text-justify">
                    Issued this <span className="font-semibold">{issuedDate}</span> at the
                    Barangay Sugcad Hall, Polangui, Albay (Filed on{' '}
                    <span className="tabular-nums">{requestedDate}</span> · Fee Paid:{' '}
                    <span className="font-mono font-semibold tabular-nums">
                      {fee === 0 ? 'Exempted / Free' : formatCurrencyPhp(fee)}
                    </span>
                    ).
                  </p>
                </div>

                {/* Signatory Footer */}
                <div className="mt-14 flex items-end justify-between gap-6 pt-4">
                  <div className="text-xs text-slate-500 space-y-1">
                    <p className="font-mono">Ticket ID: {activeRequest.id.slice(0, 8).toUpperCase()}</p>
                    <p>Valid for 6 months from date of issuance.</p>
                  </div>

                  <div className="w-60 text-center">
                    <div className="border-b border-slate-800 pb-1">
                      <p className="font-display text-sm font-bold uppercase text-slate-900">
                        Hon. Punong Barangay
                      </p>
                    </div>
                    <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Punong Barangay · Barangay Sugcad
                    </p>
                  </div>
                </div>
              </div>

              {/* Footer Actions (Hidden during print) */}
              <div className="no-print flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onClose}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Close
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1e3a8a] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#172554] transition-colors"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  <span>Print Document</span>
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
