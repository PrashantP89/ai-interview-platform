import { Link, Navigate, useParams, useSearchParams } from "react-router";
import { problems } from "../data/problems";
import { getCatalogReturnTo } from "../catalogNavigation";

export function PracticePreparation() {
  const { problemId } = useParams();
  const [searchParams] = useSearchParams();
  const problem = problems.find((item) => item.id === problemId);
  const framework = searchParams.get("framework");
  const attemptId = searchParams.get("attemptId");
  const returnTo = getCatalogReturnTo(searchParams.get("returnTo"));

  if (!problem || !framework || !problem.frameworks.includes(framework)) {
    return (
      <section>
        <h1>Invalid workspace setup</h1>
        <p>Choose a problem and supported framework before starting.</p>
        <Link to={returnTo}>Back to problems</Link>
      </section>
    );
  }
  if (problem.id === "orders-api" && framework === "ASP.NET Core") {
    if (!attemptId) {
      return (
        <section>
          <h1>No attempt selected</h1>
          <p>Return to the catalog and start a new attempt.</p>
          <Link to={returnTo}>Back to problems</Link>
        </section>
      );
    }

    const query = new URLSearchParams({ attemptId, framework, returnTo });
    return <Navigate to={`/practice/${problem.id}/workspace?${query}`} replace />;
  }
  const query = new URLSearchParams({ framework, returnTo });
  return <Navigate to={`/practice/${problem.id}/setup?${query}`} replace />;
}
