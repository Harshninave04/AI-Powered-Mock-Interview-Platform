'use client';

import { createContext, useContext, useState } from 'react';

const WebcamContext = createContext({ enabled: false, setEnabled: () => {} });

/** Shares the camera on/off choice between the lobby and the live session. */
export function WebcamProvider({ children }) {
  const [enabled, setEnabled] = useState(false);
  return <WebcamContext.Provider value={{ enabled, setEnabled }}>{children}</WebcamContext.Provider>;
}

export const useWebcam = () => useContext(WebcamContext);
