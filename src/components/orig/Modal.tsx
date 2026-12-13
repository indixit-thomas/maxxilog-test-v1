"use client";

/** Fenêtre modale Bootstrap 4 (même balisage que l'original), contrôlée par l'appelant. */
export function Modal({ open, onClose, title, titleClass = "bleu", size, children, footer, contentClass = "p-a-sm" }: {
  open: boolean; onClose: () => void; title: React.ReactNode; titleClass?: string; size?: "modal-lg";
  children: React.ReactNode; footer?: React.ReactNode; contentClass?: string;
}) {
  if (!open) return null;
  return (
    <>
      <div className="modal fade show" style={{ display: "block", overflowY: "auto" }} role="dialog" aria-modal="true" onClick={onClose}>
        <div className={`modal-dialog ${size ?? ""}`} role="document" onClick={(e) => e.stopPropagation()}>
          <div className={`modal-content ${contentClass}`}>
            <div className="modal-header">
              <h5 className={`modal-title ${titleClass}`}>{title}</h5>
              <button type="button" className="close" aria-label="Fermer" onClick={onClose}><span aria-hidden="true">&times;</span></button>
            </div>
            <div className="modal-body">{children}</div>
            {footer && <div className="modal-footer">{footer}</div>}
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" />
    </>
  );
}
