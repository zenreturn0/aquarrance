const LogoutConfirmationDialog = ({ isOpen, onConfirm, onCancel }) => {
  if (!isOpen) return null;

  return (
    <div className="logout-confirmation-overlay">
      <div className="logout-confirmation-modal">
        <div className="logout-confirmation-header">
          <h2>Confirm Logout</h2>
          <button 
            className="logout-confirmation-close"
            onClick={onCancel}
            aria-label="Close"
          >
            ×
          </button>
        </div>
        
        <div className="logout-confirmation-content">
          <svg 
            width="48" 
            height="48" 
            viewBox="0 0 24 24" 
            fill="none" 
            xmlns="http://www.w3.org/2000/svg"
            className="logout-confirmation-icon"
          >
            <path 
              d="M9 21H5C4.44772 21 4 20.5523 4 20V4C4 3.44772 4.44772 3 5 3H9" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            />
            <path 
              d="M16 17L21 12M21 12L16 7M21 12H9" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            />
          </svg>
          <p className="logout-confirmation-message">
            Are you sure you want to logout?
          </p>
        </div>

        <div className="logout-confirmation-actions">
          <button 
            className="logout-confirmation-btn logout-confirmation-cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button 
            className="logout-confirmation-btn logout-confirmation-confirm"
            onClick={onConfirm}
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};

window.LogoutConfirmationDialog = LogoutConfirmationDialog;
