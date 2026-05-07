import React from 'react';
import './ConfirmDialog.css';

const ConfirmDialog = ({ open, message, onConfirm, onCancel }) => {
    if (!open) return null;

    return (
        <div className="confirm-dialog" role="presentation">
            <div className="confirm-dialog__backdrop" onClick={onCancel}></div>
            <div
                className="confirm-dialog__panel"
                role="dialog"
                aria-modal="true"
                aria-labelledby="confirm-dialog-title"
            >
                <div className="confirm-dialog__icon" aria-hidden="true">!</div>
                <h2 id="confirm-dialog-title" className="confirm-dialog__message">
                    {message}
                </h2>
                <div className="confirm-dialog__actions">
                    <button type="button" className="confirm-dialog__button confirm-dialog__button--ok" onClick={onConfirm}>
                        OK
                    </button>
                    <button type="button" className="confirm-dialog__button confirm-dialog__button--cancel" onClick={onCancel}>
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ConfirmDialog;
