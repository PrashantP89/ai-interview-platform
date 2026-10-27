import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { problems } from "../data/problems";
import { FrameworkSelection } from "./FrameworkSelection";
import { getCatalogReturnTo } from "../catalogNavigation";
import { useState } from "react";
import { createAttempt } from "../api/attempts";

export function PracticeSetup() {
  const { problemId } = useParams();
  const navigate = useNavigate();

  const problem = problems.find((item) => item.id === problemId);

  const [searchParams, setSearchParams] = useSearchParams();
  const returnTo = getCatalogReturnTo(searchParams.get("returnTo"));
  const requestedFramework = searchParams.get("framework");
  const selectedFramework =
    requestedFramework && problem?.frameworks.includes(requestedFramework)
      ? requestedFramework
      : (problem?.availableFrameworks?.[0] ?? problem?.frameworks[0] ?? "");

  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  if (!problem) {
    return (
      <section>
        <h1>Problem not found</h1>
        <Link to={returnTo}>Back to problems</Link>
      </section>
    );
  }
  return (
    <FrameworkSelection
      problem={problem}
      selectedFramework={selectedFramework}
      isStarting={isStarting}
      startError={startError}
      onFrameworkChange={(framework) => {
        setSearchParams(
          (current) => {
            const next = new URLSearchParams(current);
            next.set("framework", framework);
            return next;
          },
          { replace: true },
        );
      }}
      onBack={() => navigate(returnTo)}
      onStart={async (framework) => {
        if (isStarting) return;

        setStartError(null);

        // Only the connected repository can create a runnable workspace.
        if (problem.id !== "orders-api" || framework !== "ASP.NET Core") {
          setStartError(
            "This practice workspace is not available yet. You can currently practice Fix the Orders API with ASP.NET Core.",
          );
          return;
        }

        setIsStarting(true);

        try {
          const attempt = await createAttempt({
            problemId: problem.id,
            framework,
          });

          const query = new URLSearchParams({
            framework,
            returnTo,
            attemptId: attempt.id,
          });

          navigate(`/practice/${problem.id}/workspace?${query}`);
        } catch {
          setStartError(
            "Could not create your practice attempt. Check that the backend is running and try again.",
          );
        } finally {
          setIsStarting(false);
        }
      }}
    />
  );
}
