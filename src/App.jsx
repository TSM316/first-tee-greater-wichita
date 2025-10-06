import React, { useMemo, useState, useEffect } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";

// First Tee – Greater Wichita • Goals & Practice App (Vercel-ready)
// Tailwind CSS for styling, Recharts for coach graphs.

const emptyGoal = () => ({ title: "", steps: ["", "", "", "", ""] });
const emptyPracticePlan = () => ({ what: "", when: "", where: "" });
const daysOfWeek = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const emptyDailyLog = () => ({ intentions: ["",""], comments: "", time: "" });
const defaultLog = () => Object.fromEntries(daysOfWeek.map((d) => [d, emptyDailyLog()]));

const defaultData = () => ({
  config: {
    submitUrl: "",          // Google Apps Script Web App URL
    submissionsCsvUrl: "",  // Published CSV URL of the Sheet
    jsonColumnIndex: 4,     // Column index (1-based) for JSON payload
  },
  student: { name: "", dates: "" },
  // Activity 3.3 – My Golf Game Plan (3 goals)
  goals: [emptyGoal(), emptyGoal(), emptyGoal()],
  goalAdjustments: "",
  // Activity 3.4 – Practice Plan per goal + Weekly Log + Reflection + Meeting
  practicePlans: [emptyPracticePlan(), emptyPracticePlan(), emptyPracticePlan()],
  weeklyLog: defaultLog(),
  reflection: { threeThings: ["","",""], oneBetter: "", improveHow: "" },
  meeting3: { date: "", discussion: "", learned: "", nextSteps: "", todos: [""] },
  // Activity 2.1 – Practice Skill Assessments
  practiceAssessments: {
    putting: [],   // {date, note, rows:[{distance, goal, r1,r2,r3, average, met}]}
    chipping: [],
    pitching: [],
    fullSwing: [], // {date, club, note, entries:[{distance, outcome}]}
  },
  // Activity 2.2 – On-Course
  onCourse: {
    track: "competitive",
    player: "", course: "", date: "", holes: 18,
    card: Array.from({ length: 18 }, () => ({
      score: "", putts: "", fairwayHit: false, greenHit: false,
      mishitFairway: "", upDown: false, mishitApproach: "", approachYds: "",
      friendName: "", friendScore: "",
    })),
    statTrackerName: "",
  },
  // Activity 2.3 – Mental Skills
  mentalSkills: {
    name: "", course: "", date: "", holes: 18,
    card: Array.from({ length: 18 }, () => ({
      fourRs: false, star: false, personalPar: false, stayedPositive: false, stayedPresent: false,
      other: [false,false,false], otherLabels: ["","",""],
    })),
  },
});

