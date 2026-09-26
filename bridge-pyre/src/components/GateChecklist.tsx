import { AlertTriangle, CheckCircle2, CircleDashed, Lock } from "lucide-react";
import { STAGES, type StageId } from "@/lib/framework";
import { gateEvidence } from "@/lib/gates";
import { pickData, stageComplete, stageUnlocked, useStore } from "@/lib/store";
import { Badge, cx } from "./ui";

/** The "Done when" gate for a stage: tick boxes with the evidence the app can see. */
export default function GateChecklist({ stage, compact = false }: { stage: StageId; compact?: boolean }) {
  const store = useStore();
  const def = STAGES[stage];
  const ticks = store.cycle.gates[stage];
  const unlocked = stageUnlocked(store.cycle, stage);
  const canTick = store.can("tick_gates");
  const evidence = gateEvidence(pickData(store), stage);
  const done = stageComplete(store.cycle, stage);

  return (
    <div className={cx("rounded-lg border", done ? "border-emerald-300 bg-emerald-50" : "border-ember-200 bg-ember-50/60")}>
      <div className="flex items-center justify-between border-b border-inherit px-4 py-2.5">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-700">Done when</div>
        {done ? (
          <Badge tone="good">Gate passed</Badge>
        ) : !unlocked ? (
          <Badge>
            <Lock className="mr-1 h-3 w-3" /> Finish earlier stages first
          </Badge>
        ) : (
          <Badge tone="ember">
            {ticks.filter(Boolean).length} / {ticks.length} ticked
          </Badge>
        )}
      </div>
      <ul className="divide-y divide-black/5">
        {def.gates.map((g, i) => {
          const ev = evidence[i];
          const blocked = ev.ok === false && !ticks[i];
          const disabled = !unlocked || !canTick || blocked;
          const title = !unlocked
            ? "Pass the earlier gates first"
            : !canTick
              ? "Your role cannot tick gates"
              : blocked
                ? "The evidence does not support this yet"
                : undefined;
          return (
            <li key={g} className="flex gap-3 px-4 py-2.5">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
                checked={ticks[i]}
                disabled={disabled}
                title={title}
                aria-label={g}
                onChange={(e) => store.setGate(stage, i, e.target.checked)}
              />
              <div className="min-w-0 flex-1">
                <div className={cx("text-sm", ticks[i] ? "text-slate-900" : "text-slate-800")}>{g}</div>
                {!compact && (
                  <div
                    className={cx(
                      "mt-0.5 flex items-start gap-1 text-xs",
                      ev.ok === true ? "text-emerald-700" : ev.ok === false ? "text-red-700" : "text-slate-500",
                    )}
                  >
                    {ev.ok === true ? (
                      <CheckCircle2 className="mt-px h-3.5 w-3.5 shrink-0" />
                    ) : ev.ok === false ? (
                      <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <CircleDashed className="mt-px h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{ev.detail}</span>
                  </div>
                )}
                {ticks[i] && ev.ok === false && (
                  <div className="mt-1 text-xs font-medium text-red-700">
                    Ticked, but the evidence has since changed. Untick it and fix the gap before moving on.
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="border-t border-black/5 px-4 py-2.5 text-xs text-slate-600">
        <span className="font-semibold">You now have:</span> {def.output}
      </div>
    </div>
  );
}
