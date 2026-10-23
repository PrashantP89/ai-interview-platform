import { PracticeCatalog } from "./components/PracticeCatalog";
import "./App.css";
import { useEffect, useState } from "react";
import {
  FluentProvider,
  Dropdown,
  Option,
  webLightTheme,
} from "@fluentui/react-components";
import { appDarkTheme } from "./theme";
import { Sidebar } from "./components/Sidebar";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router";
import { PracticeSetup } from "./components/PracticeSetup";
import { PracticePreparation } from "./components/PracticePreparation";
import { PracticeWorkspace } from "./components/PracticeWorkspace";

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [systemIsDark, setSystemIsDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    function handleChange(event: MediaQueryListEvent) {
      setSystemIsDark(event.matches);
    }

    media.addEventListener("change", handleChange);

    return () => {
      media.removeEventListener("change", handleChange);
    };
  }, []);
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    try {
      const savedTheme = localStorage.getItem("appearance");

      if (
        savedTheme === "light" ||
        savedTheme === "dark" ||
        savedTheme === "system"
      ) {
        return savedTheme;
      }
    } catch {
      // Use System if browser storage is unavailable.
    }

    return "system";
  });
  useEffect(() => {
    try {
      localStorage.setItem("appearance", theme);
    } catch {
      // Theme switching still works if saving is unavailable.
    }
  }, [theme]);
  const isDark = theme === "dark" || (theme === "system" && systemIsDark);
  return (
    <FluentProvider theme={isDark ? appDarkTheme : webLightTheme}>
      <div className="app" data-theme={isDark ? "dark" : "light"}>
        <Sidebar />
        <div className="app-content">
          <header className="site-header">
            <div className="theme-control">
              <label htmlFor="appearance">Appearance</label>
              <Dropdown
                id="appearance"
                value={
                  theme === "system"
                    ? "System"
                    : theme === "light"
                      ? "Light"
                      : "Dark"
                }
                selectedOptions={[theme]}
                onOptionSelect={(_event, data) => {
                  const value = data.optionValue;

                  if (
                    value === "light" ||
                    value === "dark" ||
                    value === "system"
                  ) {
                    setTheme(value);
                  }
                }}
              >
                <Option value="system">System</Option>
                <Option value="light">Light</Option>
                <Option value="dark">Dark</Option>
              </Dropdown>
            </div>
          </header>
          <main className="practice-catalog">
            <Routes>
              <Route
                path="/practice/orders-api/workspace"
                element={<PracticeWorkspace key={location.search} isDark={isDark} />}
              />
              <Route path="/" element={<Navigate to="/practice" replace />} />
              <Route
                path="/practice"
                element={
                  <PracticeCatalog
                    onChooseFramework={(problem) => {
                      const query = new URLSearchParams({
                        returnTo: `/practice${location.search}`,
                      });
                      navigate(`/practice/${problem.id}/setup?${query}`);
                    }}
                  />
                }
              />
              <Route
                path="/practice/:problemId/setup"
                element={<PracticeSetup />}
              />
              <Route
                path="/practice/:problemId/prepare"
                element={<PracticePreparation />}
              />
              <Route
                path="*"
                element={
                  <section>
                    <h1>Page not found</h1>
                    <p>This page does not exist.</p>
                  </section>
                }
              />
            </Routes>
          </main>
        </div>
      </div>
    </FluentProvider>
  );
}

export default App;
