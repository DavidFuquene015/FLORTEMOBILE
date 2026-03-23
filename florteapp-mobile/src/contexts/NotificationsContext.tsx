import React, { createContext, useCallback, useContext, useState } from 'react';

type NotificationsContextValue = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
};

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const open = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);
  return (
    <NotificationsContext.Provider value={{ isOpen, open, close }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) return { isOpen: false, open: () => {}, close: () => {} };
  return ctx;
}
