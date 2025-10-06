import React, { createContext, useContext, useState, useEffect } from 'react';

type YmaxVersion = 'ymax0' | 'ymax1';

interface YmaxVersionContextType {
  version: YmaxVersion;
  setVersion: (version: YmaxVersion) => void;
}

const YmaxVersionContext = createContext<YmaxVersionContextType | undefined>(
  undefined,
);

const STORAGE_KEY = 'ymax-version';

export const YmaxVersionProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [version, setVersionState] = useState<YmaxVersion>(() => {
    // Load from localStorage or default to ymax1
    const stored = localStorage.getItem(STORAGE_KEY);
    return (stored === 'ymax0' || stored === 'ymax1' ? stored : 'ymax1') as YmaxVersion;
  });

  const setVersion = (newVersion: YmaxVersion) => {
    setVersionState(newVersion);
    localStorage.setItem(STORAGE_KEY, newVersion);
  };

  useEffect(() => {
    // Sync with localStorage changes from other tabs
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && (e.newValue === 'ymax0' || e.newValue === 'ymax1')) {
        setVersionState(e.newValue);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  return (
    <YmaxVersionContext.Provider value={{ version, setVersion }}>
      {children}
    </YmaxVersionContext.Provider>
  );
};

export const useYmaxVersion = () => {
  const context = useContext(YmaxVersionContext);
  if (context === undefined) {
    throw new Error('useYmaxVersion must be used within a YmaxVersionProvider');
  }
  return context;
};
