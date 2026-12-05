import { LocationPanel, LocalAnswer, useLocationProfile } from "@/components/location-profile";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  BookOpen,
  Check,
  ChevronRight,
  Moon,
  Sun,
  Volume2,
  X,
} from "lucide-react";
import {
  bank,
  rules,
  outcome,
  practiceQueue,
  shuffled,
  SOURCES,
  CHECKED,
  type Version,
  type History,
  type CivicsQuestion,
} from "@/lib/civics";

type Mode = "practice" | "test" | "challenge";
type Session = {
  mode: Mode;
  ids: string[];
  answers: boolean[];
  revealed: boolean;
  done: boolean;
};
type Saved = {
  version: Version | null;
  special: boolean;
  history: History;
  tests: {
    version: Version;
    special: boolean;
    passed: boolean;
    date: string;
  }[];
  challenges: Record<string, string[]>;
};
const INITIAL: Saved = {
  version: null,
  special: false,
  history: {},
  tests: [],
  challenges: {},
};
function load(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem("civicprep.v2") || "null");
    if (
      s &&
      (s.version === null || s.version === "2008" || s.version === "2025") &&
      typeof s.special === "boolean" &&
      s.history &&
      Array.isArray(s.tests) &&
      s.challenges
    )
      return s;
  } catch {
    /* A blocked or invalid store should not block studying. */
  }
  return INITIAL;
}

