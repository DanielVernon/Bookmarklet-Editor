/**
 * UI Utilities for Bookmarklets
 */

const STYLES = `
.bm-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999999;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
}

.bm-modal-content {
  background: white;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  max-width: 500px;
  width: 90%;
  position: relative;
  animation: bm-fade-in 0.2s ease-out;
}

.bm-close-btn {
  position: absolute;
  top: 10px;
  right: 15px;
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  color: #666;
}

.bm-close-btn:hover {
  color: #000;
}

@keyframes bm-fade-in {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
`;

let styleInjected = false;

const injectStyles = () => {
  if (styleInjected) return;
  const style = document.createElement('style');
  style.textContent = STYLES;
  document.head.appendChild(style);
  styleInjected = true;
};

export const createModal = (htmlContent) => {
  injectStyles();

  const overlay = document.createElement('div');
  overlay.className = 'bm-modal-overlay';

  // Close on background click
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      document.body.removeChild(overlay);
    }
  });

  const content = document.createElement('div');
  content.className = 'bm-modal-content';
  content.innerHTML = htmlContent;

  const closeBtn = document.createElement('button');
  closeBtn.className = 'bm-close-btn';
  closeBtn.innerHTML = '&times;';
  closeBtn.onclick = () => document.body.removeChild(overlay);

  content.prepend(closeBtn);
  overlay.appendChild(content);
  document.body.appendChild(overlay);

  return {
    overlay,
    content,
    close: () => document.body.removeChild(overlay)
  };
};
