import { PracticeCatalog } from "./components/PracticeCatalog";
import { HomePage } from "./components/HomePage";
import "./App.css";
import { useEffect, useState } from "react";
import {
  FluentProvider,
  Menu,
  MenuTrigger,
  MenuPopover,
  MenuList,
  MenuItemRadio,
  Tooltip,
  webLightTheme,
  Spinner,
  Button,
} from "@fluentui/react-components";
import { DesktopRegular, WeatherSunnyRegular, WeatherMoonRegular, ChevronDownRegular } from "@fluentui/react-icons";
import { appDarkTheme } from "./theme";
import { Sidebar } from "./components/Sidebar";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  Link,
} from "react-router";
import { PracticeSetup } from "./components/PracticeSetup";
import { PracticePreparation } from "./components/PracticePreparation";
import { PracticeWorkspace } from "./components/PracticeWorkspace";
import { LoginPage } from "./components/LoginPage";
import type { AuthUser } from "./api/auth";
import { getCurrentUser, logout } from "./api/auth";
import { ApiError } from "./api/client";
import { RegisterPage } from "./components/RegisterPage";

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
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  async function handleSignOut() {
    if (isSigningOut) return;

    setIsSigningOut(true);
    setSignOutError(null);

    try {
      await logout();
      setCurrentUser(null);
    } catch {
      setSignOutError("Could not sign out. Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    getCurrentUser(controller.signal)
      .then((user) => {
        if (!controller.signal.aborted) {
          setCurrentUser(user);
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;

        if (error instanceof ApiError && error.status === 401) {
          setCurrentUser(null);
        } else {
          setSessionError(
            "Could not check your login. Check the backend and refresh.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsCheckingSession(false);
        }
      });

    return () => controller.abort();
  }, []);
  return (
    <FluentProvider theme={isDark ? appDarkTheme : webLightTheme}>
      <div className="app" data-theme={isDark ? "dark" : "light"}>
        <Sidebar />
        <div className="app-content">
          <header className="site-header">
            <div className="theme-control">
              <Menu checkedValues={{ appearance: [theme] }} onCheckedValueChange={(_event, data) => {
                const value = data.checkedItems[0];
                if (value === "light" || value === "dark" || value === "system") setTheme(value);
              }}>
                <Tooltip content="Appearance" relationship="label">
                <MenuTrigger disableButtonEnhancement>
                  <Button
                    appearance="subtle"
                    className="appearance-trigger"
                    icon={theme === "system" ? <DesktopRegular /> : theme === "light" ? <WeatherSunnyRegular /> : <WeatherMoonRegular />}
                    aria-label={`Appearance: ${theme}. Change theme`}
                  >
                    <ChevronDownRegular className="appearance-chevron" />
                  </Button>
                </MenuTrigger>
                </Tooltip>
                <MenuPopover>
                  <MenuList>
                    <MenuItemRadio name="appearance" value="system" icon={<DesktopRegular />}>Use system setting</MenuItemRadio>
                    <MenuItemRadio name="appearance" value="light" icon={<WeatherSunnyRegular />}>Light</MenuItemRadio>
                    <MenuItemRadio name="appearance" value="dark" icon={<WeatherMoonRegular />}>Dark</MenuItemRadio>
                  </MenuList>
                </MenuPopover>
              </Menu>
              {isCheckingSession ? (
                <Spinner size="tiny" label="Checking login…" />
              ) : sessionError ? (
                <span role="alert">{sessionError}</span>
              ) : currentUser ? (
                <>
                  <span>{currentUser.displayName || currentUser.email}</span>
                  <Button
                    appearance="subtle"
                    disabled={isSigningOut}
                    onClick={handleSignOut}
                  >
                    {isSigningOut ? "Signing out…" : "Sign out"}
                  </Button>
                  {signOutError && <span role="alert">{signOutError}</span>}
                </>
              ) : (
                <Link className="header-sign-in" to="/login">Sign in →</Link>
              )}
            </div>
          </header>
          <main className="practice-catalog">
            <Routes>
              <Route
                path="/practice/orders-api/workspace"
                element={
                  <PracticeWorkspace key={location.search} isDark={isDark} />
                }
              />
              <Route path="/" element={<HomePage />} />
              <Route
                path="/practice"
                element={
                  <PracticeCatalog
                    key={currentUser?.id ?? 'guest'}
                    userId={currentUser?.id ?? null}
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
              <Route
                path="/login"
                element={
                  isCheckingSession ? (
                    <Spinner label="Checking login…" />
                  ) : sessionError ? (
                    <p role="alert">{sessionError}</p>
                  ) : currentUser ? (
                    <Navigate to="/practice" replace />
                  ) : (
                    <LoginPage
                      onSignedIn={(user) => {
                        setCurrentUser(user);
                        navigate("/practice", { replace: true });
                      }}
                    />
                  )
                }
              />
              <Route
                path="/register"
                element={
                  isCheckingSession ? (
                    <Spinner label="Checking login…" />
                  ) : sessionError ? (
                    <p role="alert">{sessionError}</p>
                  ) : currentUser ? (
                    <Navigate to="/practice" replace />
                  ) : (
                    <RegisterPage />
                  )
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