export default function CivicPrep() {
  const [saved, setSaved] = useState<Saved>(load);
  const [session, setSession] = useState<Session | null>(null);
  const [location, navigate] = useLocation();
  const [focus, setFocus] = useState("all");
  const [setupPrompt, setSetupPrompt] = useState("");
  const [locationPrompt, setLocationPrompt] = useState("");
  const { ready: locationReady } = useLocationProfile();
  const [storageError, setStorageError] = useState(false);
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem("civicprep.theme") === "dark";
    } catch {
      return false;
    }
  });
  const heading = useRef<HTMLHeadingElement>(null);
  const main = useRef<HTMLElement>(null);
  const hasMounted = useRef(false);
  const version = saved.version;
  const questions = version ? bank(version, saved.special) : [];
  const r = rules(version || "2008", saved.special);
  const track = `${version}:${saved.special ? "special" : "standard"}`;
  const question = session
    ? questions.find((q) => q.id === session.ids[session.answers.length])
    : undefined;
  const stats = questions.map((q) => saved.history[q.id]).filter(Boolean);
  const attempts = stats.reduce((n, h) => n + h.attempts, 0);
  const correct = stats.reduce((n, h) => n + h.correct, 0);
  const missed = questions.filter((q) => saved.history[q.id]?.missed);
  const tests = saved.tests.filter(
    (t) => t.version === version && t.special === saved.special,
  );
  const covered = saved.challenges[track] || [];
  const categories = Array.from(new Set(questions.map((q) => q.category)));
  const filtered =
    focus === "missed"
      ? missed
      : focus === "all"
        ? questions
        : questions.filter((q) => q.category === focus);

  useEffect(() => {
    try {
      localStorage.setItem("civicprep.v2", JSON.stringify(saved));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [saved]);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem("civicprep.theme", dark ? "dark" : "light");
    } catch {
      /* Optional preference */
    }
  }, [dark]);
  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }
    heading.current?.focus();
    window.scrollTo(0, 0);
  }, [location, session?.answers.length, session?.done]);
  useEffect(() => {
    if (session && location !== `/${session.mode}`) {
      setSession(null);
      window.speechSynthesis?.cancel();
    }
  }, [location]);
  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
    };
  }, []);

  useEffect(() => {
    if (locationReady) setLocationPrompt("");
  }, [locationReady]);

  function requestLocation() {
    home();
    setSetupPrompt("");
    setLocationPrompt("Choose your state and county first, or continue without a location.");
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const input = document.getElementById("first-location-choice");
        input?.focus({ preventScroll: true });
        document.getElementById("location-title")?.scrollIntoView({ block: "center" });
      }),
    );
  }
  function requestSetup(
    message = "Choose your filing period, then tap Start test.",
  ) {
    home();
    setSetupPrompt(message);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const choice = document.getElementById("first-filing-choice");
        choice?.focus({ preventScroll: true });
        document
          .getElementById("version-title")
          ?.scrollIntoView({ block: "center" });
      }),
    );
  }
  function start(mode: Mode) {
    if (!locationReady) {
      requestLocation();
      return;
    }
    if (!version) {
      requestSetup();
      return;
    }
    window.speechSynthesis?.cancel();
    let queue: CivicsQuestion[];
    if (mode === "test") queue = shuffled(questions).slice(0, r.max);
    else if (mode === "challenge")
      queue = shuffled(questions.filter((q) => !covered.includes(q.id))).slice(
        0,
        10,
      );
    else queue = practiceQueue(filtered, saved.history);
    if (!queue.length) return;
    setSession({
      mode,
      ids: queue.map((q) => q.id),
      answers: [],
      revealed: false,
      done: false,
    });
    navigate(`/${mode}`);
  }
  function home() {
    window.speechSynthesis?.cancel();
    setSession(null);
    navigate("/");
  }
  function selectVersion(v: Version | null) {
    setSetupPrompt("");
    setSaved((s) => ({ ...s, version: v }));
    setFocus("all");
    setSession(null);
    navigate("/");
  }
  function grade(isCorrect: boolean) {
    if (!question || !session || !session.revealed || session.done || !version)
      return;
    window.speechSynthesis?.cancel();
    const answers = [...session.answers, isCorrect];
    const result =
      session.mode === "test" ? outcome(version, saved.special, answers) : null;
    const done = !!result || answers.length === session.ids.length;
    setSaved((s) => {
      const old = s.history[question.id] || {
        attempts: 0,
        correct: 0,
        missed: false,
      };
      return {
        ...s,
        history: {
          ...s.history,
          [question.id]: {
            attempts: old.attempts + 1,
            correct: old.correct + Number(isCorrect),
            missed: !isCorrect,
          },
        },
        challenges:
          session.mode === "challenge"
            ? {
                ...s.challenges,
                [track]: Array.from(
                  new Set([...(s.challenges[track] || []), question.id]),
                ),
              }
            : s.challenges,
        tests:
          session.mode === "test" && done
            ? [
                ...s.tests,
                {
                  version,
                  special: s.special,
                  passed: result === "passed",
                  date: new Date().toISOString(),
                },
              ].slice(-100)
            : s.tests,
      };
    });
    setSession({ ...session, answers, revealed: false, done });
  }
  function speak() {
    if (!question || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(question.text);
    speech.lang = "en-US";
    speech.rate = 0.85;
    window.speechSynthesis.speak(speech);
  }

  const isStudyPath = ["/practice", "/test", "/challenge"].includes(location);
  return (
    <div className="civic-app">
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus({ preventScroll: true });
          main.current?.scrollIntoView({ block: "start" });
        }}
      >
        Skip to content
      </a>
      <header className="site-header">
        <div className="header-inner">
          <Link href="/" onClick={home} className="brand">
            <span className="brand-mark">
              <BookOpen size={25} />
            </span>
            <span>
              CivicPrep<small>Your citizenship study companion</small>
            </span>
          </Link>
          <nav aria-label="Main navigation">
            <button onClick={() => start("test")}>New test</button>
            <button
              onClick={() => {
                if (!version) {
                  requestSetup(
                    "Choose your filing period to view progress for that test.",
                  );
                  return;
                }
                home();
                setTimeout(
                  () =>
                    document.getElementById("study-stats")?.scrollIntoView(),
                  0,
                );
              }}
            >
              Stats
            </button>
            <button
              onClick={() => {
                if (!version) {
                  requestSetup(
                    "Choose your filing period to review questions for that test.",
                  );
                  return;
                }
                home();
                setFocus("missed");
                setTimeout(
                  () =>
                    document.getElementById("study-practice")?.scrollIntoView(),
                  0,
                );
              }}
            >
              Review
            </button>
            <button
              onClick={home}
              className={location === "/" ? "nav-active" : ""}
            >
              Study home
            </button>
            <button
              onClick={() => {
                setSession(null);
                navigate("/sources");
              }}
            >
              Sources & guidance
            </button>
            <button
              className="theme-button"
              onClick={() => setDark(!dark)}
              aria-label={dark ? "Use light theme" : "Use dark theme"}
            >
              {dark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </nav>
        </div>
      </header>
      <main id="main" ref={main} tabIndex={-1} className="study-shell">
        {storageError && (
          <p className="notice" role="status">
            Your browser cannot save progress. You can keep studying during this
            visit.
          </p>
        )}
        {location === "/sources" ? (
          <section className="source-page">
            <h1 ref={heading} tabIndex={-1}>
              Know what to study.
            </h1>
            <p className="lede">
              Your filing date determines your test version. Your interview date
              determines which officials to name.
            </p>
            <Guidance />
            <h2>Official question banks</h2>
            <p>
              <a href={SOURCES["2008"]}>2008 test: 100 questions (PDF)</a>
            </p>
            <p>
              <a href={SOURCES["2025"]}>2025 test: 128 questions (PDF)</a>
            </p>
            <h2>Answers that can change</h2>
            <p>
              Federal answers were checked against{" "}
              <a href={SOURCES.updates}>USCIS Test Updates</a> on {CHECKED}. The
              USCIS page displays a review date of September 18, 2025. Check
              again before your interview.
            </p>
            <p>
              President: Donald J. Trump. Vice President: JD Vance. Speaker:
              Mike Johnson. Chief Justice: John Roberts. The 2008 bank also
              lists nine Supreme Court justices and the Republican Party for the
              President’s party.
            </p>
            <p>
              Senators, representative, governor and capital depend on where you
              live. Set your location to study the relevant answers. If your
              county spans districts, confirm your House district before
              selecting it. Find your officials through{" "}
              <a href="https://www.senate.gov/senators/">the Senate</a>,{" "}
              <a href="https://www.house.gov/representatives/find-your-representative">
                the House
              </a>{" "}
              and{" "}
              <a href="https://www.usa.gov/states-and-territories">
                your state or territory
              </a>
              .
            </p>
            <h2>What this practice covers</h2>
            <p>
              This is an independent study aid for the civics portion. The real
              test is oral. Self-assessed results are practice feedback and
              cannot predict an interview outcome. English speaking, reading and
              writing requirements are separate.
            </p>
            <p>
              For English exemptions, disability exceptions, interpreter
              requirements and special consideration, use the{" "}
              <a href={SOURCES.rules}>USCIS policy manual</a>. At filing, people
              age 65 or older with at least 20 years as a lawful permanent
              resident qualify for a designated 20-question bank, with 6 correct
              out of up to 10 required.
            </p>
            <h2>Your progress stays in this browser</h2>
            <p>
              This study flow does not require an account or send answers to a
              server. Progress and preferences use browser storage. Clearing
              browser data removes them. Earlier server-session progress is not
              imported.
            </p>
            <button
              className="secondary-button"
              onClick={() => {
                setSaved({ ...INITIAL });
                setFocus("all");
                setSession(null);
                navigate("/");
              }}
            >
              Clear saved study progress
            </button>
          </section>
        ) : !isStudyPath ? (
          <>
            <section className="welcome start-welcome">
              <div>
                <h1 ref={heading} tabIndex={-1}>
                  Practice for your civics test.
                </h1>
                <p className="lede">
                  Set your location, then choose your N-400 filing period.
                </p>
              </div>
            </section>
            <LocationPanel prompt={locationPrompt} />
            <section className="version-panel" aria-labelledby="version-title">
              <div>
                <h2 id="version-title">2. When did you file Form N-400?</h2>
                <p>Your filing date determines the question bank.</p>
              </div>
              <div
                className="version-choices"
                role="group"
                aria-label="N-400 filing date"
              >
                <button
                  id="first-filing-choice"
                  aria-pressed={version === "2008"}
                  onClick={() => selectVersion("2008")}
                >
                  <span>Before October 20, 2025</span>
                  <strong>
                    2008 test <small>100 questions</small>
                  </strong>
                  {version === "2008" && <Check size={20} />}
                </button>
                <button
                  aria-pressed={version === "2025"}
                  onClick={() => selectVersion("2025")}
                >
                  <span>On or after October 20, 2025</span>
                  <strong>
                    2025 test <small>128 questions</small>
                  </strong>
                  {version === "2025" && <Check size={20} />}
                </button>
              </div>
              {setupPrompt && (
                <p className="setup-prompt" role="status">
                  {setupPrompt}
                </p>
              )}
              <button
                className="primary-button start-test-button"
                onClick={() => start("test")}
              >
                Start test
                {version
                  ? ` · ${version}${saved.special ? " · 65/20" : ""}`
                  : ""}
              </button>
              <details>
                <summary>
                  Not sure, or eligible for special consideration?
                </summary>
                <p>
                  Check the filing date on your N-400 records and{" "}
                  <a href={SOURCES.updates}>USCIS test guidance</a>. You can
                  explore either bank here.
                </p>
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={saved.special}
                    onChange={(e) => {
                      setSaved((s) => ({ ...s, special: e.target.checked }));
                      setSession(null);
                      setFocus("all");
                    }}
                  />
                  Use the 65/20 bank: age 65+ and at least 20 years as a lawful
                  permanent resident at filing.
                </label>
                <p>
                  The special bank has 20 marked questions for your test
                  version. You need 6 correct out of up to 10. Other exemptions
                  have different rules; <a href={SOURCES.rules}>check USCIS</a>.
                </p>
              </details>
            </section>
            {version ? (
              <>
                <div className="track-line">
                  <strong>
                    {version} test
                    {saved.special ? " · 65/20 consideration" : ""}
                  </strong>
                  <span>
                    {questions.length} study questions · {r.pass} correct to
                    pass · up to {r.max} asked
                  </span>
                </div>
                <section
                  id="study-practice"
                  className="study-options"
                  aria-label="Study modes"
                >
                  <article className="practice-feature">
                    <BookOpen size={28} />
                    <h2>Build your recall.</h2>
                    <p>
                      Say your answer aloud. Reveal the official answers, then
                      check yourself. Questions you miss come first.
                    </p>
                    <label htmlFor="practice-focus">Practice focus</label>
                    <select
                      id="practice-focus"
                      value={focus}
                      onChange={(e) => setFocus(e.target.value)}
                    >
                      <option value="all">All topics</option>
                      <option value="missed">
                        Questions to revisit ({missed.length})
                      </option>
                      {categories.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                    <button
                      className="primary-button"
                      onClick={() => start("practice")}
                      disabled={!filtered.length}
                    >
                      Start practice <ChevronRight size={20} />
                    </button>
                    {!filtered.length && (
                      <p className="quiet">
                        No questions to revisit. Choose another focus.
                      </p>
                    )}
                  </article>
                  <div className="other-modes">
                    <article>
                      <h2>Rehearse the interview.</h2>
                      <p>
                        An oral-style, self-checked simulation. Stops at{" "}
                        {r.pass} correct or {r.fail} missed answers, just like
                        the civics test.
                      </p>
                      <button
                        className="secondary-button"
                        onClick={() => start("test")}
                      >
                        Start simulation <ChevronRight size={18} />
                      </button>
                    </article>
                    <article>
                      <h2>Cover the whole bank.</h2>
                      <p>
                        Study every question in rounds of up to 10. Your place
                        is saved after each answer.
                      </p>
                      <p className="coverage">
                        {covered.length} of {questions.length} covered
                      </p>
                      <progress
                        aria-label="Bank coverage"
                        max={questions.length}
                        value={covered.length}
                      />
                      {covered.length < questions.length ? (
                        <button
                          className="text-button"
                          onClick={() => start("challenge")}
                        >
                          {covered.length
                            ? "Continue challenge"
                            : "Start challenge"}{" "}
                          <ChevronRight size={18} />
                        </button>
                      ) : (
                        <button
                          className="text-button"
                          onClick={() =>
                            setSaved((s) => ({
                              ...s,
                              challenges: { ...s.challenges, [track]: [] },
                            }))
                          }
                        >
                          Start a new challenge cycle
                        </button>
                      )}
                    </article>
                  </div>
                </section>
                <section id="study-stats" className="progress-section">
                  <h2>Your practice is adding up.</h2>
                  <div className="stat-grid">
                    <div>
                      <strong>
                        {stats.length}
                        <small>/{questions.length}</small>
                      </strong>
                      <span>Questions practiced</span>
                    </div>
                    <div>
                      <strong>
                        {attempts
                          ? Math.round((correct / attempts) * 100) + "%"
                          : "—"}
                      </strong>
                      <span>Self-checked recall</span>
                    </div>
                    <div>
                      <strong>{missed.length}</strong>
                      <span>Questions to revisit</span>
                    </div>
                    <div>
                      <strong>
                        {tests.length
                          ? tests.filter((t) => t.passed).length +
                            "/" +
                            tests.length
                          : "—"}
                      </strong>
                      <span>Simulations passed</span>
                    </div>
                  </div>
                  <p className="quiet">
                    Saved on this browser. Question recall is separate for each
                    bank; simulation and challenge progress also respect your
                    65/20 selection.
                  </p>
                  {tests.length > 0 && (
                    <details>
                      <summary>Recent simulations</summary>
                      <ul>
                        {tests
                          .slice(-5)
                          .reverse()
                          .map((t, i) => (
                            <li key={i}>
                              {new Date(t.date).toLocaleDateString()} —{" "}
                              {t.passed ? "Passed" : "Keep practicing"}{" "}
                              (self-assessed)
                            </li>
                          ))}
                      </ul>
                    </details>
                  )}
                </section>
              </>
            ) : (
              <p className="choose-prompt">
                Choose a filing period above to see your study options.
              </p>
            )}
            <aside className="source-strip">
              <strong>Study the answers that apply to you.</strong>
              <p>
                Officials can change. Local answers depend on where you live.{" "}
                <Link href="/sources">See sources and guidance</Link>.
              </p>
              <small>USCIS sources checked {CHECKED}.</small>
            </aside>
          </>
        ) : !version ? (
          <section>
            <h1 ref={heading} tabIndex={-1}>
              Choose your test first.
            </h1>
            <p>
              Your N-400 filing date determines which question bank to study.
            </p>
            <button className="primary-button" onClick={home}>
              Choose test version
            </button>
          </section>
        ) : !session ? (
          <section className="session-start">
            <h1 ref={heading} tabIndex={-1}>
              {location === "/test"
                ? "Ready to rehearse?"
                : location === "/challenge"
                  ? "Cover your question bank."
                  : "Ready for a little practice?"}
            </h1>
            <p>
              {version} test{saved.special ? ", 65/20 bank" : ""}. Say answers
              aloud, reveal the official answers, and check yourself honestly.
              This is self-assessed practice.
            </p>
            <button
              className="primary-button"
              onClick={() => start(location.slice(1) as Mode)}
            >
              Begin session
            </button>
            <button className="text-button" onClick={home}>
              Back to study home
            </button>
          </section>
        ) : session.done ? (
          <section className="session-summary">
            <span className="roundel">
              <Check size={30} />
            </span>
            <h1 ref={heading} tabIndex={-1}>
              {session.mode === "test"
                ? outcome(version, saved.special, session.answers) === "passed"
                  ? "A strong rehearsal."
                  : "Keep building your recall."
                : "One step closer."}
            </h1>
            <p className="lede">
              {session.answers.filter(Boolean).length} correct out of{" "}
              {session.answers.length} answered.
            </p>
            <p>
              {session.mode === "test"
                ? `Self-assessed ${outcome(version, saved.special, session.answers) === "passed" ? "pass" : "result: keep practicing"}. The real interview is assessed by a USCIS officer.`
                : "Your progress is saved. Questions you missed are ready for focused review."}
            </p>
            <div className="summary-actions">
              <button className="primary-button" onClick={home}>
                Back to study home
              </button>
              {session.mode !== "challenge" && (
                <button
                  className="secondary-button"
                  onClick={() => start(session.mode)}
                >
                  Practice again
                </button>
              )}
            </div>
            <h2>Review this session</h2>
            {session.ids.slice(0, session.answers.length).map((id, i) => {
              const q = questions.find((q) => q.id === id)!;
              return (
                <details key={id}>
                  <summary>
                    <span
                      className={
                        session.answers[i] ? "correct-label" : "missed-label"
                      }
                    >
                      {session.answers[i] ? "Recalled" : "Revisit"}
                    </span>{" "}
                    {q.text}
                  </summary>
                  <Answers question={q} />
                </details>
              );
            })}
          </section>
        ) : question ? (
          <section className="question-stage">
            <div className="session-bar">
              <button onClick={home} className="text-button">
                End session
              </button>
              <span>
                {version}
                {saved.special ? " · 65/20" : ""} ·{" "}
                {session.mode === "test"
                  ? "Simulation"
                  : session.mode === "challenge"
                    ? "Challenge"
                    : "Practice"}
              </span>
            </div>
            <div className="question-progress">
              <span>
                Question {session.answers.length + 1} of {session.ids.length}
                {session.mode === "test" ? " maximum" : ""}
              </span>
              <span>{session.answers.filter(Boolean).length} recalled</span>
            </div>
            <progress
              value={session.answers.length}
              max={session.ids.length}
              aria-label="Session progress"
            />
            <article className="recall-card">
              <span className="topic">
                {question.category} / {question.section}
              </span>
              <h1 ref={heading} tabIndex={-1}>
                {question.text}
              </h1>
              <p className="oral-prompt">
                Say your answer aloud before revealing it. Give the number of
                answers the question asks for.
              </p>
              {"speechSynthesis" in window && (
                <button className="text-button listen" onClick={speak}>
                  <Volume2 size={19} /> Listen to question
                </button>
              )}
              {question.dynamic && (
                <p className="dynamic-notice">
                  {question.local
                    ? "This answer depends on where you live. Check your own officials before scoring."
                    : `This answer can change. Checked ${CHECKED}; verify again before your interview.`}
                </p>
              )}
              {!session.revealed ? (
                <button
                  className="primary-button reveal-button"
                  onClick={() => setSession({ ...session, revealed: true })}
                >
                  Reveal official answers
                </button>
              ) : (
                <div className="answer-panel" aria-live="polite">
                  <Answers question={question} />
                  <p className="self-check-label">
                    Did you give a correct answer, with enough items?
                  </p>
                  <div className="grade-buttons">
                    <button
                      onClick={() => grade(false)}
                      className="secondary-button"
                    >
                      <X size={19} /> Need more practice
                    </button>
                    <button
                      onClick={() => grade(true)}
                      className="primary-button"
                    >
                      <Check size={19} /> I recalled it
                    </button>
                  </div>
                </div>
              )}
            </article>
            <p className="quiet session-footnote">
              {session.mode === "test"
                ? `Self-assessed oral rehearsal. No timer or backtracking. Stops at ${r.pass} correct or ${r.fail} missed.`
                : "Keep going at your own pace. Missed questions return in focused practice."}
            </p>
          </section>
        ) : (
          <section>
            <h1>Challenge complete.</h1>
            <button onClick={home} className="primary-button">
              Back to study home
            </button>
          </section>
        )}
      </main>
      <footer className="site-footer">
        <p>CivicPrep · Independent, free civics practice.</p>
        <p>
          Not affiliated with USCIS.{" "}
          <Link href="/sources">Official sources & browser storage</Link>
        </p>
      </footer>
    </div>
  );
}
function Answers({ question: q }: { question: CivicsQuestion }) {
  return (
    <div className="official-answers">
      <h2>{q.local ? "USCIS location guidance" : "USCIS accepted answers"}</h2>
      <LocalAnswer question={q} />
      <ul>
        {q.answers.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>
      {q.local && (
        <p>
          Use the answer for your own state, district or territory.{" "}
          <a href={SOURCES.updates}>Check USCIS and find your officials</a>. If
          you cannot confirm your answer, choose “Need more practice.”
        </p>
      )}
      <a
        className="answer-source"
        href={q.dynamic ? SOURCES.updates : SOURCES[q.version as Version]}
      >
        Source: USCIS {q.version} question {q.number}
        {q.dynamic ? " · checked " + CHECKED : ""}
      </a>
    </div>
  );
}
function Guidance() {
  return (
    <div className="guidance">
      <p>
        <strong>Filed before October 20, 2025:</strong> 2008 test. 100
        questions; up to 10 asked. Stops at 6 correct or 5 incorrect.
      </p>
      <p>
        <strong>Filed on or after October 20, 2025:</strong> 2025 test. 128
        questions; up to 20 asked. Stops at 12 correct or 9 incorrect.
      </p>
      <p>
        <a href={SOURCES.updates}>USCIS filing-date guidance</a> ·{" "}
        <a href={SOURCES.rules}>Official testing rules</a>
      </p>
    </div>
  );
}
