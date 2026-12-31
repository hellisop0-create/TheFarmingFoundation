import { Flag, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useEffect, useState, type FormEvent } from 'react';
import { REPORT_REASONS } from '../types';
import { CustomDropdown } from './CustomDropdown';

interface ReportModalProps {
  open: boolean;
  postTitle: string;
  onClose: () => void;
  onSubmit: (reason: string, details: string) => void;
}

export function ReportModal({ open, postTitle, onClose, onSubmit }: ReportModalProps) {
  const [reason, setReason] = useState<string>(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(reason, details);
    setDetails('');
    setReason(REPORT_REASONS[0]);
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in w-full max-w-md rounded-3xl border border-[#ECEAE4] bg-white p-6 shadow-2xl shadow-black/15">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2
              id="report-modal-title"
              className="flex items-center gap-2 font-serif text-xl font-bold text-[#1A1A1A]"
            >
              <Flag className="h-4 w-4 text-[#E05A47]" />
              Report article
            </h2>
            <p className="mt-1 line-clamp-1 text-xs text-[#6B6B6B]">{postTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B6B6B] hover:bg-[#F9F8F6] hover:text-[#1A1A1A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <CustomDropdown
            id="report-reason"
            label="Reason"
            value={reason}
            onChange={setReason}
            options={REPORT_REASONS.map((r) => ({ value: r, label: r }))}
          />

          <div>
            <label
              htmlFor="report-details"
              className="mb-1.5 block text-xs font-semibold text-[#1A1A1A]"
            >
              Additional context (optional)
            </label>
            <textarea
              id="report-details"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Share anything our editors should inspect..."
              maxLength={800}
              className="w-full resize-none rounded-2xl border border-[#ECEAE4] bg-[#F9F8F6] px-4 py-3 text-sm text-[#1A1A1A] placeholder:text-[#8E8A82] focus:border-[#E05A47] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-4 py-2 text-sm font-medium text-[#6B6B6B] hover:bg-[#F9F8F6] hover:text-[#1A1A1A]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#E05A47] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#C94A38]"
            >
              Submit Report
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