function Label({ children, htmlFor }) {
  return <label htmlFor={htmlFor} className="text-sm font-medium text-gray-700">{children}</label>;
}
function Text({ id, value, onChange, placeholder, className = "" }) {
  return (
    <input
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={"w-full rounded-xl border px-3 py-2 outline-none focus:ring border-gray-300 focus:border-gray-400 focus:ring-gray-200 " + className}
      type="text"
    />
  );
}
function TextArea({ id, value, onChange, placeholder, rows = 3 }) {
  return (
    <textarea
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className="w-full rounded-xl border border-gray-300 px-3 py-2 outline-none focus:border-gray-400 focus:ring focus:ring-gray-200"
    />
  );
}
function Toggle({ id, checked, onChange, label }) {
  return (
    <label className="inline-flex items-center gap-2">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5 rounded border-gray-300" />
      <span className="text-sm">{label}</span>
    </label>
  );
}
function Section({ title, children, actions }) {
  return (
    <div className="rounded-2xl border bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold">{title}</h2>
        {actions}
      </div>
      <div className="grid gap-4">{children}</div>
    </div>
  );
}
function TabBtn({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-2xl px-4 py-2 text-sm font-medium transition ${active ? "bg-emerald-600 text-white shadow" : "bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50"}`}
    >
      {children}
    </button>
  );
}

export default function App() {
  const [data, setData] = useState(() => {
    const saved = localStorage.getItem("ft-academy-mvp");
    return saved ? JSON.parse(saved) : defaultData();
  });
  const [tab, setTab] = useState("goals");
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState("");

  useEffect(() => { localStorage.setItem("ft-academy-mvp", JSON.stringify(data)); }, [data]);

  const update = (path, value) => {
    setData((prev) => {
      const next = structuredClone(prev);
      const parts = Array.isArray(path) ? path : path.split(".");
      let cur = next;
      for (let i = 0; i < parts.length - 1; i++) cur = cur[parts[i]];
      cur[parts[parts.length - 1]] = value;
      return next;
    });
  };

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `first-tee-academy_${(data.student.name||"student").replace(/\s+/g,'-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const importJSON = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try { setData(JSON.parse(e.target.result)); }
      catch { alert("Invalid JSON file"); }
    };
    reader.readAsText(file);
  };
  const resetAll = () => { if (confirm("Reset all data?")) setData(defaultData()); };

  const handleSubmit = async () => {
    try {
      if (!data.config.submitUrl) { alert("Coach submission URL not set. Go to Coach Dashboard tab."); return; }
      if (!data.student.name) { alert("Please enter your name before submitting."); return; }
      setSubmitting(true); setSubmitMsg("");
      const payload = {
        studentName: data.student.name,
        sessionDates: data.student.dates,
        submittedAt: new Date().toISOString(),
        appVersion: "mvp-1.2",
        data,
      };
      const res = await fetch(data.config.submitUrl, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setSubmitMsg("Submitted to coach! You can safely close this.");
    } catch (e) {
      console.error(e); alert("Submission failed. Check the URL on Coach tab and try again.");
    } finally { setSubmitting(false); }
  };

  return (
    <div className="mx-auto max-w-6xl p-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">First Tee – Greater Wichita • Goals & Practice App</h1>
          <p className="text-sm text-gray-600">Enter goals, practice, assessments, and submit to Google Sheets.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => window.print()} className="rounded-xl bg-white px-4 py-2 ring-1 ring-gray-200 hover:bg-gray-50">Print</button>
          <button onClick={exportJSON} className="rounded-xl bg-white px-4 py-2 ring-1 ring-gray-200 hover:bg-gray-50">Export JSON</button>
          <label className="rounded-xl bg-white px-4 py-2 ring-1 ring-gray-200 hover:bg-gray-50 cursor-pointer">
            Import JSON
            <input type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && importJSON(e.target.files[0])} />
          </label>
          <button onClick={resetAll} className="rounded-xl bg-rose-50 px-4 py-2 text-rose-600 ring-1 ring-rose-200 hover:bg-rose-100">Reset</button>
          <button onClick={handleSubmit} disabled={submitting} className="rounded-xl bg-emerald-600 px-4 py-2 text-white disabled:opacity-50 hover:bg-emerald-700">{submitting ? "Submitting…" : "Submit to Coach"}</button>
        </div>
      </header>
      {submitMsg && (<div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-800">{submitMsg}</div>)}

      {/* Tabs */}
      <div className="my-6 flex flex-wrap gap-2">
        <TabBtn active={tab === "goals"} onClick={() => setTab("goals")}>3.3 Goals & Ladders</TabBtn>
        <TabBtn active={tab === "practice"} onClick={() => setTab("practice")}>3.4 Practice Plan & Log</TabBtn>
        <TabBtn active={tab === "practiceAssess"} onClick={() => setTab("practiceAssess")}>2.1 Practice Assessments</TabBtn>
        <TabBtn active={tab === "oncourse"} onClick={() => setTab("oncourse")}>2.2 On‑Course</TabBtn>
        <TabBtn active={tab === "mental"} onClick={() => setTab("mental")}>2.3 Mental Skills</TabBtn>
        <TabBtn active={tab === "coach"} onClick={() => setTab("coach")}>Coach Dashboard</TabBtn>
      </div>

      {tab === "goals" && <GoalsTab data={data} update={update} />}
      {tab === "practice" && <PracticeTab data={data} update={update} />}
      {tab === "practiceAssess" && <PracticeAssessmentsTab data={data} update={update} />}
      {tab === "oncourse" && <OnCourseTab data={data} update={update} />}
      {tab === "mental" && <MentalTab data={data} update={update} />}
      {tab === "coach" && <CoachTab data={data} update={update} />}

      <footer className="mt-10 text-center text-xs text-gray-500">
        Built for First Tee Greater Wichita • Data stays on device until you Submit to Google Sheets.
      </footer>
    </div>
  );
}

// ---------------------- Tabs ----------------------
function GoalsTab({ data, update }) {
  return (
    <div className="grid gap-6">
      <Section title="My Golf Game Plan – Goals & Goal Ladders (pick at least one mental performance goal if competitive)">
        {data.goals.map((g, i) => (
          <div key={i} className="rounded-xl border p-4">
            <div className="mb-3">
              <Label htmlFor={`goal-${i}`}>Goal {i + 1}</Label>
              <Text id={`goal-${i}`} value={g.title} onChange={(v) => update(["goals", i, "title"], v)} placeholder="e.g., Improve 6‑ft putting to 70%" />
            </div>
            <div className="grid gap-2 md:grid-cols-5">
              {g.steps.map((s, j) => (
                <div key={j}>
                  <Label htmlFor={`g${i}-step${j}`}>Step {j + 1}</Label>
                  <Text id={`g${i}-step${j}`} value={s} onChange={(v) => update(["goals", i, "steps", j], v)} placeholder="Process/Performance step" />
                </div>
              ))}
            </div>
          </div>
        ))}
        <div>
          <Label htmlFor="adj">Did you make any adjustments to your goals? If so, what were they?</Label>
          <TextArea id="adj" value={data.goalAdjustments} onChange={(v) => update("goalAdjustments", v)} placeholder="Describe adjustments after coach discussion" />
        </div>
      </Section>
    </div>
  );
}

function PracticeTab({ data, update }) {
  return (
    <div className="grid gap-6">
      <Section title="Practice Plan – for each Goal (What / When & How Often / Where)">
        {data.practicePlans.map((p, i) => (
          <div key={i} className="grid gap-3 rounded-xl border p-4 md:grid-cols-3">
            <div>
              <Label htmlFor={`pp-what-${i}`}>Goal {i + 1}: What will you practice?</Label>
              <TextArea id={`pp-what-${i}`} value={p.what} onChange={(v) => update(["practicePlans", i, "what"], v)} rows={3} placeholder="Drills, games, reps, metrics…" />
            </div>
            <div>
              <Label htmlFor={`pp-when-${i}`}>When & how often?</Label>
              <TextArea id={`pp-when-${i}`} value={p.when} onChange={(v) => update(["practicePlans", i, "when"], v)} rows={3} placeholder="Days/times per week, duration…" />
            </div>
            <div>
              <Label htmlFor={`pp-where-${i}`}>Where?</Label>
              <TextArea id={`pp-where-${i}`} value={p.where} onChange={(v) => update(["practicePlans", i, "where"], v)} rows={3} placeholder="Course, range, putting green, backyard net…" />
            </div>
          </div>
        ))}
      </Section>

      <Section title="Weekly Practice Log (1 week)">
        <div className="grid gap-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <Label htmlFor="studentName2">Name</Label>
              <Text id="studentName2" value={data.student.name} onChange={(v) => update("student.name", v)} placeholder="Your name" />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="dates2">Dates</Label>
              <Text id="dates2" value={data.student.dates} onChange={(v) => update("student.dates", v)} placeholder="Week of…" />
            </div>
          </div>

          <div className="grid gap-4">
            {daysOfWeek.map((d) => (
              <div key={d} className="rounded-xl border p-4">
                <h3 className="mb-2 font-semibold">{d}</h3>
                <div className="grid gap-3 md:grid-cols-4">
                  <div className="md:col-span-2">
                    <Label>Practice Intentions</Label>
                    <div className="mt-1 grid gap-2">
                      <Text value={data.weeklyLog[d].intentions[0]} onChange={(v) => update(["weeklyLog", d, "intentions", 0], v)} placeholder="Intention 1" />
                      <Text value={data.weeklyLog[d].intentions[1]} onChange={(v) => update(["weeklyLog", d, "intentions", 1], v)} placeholder="Intention 2" />
                    </div>
                  </div>
                  <div>
                    <Label>Comments</Label>
                    <TextArea value={data.weeklyLog[d].comments} onChange={(v) => update(["weeklyLog", d, "comments"], v)} rows={3} placeholder="Notes on how it went" />
                  </div>
                  <div>
                    <Label>Time (mins)</Label>
                    <Text value={data.weeklyLog[d].time} onChange={(v) => update(["weeklyLog", d, "time"], v)} placeholder="e.g., 45" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      <Section title="Weekly Reflection">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="grid gap-2">
            <Label>Three things that went well</Label>
            {data.reflection.threeThings.map((t, i) => (
              <Text key={i} value={t} onChange={(v) => update(["reflection", "threeThings", i], v)} placeholder={`Thing ${i + 1}`} />
            ))}
          </div>
          <div className="grid gap-2">
            <div>
              <Label>One thing that could have been better</Label>
              <Text value={data.reflection.oneBetter} onChange={(v) => update(["reflection", "oneBetter"], v)} placeholder="What could be better?" />
            </div>
            <div>
              <Label>How could you improve it?</Label>
              <TextArea value={data.reflection.improveHow} onChange={(v) => update(["reflection", "improveHow"], v)} rows={3} placeholder="Your plan for improvement" />
            </div>
          </div>
        </div>
      </Section>

      <Section title="Group/Individual Meeting 3 – Developing Your Golf Game Plan">
        <div className="grid gap-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <Label>Date of Meeting</Label>
              <Text value={data.meeting3.date} onChange={(v) => update(["meeting3", "date"], v)} placeholder="YYYY-MM-DD" />
            </div>
            <div className="md:col-span-2">
              <Label>What did you discuss?</Label>
              <TextArea value={data.meeting3.discussion} onChange={(v) => update(["meeting3", "discussion"], v)} rows={3} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <Label>Did you learn anything new?</Label>
              <TextArea value={data.meeting3.learned} onChange={(v) => update(["meeting3", "learned"], v)} rows={3} />
            </div>
            <div>
              <Label>Next steps</Label>
              <TextArea value={data.meeting3.nextSteps} onChange={(v) => update(["meeting3", "nextSteps"], v)} rows={3} />
            </div>
          </div>
          <div>
            <Label>To‑Do’s</Label>
            <div className="grid gap-2">
              {data.meeting3.todos.map((t, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Text value={t} onChange={(v) => update(["meeting3", "todos", i], v)} placeholder={`To‑Do ${i + 1}`} />
                  <button onClick={() => update(["meeting3", "todos"], data.meeting3.todos.filter((_, idx) => idx !== i))} className="rounded-lg bg-rose-50 px-3 py-2 text-rose-600 ring-1 ring-rose-200">Remove</button>
                </div>
              ))}
              <button onClick={() => update(["meeting3", "todos"], [...data.meeting3.todos, ""])} className="w-fit rounded-lg bg-emerald-600 px-4 py-2 text-white">Add To‑Do</button>
            </div>
          </div>
        </div>
      </Section>
    </div>
  );
}

function PracticeAssessmentsTab({ data, update }) {
  return (
    <div className="grid gap-6">
      <Section title="Putting Sessions (6ft, 15ft, 25ft, >40ft – 3 rounds each)">
        <SessionList
          items={data.practiceAssessments.putting}
          onChange={(items) => update(["practiceAssessments", "putting"], items)}
          renderEditor={(item, setItem) => (
            <div className="grid gap-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                <div className="md:col-span-2">
                  <Label>Date</Label>
                  <Text value={item.date || ""} onChange={(v) => setItem({ ...item, date: v })} placeholder="YYYY-MM-DD" />
                </div>
                <div className="md:col-span-2">
                  <Label>Note</Label>
                  <Text value={item.note || ""} onChange={(v) => setItem({ ...item, note: v })} placeholder="Optional" />
                </div>
              </div>
              <DistanceTable
                distances={["6 ft", "15 ft", "25 ft", ">40 ft"]}
                rows={item.rows || []}
                onChange={(rows) => setItem({ ...item, rows })}
                type="putting"
              />
            </div>
          )}
        />
      </Section>

      <Section title="Chipping Sessions (5y, 9y, 18y, >18y)">
        <SessionList
          items={data.practiceAssessments.chipping}
          onChange={(items) => update(["practiceAssessments", "chipping"], items)}
          renderEditor={(item, setItem) => (
            <div className="grid gap-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <Label>Date</Label>
                  <Text value={item.date || ""} onChange={(v) => setItem({ ...item, date: v })} placeholder="YYYY-MM-DD" />
                </div>
                <div>
                  <Label>Note</Label>
                  <Text value={item.note || ""} onChange={(v) => setItem({ ...item, note: v })} placeholder="Optional" />
                </div>
              </div>
              <DistanceTable
                distances={["5 yards", "9 yards", "18 yards", ">18 yards"]}
                rows={item.rows || []}
                onChange={(rows) => setItem({ ...item, rows })}
                type="chipping"
              />
            </div>
          )}
        />
      </Section>

      <Section title="Pitching Sessions (80y, 90y, 100y, >100y – record green hits & outcomes)">
        <SessionList
          items={data.practiceAssessments.pitching}
          onChange={(items) => update(["practiceAssessments", "pitching"], items)}
          renderEditor={(item, setItem) => (
            <div className="grid gap-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <Label>Date</Label>
                  <Text value={item.date || ""} onChange={(v) => setItem({ ...item, date: v })} placeholder="YYYY-MM-DD" />
                </div>
                <div>
                  <Label>Note</Label>
                  <Text value={item.note || ""} onChange={(v) => setItem({ ...item, note: v })} placeholder="Optional" />
                </div>
              </div>
              <PitchingTable rows={item.rows || []} onChange={(rows) => setItem({ ...item, rows })} />
            </div>
          )}
        />
      </Section>

      <Section title="Full Swing Sessions (Driver – 3 swings recommended)">
        <SessionList
          items={data.practiceAssessments.fullSwing}
          onChange={(items) => update(["practiceAssessments", "fullSwing"], items)}
          renderEditor={(item, setItem) => (
            <div className="grid gap-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div>
                  <Label>Date</Label>
                  <Text value={item.date || ""} onChange={(v) => setItem({ ...item, date: v })} placeholder="YYYY-MM-DD" />
                </div>
                <div>
                  <Label>Club Selection</Label>
                  <Text value={item.club || "Driver"} onChange={(v) => setItem({ ...item, club: v })} placeholder="Driver / 3W / …" />
                </div>
                <div>
                  <Label>Note</Label>
                  <Text value={item.note || ""} onChange={(v) => setItem({ ...item, note: v })} placeholder="Optional" />
                </div>
              </div>
              <FullSwingTable entries={item.entries || [{ distance: "", outcome: "" }, { distance: "", outcome: "" }, { distance: "", outcome: "" }]} onChange={(entries) => setItem({ ...item, entries })} />
            </div>
          )}
        />
      </Section>
    </div>
  );
}

function OnCourseTab({ data, update }) {
  const holes = useMemo(() => Array.from({ length: data.onCourse.holes }, (_, i) => i + 1), [data.onCourse.holes]);
  return (
    <div className="grid gap-6">
      <Section title="On‑Course Assessment">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <div>
            <Label>Track</Label>
            <div className="flex gap-3 pt-1">
              <Toggle id="trackC" checked={data.onCourse.track === "competitive"} onChange={(ck) => update(["onCourse", "track"], ck ? "competitive" : "social")} label="Competitive" />
              <Toggle id="trackS" checked={data.onCourse.track === "social"} onChange={(ck) => update(["onCourse", "track"], ck ? "social" : "competitive")} label="Social" />
            </div>
          </div>
          <div>
            <Label>Holes</Label>
            <select className="w-full rounded-xl border border-gray-300 px-3 py-2" value={data.onCourse.holes} onChange={(e) => update(["onCourse", "holes"], Number(e.target.value))}>
              <option value={9}>9</option>
              <option value={18}>18</option>
            </select>
          </div>
          <div>
            <Label>Player</Label>
            <Text value={data.onCourse.player} onChange={(v) => update(["onCourse", "player"], v)} placeholder="Your name" />
          </div>
          <div>
            <Label>Course</Label>
            <Text value={data.onCourse.course} onChange={(v) => update(["onCourse", "course"], v)} placeholder="Course name" />
          </div>
          <div>
            <Label>Date</Label>
            <Text value={data.onCourse.date} onChange={(v) => update(["onCourse", "date"], v)} placeholder="YYYY-MM-DD" />
          </div>
        </div>
        {data.onCourse.track === "competitive" && (
          <div className="mt-3">
            <Label>Stat tracker name (from Activity 1.3)</Label>
            <Text value={data.onCourse.statTrackerName} onChange={(v) => update(["onCourse", "statTrackerName"], v)} placeholder="e.g., Arccos, 18Birdies, Google Sheet…" />
          </div>
        )}

        <div className="mt-4 overflow-x-auto rounded-xl ring-1 ring-gray-200">
          <table className="min-w-[800px] w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-2 text-left">Hole</th>
                <th className="p-2 text-left">Score</th>
                <th className="p-2 text-left">Putts</th>
                <th className="p-2 text-left">FW Hit</th>
                <th className="p-2 text-left">GIR</th>
                <th className="p-2 text-left">Mishit FW (L/R/S/Lo)</th>
                <th className="p-2 text-left">Up & Down</th>
                <th className="p-2 text-left">Mishit App (L/R/S/Lo)</th>
                <th className="p-2 text-left">App Yds</th>
                {data.onCourse.track === "social" && (<><th className="p-2 text-left">Friend</th><th className="p-2 text-left">Friend Score</th></>)}
              </tr>
            </thead>
            <tbody>
              {holes.map((h, idx) => (
                <tr key={h} className="odd:bg-white even:bg-gray-50">
                  <td className="p-2 font-medium">{h}</td>
                  <td className="p-2"><Text value={data.onCourse.card[idx]?.score || ""} onChange={(v) => update(["onCourse", "card", idx, "score"], v)} /></td>
                  <td className="p-2"><Text value={data.onCourse.card[idx]?.putts || ""} onChange={(v) => update(["onCourse", "card", idx, "putts"], v)} /></td>
                  <td className="p-2"><input type="checkbox" className="h-5 w-5" checked={!!data.onCourse.card[idx]?.fairwayHit} onChange={(e) => update(["onCourse", "card", idx, "fairwayHit"], e.target.checked)} /></td>
                  <td className="p-2"><input type="checkbox" className="h-5 w-5" checked={!!data.onCourse.card[idx]?.greenHit} onChange={(e) => update(["onCourse", "card", idx, "greenHit"], e.target.checked)} /></td>
                  <td className="p-2"><Text value={data.onCourse.card[idx]?.mishitFairway || ""} onChange={(v) => update(["onCourse", "card", idx, "mishitFairway"], v)} placeholder="L/R/S/Lo" /></td>
                  <td className="p-2"><input type="checkbox" className="h-5 w-5" checked={!!data.onCourse.card[idx]?.upDown} onChange={(e) => update(["onCourse", "card", idx, "upDown"], e.target.checked)} /></td>
                  <td className="p-2"><Text value={data.onCourse.card[idx]?.mishitApproach || ""} onChange={(v) => update(["onCourse", "card", idx, "mishitApproach"], v)} placeholder="L/R/S/Lo" /></td>
                  <td className="p-2"><Text value={data.onCourse.card[idx]?.approachYds || ""} onChange={(v) => update(["onCourse", "card", idx, "approachYds"], v)} /></td>
                  {data.onCourse.track === "social" && (<><td className="p-2"><Text value={data.onCourse.card[idx]?.friendName || ""} onChange={(v) => update(["onCourse", "card", idx, "friendName"], v)} /></td><td className="p-2"><Text value={data.onCourse.card[idx]?.friendScore || ""} onChange={(v) => update(["onCourse", "card", idx, "friendScore"], v)} /></td></>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}

function MentalTab({ data, update }) {
  const holes = useMemo(() => Array.from({ length: data.mentalSkills.holes }, (_, i) => i + 1), [data.mentalSkills.holes]);
  return (
    <div className="grid gap-6">
      <Section title="Mental Skills Assessment Score Card">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <div><Label>Name</Label><Text value={data.mentalSkills.name} onChange={(v) => update(["mentalSkills","name"], v)} /></div>
          <div><Label>Course</Label><Text value={data.mentalSkills.course} onChange={(v) => update(["mentalSkills","course"], v)} /></div>
          <div><Label>Date</Label><Text value={data.mentalSkills.date} onChange={(v) => update(["mentalSkills","date"], v)} placeholder="YYYY-MM-DD" /></div>
          <div>
            <Label>Holes</Label>
            <select className="w-full rounded-xl border border-gray-300 px-3 py-2" value={data.mentalSkills.holes} onChange={(e) => update(["mentalSkills", "holes"], Number(e.target.value))}>
              <option value={9}>9</option><option value={18}>18</option>
            </select>
          </div>
          <div />
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl ring-1 ring-gray-200">
          <table className="min-w-[700px] w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-2 text-left">Hole</th>
                <th className="p-2 text-left">4 Rs</th>
                <th className="p-2 text-left">STAR</th>
                <th className="p-2 text-left">Personal Par</th>
                <th className="p-2 text-left">Stayed Positive</th>
                <th className="p-2 text-left">Stayed Present</th>
                <th className="p-2 text-left">Other 1</th>
                <th className="p-2 text-left">Other 2</th>
                <th className="p-2 text-left">Other 3</th>
              </tr>
            </thead>
            <tbody>
              {holes.map((h, idx) => (
                <tr key={h} className="odd:bg-white even:bg-gray-50">
                  <td className="p-2 font-medium">{h}</td>
                  {(["fourRs","star","personalPar","stayedPositive","stayedPresent"]).map((k) => (
                    <td key={k} className="p-2"><input type="checkbox" className="h-5 w-5" checked={!!data.mentalSkills.card[idx]?.[k]} onChange={(e) => update(["mentalSkills", "card", idx, k], e.target.checked)} /></td>
                  ))}
                  {[0,1,2].map((j) => (
                    <td key={j} className="p-2">
                      <div className="flex items-center gap-2">
                        <input type="checkbox" className="h-5 w-5" checked={!!data.mentalSkills.card[idx]?.other?.[j]} onChange={(e) => update(["mentalSkills","card",idx,"other",j], e.target.checked)} />
                        <input className="w-full rounded-lg border border-gray-300 px-2 py-1" placeholder="Label" value={data.mentalSkills.card[idx]?.otherLabels?.[j] || ""} onChange={(e) => update(["mentalSkills","card",idx,"otherLabels",j], e.target.value)} />
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}

// ---------------------- Reusable Editors ----------------------
function SessionList({ items, onChange, renderEditor }) {
  const add = () => onChange([...(items || []), {}]);
  const remove = (idx) => onChange((items || []).filter((_, i) => i !== idx));
  const updateIdx = (idx, updater) => {
    const clone = (items || []).slice();
    const next = typeof updater === "function" ? updater(clone[idx] || {}) : updater;
    clone[idx] = next;
    onChange(clone);
  };
  return (
    <div className="grid gap-4">
      {(items || []).map((item, idx) => (
        <div key={idx} className="rounded-xl border p-4">
          {renderEditor(item, (v) => updateIdx(idx, v))}
          <div className="mt-3 flex justify-end">
            <button onClick={() => remove(idx)} className="rounded-lg bg-rose-50 px-3 py-2 text-rose-600 ring-1 ring-rose-200">Remove Session</button>
          </div>
        </div>
      ))}
      <button onClick={add} className="w-fit rounded-xl bg-emerald-600 px-4 py-2 text-white">Add Session</button>
    </div>
  );
}

function DistanceTable({ distances, rows, onChange, type }) {
  const ensureRows = () => {
    let next = (rows || []).slice();
    distances.forEach((d, i) => {
      if (!next[i]) next[i] = { distance: d, goal: "", r1: "", r2: "", r3: "", average: "", met: false };
      else next[i].distance = d;
    });
    return next.slice(0, distances.length);
  };
  const data = ensureRows();
  const recalc = (idx) => {
    const n = [Number(data[idx].r1) || 0, Number(data[idx].r2) || 0, Number(data[idx].r3) || 0];
    const valid = n.filter(x => x > 0);
    const avg = valid.length ? (n[0] + n[1] + n[2]) / valid.length : 0;
    data[idx].average = avg ? avg.toFixed(1) : "";
    onChange([...data]);
  };
  return (
    <div className="overflow-x-auto">
      <table className="min-w-[700px] w-full text-sm ring-1 ring-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="p-2 text-left">Distance</th>
            <th className="p-2 text-left">My Goal</th>
            <th className="p-2 text-left">Round 1</th>
            <th className="p-2 text-left">Round 2</th>
            <th className="p-2 text-left">Round 3</th>
            <th className="p-2 text-left">Average</th>
            <th className="p-2 text-left">Goal Met</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={idx} className="odd:bg-white even:bg-gray-50">
              <td className="p-2 font-medium">{row.distance}</td>
              <td className="p-2"><Text value={row.goal} onChange={(v) => { row.goal = v; onChange([...data]); }} placeholder={type === "putting" ? "# of putts" : "# of shots"} /></td>
              <td className="p-2"><Text value={row.r1} onChange={(v) => { row.r1 = v; recalc(idx); }} /></td>
              <td className="p-2"><Text value={row.r2} onChange={(v) => { row.r2 = v; recalc(idx); }} /></td>
              <td className="p-2"><Text value={row.r3} onChange={(v) => { row.r3 = v; recalc(idx); }} /></td>
              <td className="p-2">{row.average}</td>
              <td className="p-2"><input type="checkbox" className="h-5 w-5" checked={!!row.met} onChange={(e) => { row.met = e.target.checked; onChange([...data]); }} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PitchingTable({ rows, onChange }) {
  const distances = ["80 yards", "90 yards", "100 yards", ">100 yards"];
  const ensureRows = () => {
    let next = (rows || []).slice();
    distances.forEach((d, i) => {
      if (!next[i]) next[i] = { distance: d, greenHit: [false, false, false], outcome: ["", "", ""] };
      else next[i].distance = d;
    });
    return next.slice(0, distances.length);
  };
  const data = ensureRows();
  return (
    <div className="overflow-x-auto">
      <table className="min-w-[700px] w-full text-sm ring-1 ring-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="p-2 text-left">Distance</th>
            <th className="p-2 text-left">Green Hit 1</th>
            <th className="p-2 text-left">Outcome 1</th>
            <th className="p-2 text-left">Green Hit 2</th>
            <th className="p-2 text-left">Outcome 2</th>
            <th className="p-2 text-left">Green Hit 3</th>
            <th className="p-2 text-left">Outcome 3</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={idx} className="odd:bg-white even:bg-gray-50">
              <td className="p-2 font-medium">{row.distance}</td>
              {[0,1,2].map((j) => (
                <React.Fragment key={j}>
                  <td className="p-2">
                    <input type="checkbox" className="h-5 w-5" checked={!!row.greenHit[j]} onChange={(e) => { row.greenHit[j] = e.target.checked; onChange([...data]); }} />
                  </td>
                  <td className="p-2">
                    <Text value={row.outcome[j]} onChange={(v) => { row.outcome[j] = v; onChange([...data]); }} placeholder="H/L/R/S/Lo" />
                  </td>
                </React.Fragment>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FullSwingTable({ entries, onChange }) {
  const set = (idx, key, val) => {
    const next = (entries || []).slice();
    next[idx] = { ...next[idx], [key]: val };
    onChange(next);
  };
  const add = () => onChange([...(entries || []), { distance: "", outcome: "" }]);
  const remove = (idx) => onChange((entries || []).filter((_, i) => i !== idx));
  return (
    <div className="grid gap-2">
      {(entries || []).map((e, i) => (
        <div key={i} className="grid grid-cols-1 items-end gap-2 md:grid-cols-6">
          <div className="md:col-span-2">
            <Label>Distance (yds)</Label>
            <Text value={e.distance || ""} onChange={(v) => set(i, "distance", v)} placeholder="e.g., 245" />
          </div>
          <div className="md:col-span-3">
            <Label>Outcome</Label>
            <Text value={e.outcome || ""} onChange={(v) => set(i, "outcome", v)} placeholder="e.g., Fairway, Push R, Low Heel, etc." />
          </div>
          <div className="md:col-span-1">
            <button onClick={() => remove(i)} className="mt-5 rounded-lg bg-rose-50 px-3 py-2 text-rose-600 ring-1 ring-rose-200">Remove</button>
          </div>
        </div>
      ))}
      <button onClick={add} className="mt-2 w-fit rounded-xl bg-emerald-600 px-4 py-2 text-white">Add Swing</button>
    </div>
  );
}

// ====================== Coach Dashboard & Helpers ======================
function CoachTab({ data, update }) {
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState([]); // {timestamp,name,payloadJSON}
  const [error, setError] = useState("");
  const [selectedWeek, setSelectedWeek] = useState("All"); // e.g., 2025-W41
  const [studentFilter, setStudentFilter] = useState("");
  const [activeStudent, setActiveStudent] = useState(null); // name string

  const fetchCsv = async () => {
    try {
      setLoading(true); setError("");
      const url = data.config.submissionsCsvUrl;
      if (!url) { setError("Please paste a Published CSV URL."); setLoading(false); return; }
      const res = await fetch(url);
      const text = await res.text();
      const parsed = parseCSV(text);
      const jsonCol = Math.max(1, Number(data.config.jsonColumnIndex || 4)) - 1;
      const nameCol = 1; // Column B
      const timeCol = 0; // Column A
      const cleaned = parsed.slice(1).filter(r => r[jsonCol]).map(r => ({ timestamp: r[timeCol], name: r[nameCol], payloadJSON: r[jsonCol] }));
      setRows(cleaned);
    } catch (e) {
      console.error(e);
      setError("Could not fetch/parse CSV. Check that it is published to the web and accessible.");
    } finally { setLoading(false); }
  };

  const allWeeks = useMemo(() => {
    const set = new Set();
    rows.forEach(r => { const wk = weekKey(r.timestamp); if (wk) set.add(wk); });
    return ["All", ...Array.from(set).sort()];
  }, [rows]);

  const summaries = useMemo(() => summarizeRows(rows, selectedWeek, studentFilter), [rows, selectedWeek, studentFilter]);

  const openDetail = (name) => setActiveStudent(name);
  const closeDetail = () => setActiveStudent(null);

  const lastSubmission = useMemo(() => {
    if (!activeStudent) return null;
    const filtered = rows.filter(r => (r.name || "").trim() === activeStudent.trim())
      .sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp));
    if (!filtered.length) return null;
    try { return JSON.parse(filtered[0].payloadJSON); } catch { return null; }
  }, [activeStudent, rows]);

  return (
    <div className="grid gap-6">
      <Section title="Coach Setup">
        <div className="grid gap-3 md:grid-cols-2">
          <div><Label>Apps Script Web App URL (for submissions)</Label><Text value={data.config.submitUrl} onChange={(v) => update(["config","submitUrl"], v)} placeholder="https://script.google.com/macros/s/.../exec" /></div>
          <div><Label>Published CSV URL (Submissions sheet)</Label><Text value={data.config.submissionsCsvUrl} onChange={(v) => update(["config","submissionsCsvUrl"], v)} placeholder="https://docs.google.com/spreadsheets/d/e/.../pub?output=csv" /></div>
          <div><Label>JSON Column (1-based)</Label><Text value={String(data.config.jsonColumnIndex)} onChange={(v) => update(["config","jsonColumnIndex"], Number(v)||4)} /></div>
          <div className="flex items-end gap-2">
            <button onClick={fetchCsv} className="rounded-xl bg-emerald-600 px-4 py-2 text-white">Load Submissions</button>
            {loading && <span className="text-sm text-gray-500">Loading…</span>}
          </div>
        </div>
        {error && <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-2 text-rose-700">{error}</div>}
      </Section>

      <Section title="Filters">
        <div className="grid gap-3 md:grid-cols-3">
          <div>
            <Label>Week</Label>
            <select className="w-full rounded-xl border border-gray-300 px-3 py-2" value={selectedWeek} onChange={(e)=>setSelectedWeek(e.target.value)}>
              {allWeeks.map(w => <option key={w} value={w}>{w}</option>)}
            </select>
          </div>
          <div className="md:col-span-2">
            <Label>Student filter (optional)</Label>
            <Text value={studentFilter} onChange={setStudentFilter} placeholder="Type a name to filter" />
          </div>
        </div>
      </Section>

      <Section title="Summary – Practice Minutes by Student" actions={<span className="text-sm text-gray-500">{summaries.count} submissions</span>}>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={summaries.chartData} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" angle={-15} textAnchor="end" height={60} interval={0} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="practiceMinutes" name="Practice Minutes" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Section>

      <Section title="Key Stats Table (FW%, GIR%, Avg Putts)">
        <div className="overflow-x-auto">
          <table className="min-w-[700px] w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-2 text-left">Student</th>
                <th className="p-2 text-left">Submissions</th>
                <th className="p-2 text-left">Practice Minutes</th>
                <th className="p-2 text-left">FW%</th>
                <th className="p-2 text-left">GIR%</th>
                <th className="p-2 text-left">Avg Putts</th>
                <th className="p-2 text-left">Details</th>
              </tr>
            </thead>
            <tbody>
              {summaries.rows.map((r) => (
                <tr key={r.name} className="odd:bg-white even:bg-gray-50">
                  <td className="p-2 font-medium">{r.name}</td>
                  <td className="p-2">{r.submissions}</td>
                  <td className="p-2">{r.practiceMinutes}</td>
                  <td className="p-2">{isNaN(r.fwPct) ? "–" : `${r.fwPct.toFixed(0)}%`}</td>
                  <td className="p-2">{isNaN(r.girPct) ? "–" : `${r.girPct.toFixed(0)}%`}</td>
                  <td className="p-2">{isNaN(r.avgPutts) ? "–" : r.avgPutts.toFixed(2)}</td>
                  <td className="p-2"><button className="rounded-lg bg-white px-3 py-1 ring-1 ring-gray-300 hover:bg-gray-50" onClick={()=>openDetail(r.name)}>Open</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {activeStudent && (
        <Section title={`Detail – ${activeStudent}`} actions={<button className="rounded-lg bg-white px-3 py-1 ring-1 ring-gray-300" onClick={closeDetail}>Close</button>}>
          {!lastSubmission && <div className="text-sm text-gray-600">No parsed submission.</div>}
          {lastSubmission && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border p-4">
                <h3 className="mb-2 font-semibold">Latest Weekly Minutes</h3>
                <ul className="text-sm list-disc pl-5">
                  {Object.entries(lastSubmission.data?.weeklyLog || {}).map(([day, obj]) => (
                    <li key={day}>{day}: {Number(obj?.time || 0)} mins</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border p-4">
                <h3 className="mb-2 font-semibold">Goals</h3>
                <ol className="text-sm list-decimal pl-5">
                  {(lastSubmission.data?.goals || []).map((g, i) => (
                    <li key={i}><span className="font-medium">{g?.title || "(no goal)"}</span></li>
                  ))}
                </ol>
              </div>
              <div className="md:col-span-2 rounded-xl border p-4">
                <h3 className="mb-2 font-semibold">On‑Course Snapshot</h3>
                <div className="grid gap-3 md:grid-cols-3 text-sm">
                  <div>FW%: {pctFromCard(lastSubmission.data?.onCourse?.card, 'fairwayHit')}</div>
                  <div>GIR%: {pctFromCard(lastSubmission.data?.onCourse?.card, 'greenHit')}</div>
                  <div>Avg Putts: {avgPuttsFromCard(lastSubmission.data?.onCourse?.card)}</div>
                </div>
              </div>
            </div>
          )}
        </Section>
      )}
    </div>
  );
}

// --------- CSV parsing ---------
function parseCSV(text) {
  const rows = []; let cur = []; let val = ""; let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') { if (text[i + 1] === '"') { val += '"'; i++; } else { inQuotes = false; } }
      else { val += c; }
    } else {
      if (c === '"') inQuotes = true;
      else if (c === ',') { cur.push(val); val = ""; }
      else if (c === '\n') { cur.push(val); rows.push(cur); cur = []; val = ""; }
      else if (c === '\r') { /* ignore */ }
      else { val += c; }
    }
  }
  if (val.length || cur.length) { cur.push(val); rows.push(cur); }
  return rows;
}

// --------- Aggregations ---------
function toNumber(x) { const n = Number(String(x ?? '').trim()); return isNaN(n) ? 0 : n; }

function weekKey(ts) {
  const d = new Date(ts); if (isNaN(d)) return null;
  const year = d.getFullYear();
  const oneJan = new Date(year, 0, 1);
  const dayOfYear = Math.floor((d - oneJan) / 86400000) + 1;
  const week = Math.ceil((dayOfYear + oneJan.getDay()) / 7);
  return `${year}-W${String(week).padStart(2,'0')}`;
}

function summarizeRows(rows, selectedWeek = "All", studentFilter = "") {
  const byName = new Map(); let counted = 0;
  for (const r of rows) {
    const wk = weekKey(r.timestamp) || "";
    if (selectedWeek !== "All" && wk !== selectedWeek) continue;
    if (studentFilter && !String(r.name||"").toLowerCase().includes(studentFilter.toLowerCase())) continue;
    counted++;
    let payload; try { payload = JSON.parse(r.payloadJSON); } catch { continue; }
    const name = (payload.studentName || r.name || "Unknown").trim();
    const weekly = payload.data?.weeklyLog || {};
    const onCourse = payload.data?.onCourse || {};
    let minutes = 0; Object.values(weekly).forEach((d) => { minutes += toNumber(d?.time || 0); });
    let fwTotal = 0, fwHits = 0, girTotal = 0, girHits = 0, puttSum = 0, puttCount = 0;
    (onCourse.card || []).forEach((h) => {
      if (h && (h.fairwayHit !== undefined)) { fwTotal += 1; if (h.fairwayHit) fwHits += 1; }
      if (h && (h.greenHit !== undefined)) { girTotal += 1; if (h.greenHit) girHits += 1; }
      if (h && h.putts !== undefined && h.putts !== "") { puttSum += toNumber(h.putts); puttCount += 1; }
    });
    const entry = byName.get(name) || { name, submissions: 0, practiceMinutes: 0, fwHits: 0, fwTotal: 0, girHits: 0, girTotal: 0, puttSum: 0, puttCount: 0 };
    entry.submissions += 1;
    entry.practiceMinutes += minutes;
    entry.fwHits += fwHits; entry.fwTotal += fwTotal;
    entry.girHits += girHits; entry.girTotal += girTotal;
    entry.puttSum += puttSum; entry.puttCount += puttCount;
    byName.set(name, entry);
  }
  const rowsOut = Array.from(byName.values()).map((e) => ({
    name: e.name,
    submissions: e.submissions,
    practiceMinutes: e.practiceMinutes,
    fwPct: e.fwTotal ? (100 * e.fwHits / e.fwTotal) : NaN,
    girPct: e.girTotal ? (100 * e.girHits / e.girTotal) : NaN,
    avgPutts: e.puttCount ? (e.puttSum / e.puttCount) : NaN,
  }));
  rowsOut.sort((a,b)=> b.practiceMinutes - a.practiceMinutes);
  return { rows: rowsOut, chartData: rowsOut.map(({name, practiceMinutes}) => ({ name, practiceMinutes })), count: counted };
}

// Small helpers for detail card
function pctFromCard(card, key) {
  const arr = Array.isArray(card) ? card : [];
  let tot = 0, hits = 0;
  arr.forEach(h => { if (h && key in h) { tot++; if (h[key]) hits++; } });
  if (!tot) return '–';
  return `${Math.round((100*hits)/tot)}%`;
}
function avgPuttsFromCard(card) {
  const arr = Array.isArray(card) ? card : [];
  let sum = 0, c = 0; arr.forEach(h => { if (h && h.putts !== undefined && h.putts !== "") { sum += toNumber(h.putts); c++; } });
  return c ? (sum/c).toFixed(2) : '–';
}
