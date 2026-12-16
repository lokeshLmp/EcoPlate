import React from 'react';
import { Modal } from '@/components/common/Modal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
  onConfirm,
  onCancel,
}) => (
  <Modal open={open} onClose={onCancel} title={title} maxWidthClass="max-w-md">
    <p className="text-sm leading-relaxed text-forest-dark/80 dark:text-cream/80">{description}</p>
    <div className="mt-6 flex flex-wrap justify-end gap-3">
      <button
        type="button"
        onClick={onCancel}
        className="rounded-xl border border-forest/20 px-4 py-2 text-sm font-medium text-forest-dark transition hover:bg-sand dark:border-white/15 dark:text-cream dark:hover:bg-white/10"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={onConfirm}
        className={`rounded-xl px-4 py-2 text-sm font-semibold text-white transition ${
          destructive
            ? 'bg-spoil hover:bg-red-700'
            : 'bg-forest hover:bg-forest-mid'
        }`}
      >
        {confirmLabel}
      </button>
    </div>
  </Modal>
);