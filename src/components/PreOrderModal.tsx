import { useState } from 'react';
import { Check, X } from 'lucide-react';

interface PreOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type FinishOption = 'raw-titanium' | 'obsidian-matte';

export function PreOrderModal({ isOpen, onClose }: PreOrderModalProps) {
  const [finish, setFinish] = useState<FinishOption>('raw-titanium');
  const [quantity, setQuantity] = useState(1);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [reservationCode, setReservationCode] = useState<string | null>(null);

  if (!isOpen) return null;

  const unitPrice = 349;
  const total = unitPrice * quantity;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address for your allocation notice.');
      return;
    }
    setError('');
    const code = `AP-${Math.floor(100000 + Math.random() * 900000)}`;
    setReservationCode(code);
  };

  const handleResetAndClose = () => {
    setReservationCode(null);
    setEmail('');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0B0C0E]/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preorder-heading"
    >
      <div className="relative w-full max-w-lg rounded-2xl bg-[#121418] text-[#F5F4F0] border border-white/10 p-6 sm:p-8 shadow-2xl">
        <button
          type="button"
          onClick={handleResetAndClose}
          aria-label="Close pre-order dialog"
          className="absolute top-5 right-5 w-10 h-10 rounded-full flex items-center justify-center text-[#F5F4F0]/60 hover:text-[#F5F4F0] hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {reservationCode ? (
          <div className="py-6 text-center">
            <div className="mx-auto mb-5 w-12 h-12 rounded-full bg-[#00F0FF]/15 border border-[#00F0FF]/40 flex items-center justify-center text-[#00F0FF]">
              <Check className="w-5 h-5" />
            </div>
            <h2 id="preorder-heading" className="text-2xl font-bold tracking-tight">
              Allocation Reserved
            </h2>
            <p className="mt-2 text-sm text-[#F5F4F0]/70 max-w-sm mx-auto">
              Your Batch 01 reservation for {quantity} &times; AURA PRO (
              {finish === 'raw-titanium' ? 'Raw Titanium' : 'Obsidian Matte'}) has been logged for{' '}
              <span className="text-[#F5F4F0]">{email}</span>.
            </p>
            <div className="mt-6 py-3 px-4 rounded-xl bg-white/[0.04] border border-white/10 inline-flex items-center gap-3 font-mono text-xs">
              <span className="text-[#F5F4F0]/50">Reference</span>
              <span className="text-[#00F0FF] tabular-nums">{reservationCode}</span>
              <span className="text-[#F5F4F0]/30">/</span>
              <span className="tabular-nums">${total} USD</span>
            </div>
            <div className="mt-8">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-6 py-3 rounded-full bg-[#F5F4F0] text-[#0B0C0E] text-xs font-semibold tracking-[0.14em] uppercase hover:bg-[#00F0FF] transition-colors cursor-pointer"
              >
                Return to Showcase
              </button>
            </div>
          </div>
        ) : (
          <div>
            <p className="font-mono text-xs text-[#00F0FF] tracking-wider">
              Batch 01 Allocation
            </p>
            <h2 id="preorder-heading" className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight">
              Reserve AURA PRO
            </h2>
            <p className="mt-2 text-sm text-[#F5F4F0]/65 leading-relaxed">
              Grade 5 matte titanium acoustic architecture with 48,000 Hz adaptive neural ANC. Ships worldwide Q1.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              {/* Finish selector */}
              <div>
                <label className="block text-xs font-medium text-[#F5F4F0]/70 mb-2">
                  Titanium Finish
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFinish('raw-titanium')}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      finish === 'raw-titanium'
                        ? 'border-[#00F0FF] bg-white/[0.06] text-[#F5F4F0]'
                        : 'border-white/10 bg-white/[0.02] text-[#F5F4F0]/65 hover:border-white/25'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-[#B8B5AE] border border-white/30 shrink-0" />
                    <span className="text-xs font-medium whitespace-nowrap">Raw Titanium</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFinish('obsidian-matte')}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      finish === 'obsidian-matte'
                        ? 'border-[#00F0FF] bg-white/[0.06] text-[#F5F4F0]'
                        : 'border-white/10 bg-white/[0.02] text-[#F5F4F0]/65 hover:border-white/25'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-[#1C1E24] border border-white/30 shrink-0" />
                    <span className="text-xs font-medium whitespace-nowrap">Obsidian Matte</span>
                  </button>
                </div>
              </div>

              {/* Quantity & Total */}
              <div className="flex items-center justify-between py-3 px-4 rounded-xl bg-white/[0.03] border border-white/10">
                <div>
                  <span className="block text-xs text-[#F5F4F0]/60">Quantity</span>
                  <span className="font-mono text-sm font-medium tabular-nums">${total} USD</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-9 h-9 rounded-lg border border-white/15 flex items-center justify-center text-sm hover:bg-white/10 cursor-pointer"
                  >
                    &minus;
                  </button>
                  <span className="w-8 text-center font-mono text-sm tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(4, q + 1))}
                    aria-label="Increase quantity"
                    className="w-9 h-9 rounded-lg border border-white/15 flex items-center justify-center text-sm hover:bg-white/10 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Email input */}
              <div>
                <label htmlFor="preorder-email" className="block text-xs font-medium text-[#F5F4F0]/70 mb-2">
                  Email for Dispatch Confirmation
                </label>
                <input
                  id="preorder-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="name@studio.com"
                  className="w-full px-4 py-3 rounded-xl bg-[#0B0C0E] border border-white/15 text-sm text-[#F5F4F0] placeholder:text-[#F5F4F0]/35 focus:outline-none focus:border-[#00F0FF]"
                />
                {error && <p className="mt-1.5 text-xs text-[#FF6B00]">{error}</p>}
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-[#F5F4F0] text-[#0B0C0E] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#00F0FF] transition-colors cursor-pointer"
              >
                Confirm Pre-Order &middot; ${total}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
