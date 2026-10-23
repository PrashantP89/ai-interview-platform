import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { problems } from "../data/problems";
import { WorkspacePreparation } from "./WorkspacePreparation";
import { getCatalogReturnTo } from "../catalogNavigation";
import { AttemptPreparation } from "./AttemptPreparation";

export function PracticePreparation() {
  const { problemId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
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

    return (
      <AttemptPreparation
        key={`${attemptId}:${problem.id}:${framework}`}
        attemptId={attemptId}
        problemId={problem.id}
        framework={framework}
        returnTo={returnTo}
      />
    );
  }
  return (
    <>
      <WorkspacePreparation
        problem={problem}
        framework={framework}
        onBack={() => {
          const query = new URLSearchParams({ framework, returnTo });
          navigate(`/practice/${problem.id}/setup?${query}`);
        }}
      />
    </>
  );
}
