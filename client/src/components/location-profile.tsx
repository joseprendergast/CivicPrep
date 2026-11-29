import zipStates from "@/data/zip-states.json";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import locations from "@/data/locations.json";
import type { CivicsQuestion } from "@/lib/civics";
type Profile = { state: string; county: string; zip: string };
const EMPTY: Profile = { state: "", county: "", zip: "" };
const Context = createContext({
  profile: EMPTY,
  setProfile: (_p: Profile) => {},
  storageError: false,
});
export function LocationProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile>(() => {
    try {
      const p = JSON.parse(
        localStorage.getItem("civicprep.location") || "null",
      );
      if (p && locations.some((s) => s.code === p.state))
        return {
          state: p.state,
          county: typeof p.county === "string" ? p.county.slice(0, 100) : "",
          zip: /^\d{5}$/.test(p.zip) ? p.zip : "",
        };
    } catch {}
    return EMPTY;
  });
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem("civicprep.location", JSON.stringify(profile));
    } catch {
      setStorageError(true);
    }
  }, [profile]);
  return (
    <Context.Provider value={{ profile, setProfile, storageError }}>
      {children}
    </Context.Provider>
  );
}
export function LocationPanel() {
  const { profile, setProfile, storageError } = useContext(Context);
  const state = locations.find((s) => s.code === profile.state);
  return (
    <section
      className="version-panel location-panel"
      aria-labelledby="location-title"
    >
      <h2 id="location-title">Study the answers for your home.</h2>
      <p>
        Start with your ZIP, or choose any state or territory below. The
        question bank still depends only on your N-400 filing date.
      </p>
      <div className="location-fields">
        <label>
          ZIP code (optional)
          <input
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={5}
            pattern="[0-9]{5}"
            placeholder="5 digits"
            value={profile.zip}
            onChange={(e) => {
              const zip = e.target.value.replace(/\D/g, "").slice(0, 5);
              const matches =
                (zipStates as Record<string, string[]>)[zip] || [];
              setProfile({
                zip,
                state:
                  zip.length === 5 && matches.length === 1 ? matches[0] : "",
                county: "",
              });
            }}
          />
        </label>
        <label>
          State or territory
          <select
            aria-label="State or territory"
            value={profile.state}
            onChange={(e) =>
              setProfile({
                state: e.target.value,
                county: "",
                zip: profile.zip,
              })
            }
          >
            <option value="">Study without a location</option>
            {locations.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
                {s.kind === "state" ? "" : ` (${s.kind})`}
              </option>
            ))}
          </select>
        </label>
        <label>
          County or equivalent
          <select
            aria-label="County or equivalent"
            disabled={!state?.counties.length}
            value={profile.county}
            onChange={(e) => setProfile({ ...profile, county: e.target.value })}
          >
            <option value="">
              {state && !state.counties.length
                ? "Not covered by this Census file"
                : "Choose county or skip"}
            </option>
            {state?.counties.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      {profile.zip.length === 5 && (
        <p role="status" className="quiet">
          {((zipStates as Record<string, string[]>)[profile.zip] || [])
            .length === 1
            ? "State suggested from a 2020 Census ZIP area. Confirm it matches your current home; ZIP areas may change."
            : ((zipStates as Record<string, string[]>)[profile.zip] || [])
                  .length > 1
              ? "This Census ZIP area crosses state lines. Select your state explicitly. We cannot infer your district."
              : "ZIP not covered by the Census snapshot. Select your state explicitly."}
        </p>
      )}
      <p className="quiet">
        Saved only in this browser. No street address is collected. County and
        ZIP do not select a congressional district.
      </p>
      {state && (
        <p>
          <strong>{state.name}:</strong>{" "}
          {state.kind === "state"
            ? `Senators: ${state.senators.map((s) => s.name).join(" or ")}.`
            : "No U.S. senators; this is not a state."}{" "}
          {state.kind === "district"
            ? "D.C. has no governor or state capital."
            : state.governor
              ? `Governor: ${state.governor}.`
              : "Governor not verified in this snapshot; check the official directory."}{" "}
          {state.capital && `Capital: ${state.capital}.`}{" "}
          <a href={state.governorSource} target="_blank" rel="noreferrer">
            Government source
          </a>
        </p>
      )}
      <p className="quiet">
        Location snapshot checked November 29, 2026. Officeholders may change.
        Recheck before your interview.
      </p>
      <a
        href="https://www.house.gov/representatives/find-your-representative"
        target="_blank"
        rel="noreferrer"
      >
        Find your representative on the official House site
      </a>
      <p className="quiet">
        If ZIP results are ambiguous, enter your exact address only on the
        official House site. CivicPrep never receives it. D.C. and territory
        residents: USCIS also accepts a statement that there are no voting
        representatives; nonvoting delegates or the resident commissioner may be
        named.
      </p>
      {storageError && (
        <p role="status">
          Location preferences cannot be saved in this browser.
        </p>
      )}
    </section>
  );
}
export function LocalAnswer({ question: q }: { question: CivicsQuestion }) {
  const { profile } = useContext(Context);
  const s = locations.find((s) => s.code === profile.state);
  if (!s || !q.local) return null;
  const type =
    q.number === (q.version === "2008" ? 20 : 23)
      ? "senator"
      : q.number === (q.version === "2008" ? 23 : 29)
        ? "representative"
        : q.number === (q.version === "2008" ? 43 : 61)
          ? "governor"
          : "capital";
  const text =
    type === "senator"
      ? s.kind === "state"
        ? s.senators.map((m) => m.name).join(" or ")
        : `${s.name} has no U.S. senators.`
      : type === "representative"
        ? s.kind === "state"
          ? "Your district is not inferred from county or ZIP. Use the official exact-address lookup."
          : `${s.name} has no voting representatives in Congress. USCIS also accepts the nonvoting delegate or resident commissioner’s name.`
        : type === "governor"
          ? s.kind === "district"
            ? "D.C. does not have a governor."
            : s.governor ||
              "Governor name not verified. Check the government source before marking this answer correct."
          : s.kind === "district"
            ? "D.C. is not a state and does not have a state capital."
            : s.capital || "Capital not verified; check USCIS.";
  return (
    <aside className="dynamic-notice">
      <strong>For {s.name}</strong>
      <p>{text}</p>
      <a
        target="_blank"
        rel="noreferrer"
        href={
          type === "representative"
            ? "https://www.house.gov/representatives/find-your-representative"
            : type === "senator"
              ? "https://www.senate.gov/general/contact_information/senators_cfm.xml"
              : type === "capital"
                ? s.capitalSource
                : s.governorSource
        }
      >
        Official location source
      </a>
      <small>
        {" "}
        · Snapshot November 29, 2026. Recheck officials on interview day.
      </small>
    </aside>
  );
}
