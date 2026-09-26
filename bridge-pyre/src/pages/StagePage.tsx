import { Link, Navigate, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, ArrowRight, Clock, User } from "lucide-react";
import { STAGES, type StageId } from "@/lib/framework";
import GateChecklist from "@/components/GateChecklist";
import { Button, Card } from "@/components/ui";
import Setup from "./Setup";
import Register from "./Register";
import Capture from "./Capture";
import Dataset from "./Dataset";
import Repository from "./Repository";
import Forecast from "./Forecast";

const TOOLS: Record<StageId, () => JSX.Element> = {
  0: Setup,
  1: Register,
  2: Capture,
  3: Dataset,
  4: Repository,
  5: Forecast,
};

export default function StagePage() {
  const { id } = useParams();
  const n = Number(id);
  if (!Number.isInteger(n) || n < 0 || n > 5) return <Navigate to="/" replace />;
  const st = STAGES[n];
  const Tool = TOOLS[st.id];

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-ember-700">
            Stage {st.code} · {st.subtitle}
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            {st.name} <span className="font-normal text-slate-500">— {st.question}</span>
          </h1>
          <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-600">
            <span className="flex items-center gap-1">
              <User className="h-4 w-4" /> {st.owner}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" /> {st.time}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          {n > 0 && (
            <Link to={`/stage/${n - 1}`}>
              <Button variant="secondary" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" /> {STAGES[n - 1].code}
              </Button>
            </Link>
          )}
          {n < 5 && (
            <Link to={`/stage/${n + 1}`}>
              <Button variant="secondary" size="sm">
                {STAGES[n + 1].code} <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          )}
        </div>
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-5">
        <Card title="What you do" className="lg:col-span-3">
          <ol className="space-y-2">
            {st.actions.map((a, i) => (
              <li key={a} className="flex gap-3 text-sm text-slate-700">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
                  {i + 1}
                </span>
                {a}
              </li>
            ))}
          </ol>
          <div className="mt-4 flex gap-2 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <span className="font-semibold">Watch out — </span>
              {st.watchOut}
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            If you cannot yet answer the question, you are still in this stage — whatever the calendar says.
          </p>
        </Card>
        <div className="lg:col-span-2">
          <GateChecklist stage={st.id} />
        </div>
      </div>

      <Tool />
    </>
  );
}
