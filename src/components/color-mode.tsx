import { ConfigProvider, theme } from "antd";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

type Mode = "light" | "dark";
const KEY = "lexcrm-color-mode";

const ColorModeContext = createContext<{ mode: Mode; setMode: (m: Mode) => void }>({
  mode: "light",
  setMode: () => undefined,
});

function initialMode(): Mode {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    /* storage blocked */
  }
  return "light";
}

export function ColorModeProvider({
  children,
  locale,
}: {
  children: ReactNode;
  locale?: import("antd/es/locale").Locale;
}) {
  const [mode, setModeState] = useState<Mode>(initialMode);

  useEffect(() => {
    document.documentElement.dataset.theme = mode;
  }, [mode]);

  const setMode = (m: Mode) => {
    setModeState(m);
    try {
      localStorage.setItem(KEY, m);
    } catch {
      /* storage blocked */
    }
  };

  return (
    <ColorModeContext.Provider value={{ mode, setMode }}>
      <ConfigProvider
        locale={locale}
        theme={{
          algorithm: mode === "light" ? theme.defaultAlgorithm : theme.darkAlgorithm,
          token: {
            colorPrimary: mode === "light" ? "#2b1d30" : "#c9a7e0",
            colorInfo: "#5b4bb7",
            colorLink: mode === "light" ? "#4a3a8c" : "#c9b6f2",
            colorBgLayout: mode === "light" ? "#f7f2f4" : "#151117",
            colorBgContainer: mode === "light" ? "#fdfbfc" : "#1f1a22",
            colorBorderSecondary: mode === "light" ? "#efe6ea" : "#2e2733",
            colorBorder: mode === "light" ? "#e6dce2" : "#3a3240",
            colorText: mode === "light" ? "#231a26" : "#efe9f1",
            borderRadius: 12,
            borderRadiusLG: 20,
            controlHeight: 38,
            fontFamily: "var(--lx-font-sans)",
          },
          components: {
            Button: { primaryShadow: "none", fontWeight: 600 },
            Card: { borderRadiusLG: 20 },
            Modal: { borderRadiusLG: 20 },
            Table: { headerBg: "transparent", borderColor: mode === "light" ? "#f1e9ed" : "#2e2733" },
            Segmented: { itemSelectedBg: mode === "light" ? "#ffffff" : "#2e2733" },
          },
        }}
      >
        {children}
      </ConfigProvider>
    </ColorModeContext.Provider>
  );
}

export const useColorMode = () => useContext(ColorModeContext);
