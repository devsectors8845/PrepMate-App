import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from "react";

export type ThemeMode = "dark" | "light";
export const palette = {
  dark: { background: "#08091B", surface: "#15172D", elevated: "#1D1E38", text: "#F8F7FF", muted: "#B7B8CE", accent: "#7957F5", border: "#292B49", success: "#35C7A1" },
  light: { background: "#F7F6FC", surface: "#FFFFFF", elevated: "#F0EDFA", text: "#18172A", muted: "#65647A", accent: "#6846E8", border: "#E4E1F0", success: "#16866B" },
} as const;
type ThemeContextValue = { mode: ThemeMode; colors: (typeof palette)[ThemeMode]; setMode: (mode: ThemeMode) => void };
const ThemeContext = createContext<ThemeContextValue | null>(null);
const KEY = "prepmate.theme.v1";

export function AppThemeProvider({ children }: PropsWithChildren) {
  const [mode, setModeState] = useState<ThemeMode>("dark");
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(KEY).then((saved) => {
      if (active && (saved === "dark" || saved === "light")) setModeState(saved);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  const setMode = (next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem(KEY, next).catch(() => undefined);
  };
  const value = useMemo(() => ({ mode, colors: palette[mode], setMode }), [mode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useAppTheme must be used inside AppThemeProvider");
  return value;
}
