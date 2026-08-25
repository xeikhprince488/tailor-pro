import { useState, useEffect, useCallback } from 'react';
import { Minus, Square, X, Maximize2 } from 'lucide-react';

declare global {
  interface Window {
    electronAPI?: {
      minimizeWindow: () => Promise<void>;
      maximizeWindow: () => Promise<void>;
      closeWindow: () => Promise<void>;
      isWindowMaximized: () => Promise<boolean>;
      onWindowMaximizeChange: (cb: (isMaximized: boolean) => void) => void;
    };
  }
}

export function TitleBar() {
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    if (!window.electronAPI) return;
    window.electronAPI.isWindowMaximized().then(setIsMaximized);
    window.electronAPI.onWindowMaximizeChange(setIsMaximized);
  }, []);

  const handleMinimize = useCallback(() => window.electronAPI?.minimizeWindow(), []);
  const handleMaximize = useCallback(() => window.electronAPI?.maximizeWindow(), []);
  const handleClose = useCallback(() => window.electronAPI?.closeWindow(), []);

  // Don't render if not in Electron
  if (!window.electronAPI) return null;

  return (
    <>
      {/* Invisible drag region — full width thin strip at the very top */}
      <div
        className="fixed top-0 left-0 right-0 h-8 z-[9998]"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      />

      {/* Window control buttons — top-right corner, overlaid on app, no-drag */}
      <div
        className="fixed top-0 right-0 flex items-center z-[9999]"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        {/* Minimize */}
        <button
          onClick={handleMinimize}
          className="h-8 w-11 flex items-center justify-center text-slate-500 hover:bg-slate-200 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white transition-colors"
          title="Minimize"
        >
          <Minus size={13} strokeWidth={2} />
        </button>

        {/* Maximize / Restore */}
        <button
          onClick={handleMaximize}
          className="h-8 w-11 flex items-center justify-center text-slate-500 hover:bg-slate-200 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white transition-colors"
          title={isMaximized ? 'Restore' : 'Maximize'}
        >
          {isMaximized ? <Square size={11} strokeWidth={2} /> : <Maximize2 size={11} strokeWidth={2} />}
        </button>

        {/* Close */}
        <button
          onClick={handleClose}
          className="h-8 w-11 flex items-center justify-center text-slate-500 hover:bg-red-500 hover:text-white dark:text-slate-400 dark:hover:bg-red-600 dark:hover:text-white transition-colors"
          title="Close"
        >
          <X size={13} strokeWidth={2} />
        </button>
      </div>
    </>
  );
}
