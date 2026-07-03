import { useEffect } from 'react';

// In-app dialog. Native alert()/confirm() are off-limits: besides breaking
// the calm of the UI, they trigger a long-standing Electron bug on macOS
// where text inputs stop accepting focus after the dialog closes.

export interface ModalState {
  title: string;
  body: string;
  confirmLabel?: string; // absent = informational, single "Okay" button
  danger?: boolean;
  onConfirm?: () => void;
}

interface Props {
  modal: ModalState;
  onClose: () => void;
}

export default function Modal({ modal, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={modal.title} onClick={(e) => e.stopPropagation()}>
        <h2>{modal.title}</h2>
        <p>{modal.body}</p>
        <div className="modal-actions">
          {modal.confirmLabel ? (
            <>
              <button className="btn subtle" onClick={onClose} autoFocus>
                Cancel
              </button>
              <button
                className={`btn ${modal.danger ? 'danger' : ''}`}
                onClick={() => {
                  modal.onConfirm?.();
                  onClose();
                }}
              >
                {modal.confirmLabel}
              </button>
            </>
          ) : (
            <button className="btn quiet" onClick={onClose} autoFocus>
              Okay
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
