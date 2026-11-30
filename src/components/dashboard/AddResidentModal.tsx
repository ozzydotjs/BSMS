import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserPlus, X } from 'lucide-react';
import type { ResidentInput } from '../../services/barangayData';
import type { Household, Resident } from '../../types/database';

interface AddResidentModalProps {
  open: boolean;
  households: Household[];
  editingResident: Resident | null;
  onClose: () => void;
  onSubmit: (input: ResidentInput, residentId?: string) => Promise<void>;
}

export function AddResidentModal({
  open,
  households,
  editingResident,
  onClose,
  onSubmit,
}: AddResidentModalProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthdate, setBirthdate] = useState('');
  const [householdId, setHouseholdId] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingResident) {
      setFirstName(editingResident.first_name);
      setLastName(editingResident.last_name);
      setBirthdate(editingResident.birthdate ? editingResident.birthdate.slice(0, 10) : '');
      setHouseholdId(editingResident.household_id ?? '');
      setContactNumber(editingResident.contact_number ?? '');
    } else {
      setFirstName('');
      setLastName('');
      setBirthdate('');
      setHouseholdId(households[0]?.id ?? '');
      setContactNumber('');
    }
    setErrorMsg(null);
  }, [open, editingResident, households]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, saving, onClose]);

  const isEditing = Boolean(editingResident);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!firstName.trim() || !lastName.trim() || !birthdate || !householdId || !contactNumber.trim()) {
      setErrorMsg('Please complete all required resident and household fields.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit(
        {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          birthdate,
          household_id: householdId,
          contact_number: contactNumber.trim(),
        },
        editingResident?.id
      );
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save resident record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${
        open ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      aria-hidden={!open}
    >
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="resident-modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => {
                if (!saving) onClose();
              }}
              className="fixed inset-0 bg-slate-900/50"
              aria-hidden="true"
            />
            <motion.div
              key="resident-modal-box"
              role="dialog"
              aria-modal="true"
              aria-labelledby="resident-modal-title"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="relative z-10 w-full max-w-lg rounded-lg border border-slate-200 bg-white shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1e3a8a]/10 text-[#1e3a8a]">
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <h2 id="resident-modal-title" className="font-display text-base font-bold text-slate-900">
                    {isEditing ? 'Edit Resident Record' : 'Register New Resident'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                  aria-label="Close modal"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {errorMsg && (
                  <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                    {errorMsg}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="res-first-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      First Name
                    </label>
                    <input
                      id="res-first-name"
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Juan"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20"
                    />
                  </div>

                  <div>
                    <label htmlFor="res-last-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Last Name
                    </label>
                    <input
                      id="res-last-name"
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Dela Cruz"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="res-birthdate" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Birthdate
                    </label>
                    <input
                      id="res-birthdate"
                      type="date"
                      required
                      value={birthdate}
                      onChange={(e) => setBirthdate(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20"
                    />
                  </div>

                  <div>
                    <label htmlFor="res-contact" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Contact Number
                    </label>
                    <input
                      id="res-contact"
                      type="tel"
                      required
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      placeholder="0917-123-4567"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 font-mono tabular-nums focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="res-household" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Assigned Household & Purok
                  </label>
                  <select
                    id="res-household"
                    required
                    value={householdId}
                    onChange={(e) => setHouseholdId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20"
                  >
                    {households.length === 0 ? (
                      <option value="">No households available</option>
                    ) : (
                      households.map((hh) => (
                        <option key={hh.id} value={hh.id}>
                          {hh.purok} — {hh.address}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={onClose}
                    disabled={saving}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </motion.button>
                  <motion.button
                    type="submit"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    disabled={saving || households.length === 0}
                    className="rounded-lg bg-[#1e3a8a] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#172554] disabled:opacity-50 transition-colors"
                  >
                    {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Resident'}
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
