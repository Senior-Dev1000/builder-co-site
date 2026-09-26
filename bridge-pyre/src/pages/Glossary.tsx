import { GLOSSARY, ROLES, SOURCE_KINDS, STAGES } from "@/lib/framework";
import { Card, PageHeader } from "@/components/ui";

const THEORY = [
  {
    title: "Why people adopt it",
    theory: "Technology Acceptance",
    text: "People take up a tool when they can see it is useful and believe it is manageable. Stage 00 and the gates make both visible.",
  },
  {
    title: "What makes it valuable",
    theory: "Resource-Based View",
    text: "A competitor cannot buy your cost history — they would have had to build your projects. But it is only an asset once governed at Stage 04, not merely collected at 02.",
  },
  {
    title: "How knowledge moves",
    theory: "Knowledge conversion",
    text: "Expertise in someone's head becomes an organisational asset only when articulated and made comparable. That is exactly Stages 02 and 03.",
  },
];

const OPEN_SETTINGS = [
  ["Cost classification", "Whatever your market already uses — elemental, NRM, CESMM, BEME, MasterFormat or in-house. Pick one and apply it consistently."],
  ["Location factors", "Ship neutral at 1.00 and derive them from your own completed projects. An imported factor is a guess wearing a number."],
  ["Escalation and currency", "Both are yours to own. State which index and from what date, and record the currency on every rate."],
  ["Gate thresholds", "The 90% capture and 30-row sample are starting positions, not findings. Replace them with your own evidence and cite it."],
  ["Stage 00 in writing", "It is a precondition, not a sixth stage. Where a written framework describes five stages, present 00 as the readiness condition it assumes."],
];

export default function Glossary() {
  return (
    <>
      <PageHeader eyebrow="Reference" title="The method, in brief">
        Most firms are not short of cost information. They are short of cost information a computer can read. Bridge Pyre moves it
        from people's heads, paper files, personal spreadsheets and old chat threads to somewhere a forecasting model can use it.
      </PageHeader>

      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card title="Who it is for">
            <p className="text-sm text-slate-600">Any construction firm whose cost history exists but is scattered. No particular size, country or software assumed.</p>
          </Card>
          <Card title="What you need">
            <p className="text-sm text-slate-600">One person with protected time, one finished project, access to the archives, and a scanner. The rest can wait until Stage 04.</p>
          </Card>
          <Card title="How long">
            <p className="text-sm text-slate-600">First cycle runs 13–24 weeks. The second is much faster — by then you know which data is worth chasing.</p>
          </Card>
          <Card title="The one rule">
            <p className="text-sm text-slate-600">
              A stage is finished when every box in its gate is ticked — not when the work feels done. Skipping a gate does not save
              time, it moves the cost downstream.
            </p>
          </Card>
        </div>

        <Card title="Six stages">
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {STAGES.map((s) => (
              <li key={s.id} className="text-sm">
                <span className="font-bold text-ember-700">{s.code}</span> <span className="font-semibold">{s.name}</span> — {s.question}
                <div className="text-xs text-slate-500">
                  {s.owner} · {s.time}
                </div>
              </li>
            ))}
          </ol>
        </Card>

        <Card title="Four kinds of source">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SOURCE_KINDS.map((k) => (
              <div key={k.id} className="text-sm">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{k.where}</div>
                <div className="font-semibold">{k.label}</div>
                <p className="text-xs text-slate-600">{k.description}</p>
                <div className="mt-1 text-xs">Captured by <span className="font-medium">{k.capturedBy}</span></div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="The people you need">
          <ul className="grid gap-2 sm:grid-cols-2">
            {ROLES.map((r) => (
              <li key={r.id} className="text-sm">
                <span className="font-semibold">{r.label}</span> <span className="text-xs text-slate-500">({r.need})</span> — {r.description}
              </li>
            ))}
          </ul>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Why the method is shaped this way">
            <ul className="space-y-3">
              {THEORY.map((t) => (
                <li key={t.theory} className="text-sm">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{t.title}</div>
                  <div className="font-semibold">{t.theory}</div>
                  <p className="text-slate-600">{t.text}</p>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Set these yourself">
            <ul className="space-y-2">
              {OPEN_SETTINGS.map(([k, v]) => (
                <li key={k} className="text-sm">
                  <span className="font-semibold">{k}.</span> <span className="text-slate-600">{v}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <Card title="Plain-language glossary">
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {GLOSSARY.map((g) => (
              <div key={g.term}>
                <dt className="text-sm font-semibold">{g.term}</dt>
                <dd className="text-sm text-slate-600">{g.meaning}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </>
  );
}
