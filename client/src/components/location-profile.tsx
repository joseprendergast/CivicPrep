import zipStates from "@/data/zip-states.json";
import locations from "@/data/locations.json";
import districtSnapshot from "@/data/congressional-districts.json";
import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import type { CivicsQuestion } from "@/lib/civics";

type Profile = { state: string; county: string; zip: string; district: string; skipped: boolean };
const EMPTY: Profile = { state: "", county: "", zip: "", district: "", skipped: false };
const HOUSE_LOOKUP = "https://www.house.gov/representatives/find-your-representative";
const DISTRICTS: {
  housePublished: string;
  expiresAt: string;
  states: Record<string, string[]>;
  counties: Record<string, Record<string, string[]>>;
  members: Record<string, string>;
} = districtSnapshot;
const currentHouse = () => Date.now() < Date.parse(DISTRICTS.expiresAt);
const Context = createContext({
  profile: EMPTY,
  setProfile: (_p: Profile) => {},
  storageError: false,
});
function districtChoices(state: string, county: string) {
  if (!currentHouse()) return [];
  return DISTRICTS.counties[state]?.[county] ?? DISTRICTS.states[state] ?? [];
}
function representative(profile: Profile) {
  return districtChoices(profile.state, profile.county).includes(profile.district)
    ? DISTRICTS.members[profile.state + profile.district]
    : undefined;
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile>(() => {
    try {
      const p = JSON.parse(localStorage.getItem("civicprep.location") || "null");
      if (!p) return EMPTY;
      const state = locations.find((s) => s.code === p.state);
      const county = state?.counties.includes(p.county) ? p.county : "";
      return {
        state: state?.code ?? "",
        county,
        zip: typeof p.zip === "string" && /^\d{5}$/.test(p.zip) ? p.zip : "",
        district: districtChoices(state?.code ?? "", county).includes(p.district) ? p.district : "",
        skipped: p.skipped === true,
      };
    } catch {
      return EMPTY;
    }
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
export function useLocationProfile() {
  const value = useContext(Context);
  const s = locations.find((candidate) => candidate.code === value.profile.state);
  return {
    ...value,
    ready: value.profile.skipped || !!(s && (value.profile.county || !s.counties.length)),
  };
}

export function LocationPanel({ prompt }: { prompt?: string }) {
  const { profile, setProfile, storageError } = useLocationProfile();
  const state = locations.find((s) => s.code === profile.state);
  const mappedCounty = !!DISTRICTS.counties[profile.state]?.[profile.county];
  const districts = districtChoices(profile.state, profile.county);
  const member = representative(profile);
  const zipMatches = (zipStates as Record<string, string[]>)[profile.zip] ?? [];
  return (
    <section className="version-panel location-panel" aria-labelledby="location-title">
      <div>
        <h2 id="location-title">1. Where do you live?</h2>
        <p>Choose your state and county for practice answers about your local officials.</p>
      </div>
      {prompt && <p className="setup-prompt" role="status">{prompt}</p>}
      <div className="location-fields">
        <label>
          State or territory
          <select
            id="first-location-choice"
            aria-label="State or territory"
            value={profile.state}
            onChange={(e) => setProfile({ ...EMPTY, state: e.target.value, zip: profile.zip })}
          >
            <option value="">Choose your state or territory</option>
            {locations.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
          </select>
        </label>
        <label>
          County or equivalent
          <select
            aria-label="County or equivalent"
            disabled={!state?.counties.length}
            value={profile.county}
            onChange={(e) => setProfile({ ...profile, county: e.target.value, district: "", skipped: false })}
          >
            <option value="">
              {!state ? "Choose a state first" : state.counties.length ? "Choose your county" : "No county list for this territory"}
            </option>
            {state?.counties.map((county) => <option key={county}>{county}</option>)}
          </select>
        </label>
        {state?.kind === "state" && districts.length > 0 && (profile.county || profile.skipped) && (
          <label>
            U.S. House district (if known)
            <select
              aria-label="U.S. House district (if known)"
              value={profile.district}
              onChange={(e) => setProfile({ ...profile, district: e.target.value })}
            >
              <option value="">Not sure yet</option>
              {districts.map((district) => (
                <option key={district} value={district}>{district === "00" ? "At-large" : "District " + Number(district)}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      {state?.kind === "state" && (profile.county || profile.skipped) && (
        <p className="quiet">
          {!currentHouse()
            ? "The saved House roster is from the previous Congress."
            : mappedCounty && districts.length > 1
              ? profile.county + " spans multiple House districts. Confirm yours; do not guess."
              : !mappedCounty
                ? "County-level district data is unavailable here. Confirm your district before selecting it."
                : "Confirm your district if you are unsure."}{" "}
          <a href={HOUSE_LOOKUP} target="_blank" rel="noreferrer">Find your representative on the official House site</a>.
        </p>
      )}
      {!profile.skipped && (!state || (!profile.county && state.counties.length > 0)) && (
        <div>
          <button
            type="button"
            className="text-button"
            onClick={() => {
              setProfile({ ...profile, skipped: true });
              const next = document.getElementById("first-filing-choice");
              next?.focus({ preventScroll: true });
              next?.scrollIntoView({ block: "center" });
            }}
          >
            {state ? "Continue with state only" : "Continue without location"}
          </button>
        </div>
      )}
      {profile.skipped && !state && <p className="quiet">Studying without local answers. You can add your location any time.</p>}
      {state && (
        <p>
          <strong>{state.name}{profile.county ? " · " + profile.county : ""}:</strong>{" "}
          {state.kind === "state"
            ? "Senators: " + state.senators.map((s) => s.name).join(" or ") + "."
            : "No U.S. senators; this is not a state."}{" "}
          {state.kind === "district"
            ? "D.C. has no governor or state capital."
            : state.governor
              ? "Governor: " + state.governor + "."
              : "Governor not verified in this snapshot; check the official directory."}{" "}
          {state.capital && "Capital: " + state.capital + "."}{" "}
          {member && "U.S. representative: " + member + "."}{" "}
          <a href={state.governorSource} target="_blank" rel="noreferrer">Government source</a>
        </p>
      )}
      <details>
        <summary>Look up by ZIP or check sources</summary>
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
                const states = (zipStates as Record<string, string[]>)[zip] ?? [];
                const suggested = zip.length === 5 && states.length === 1 ? states[0] : "";
                setProfile(suggested && suggested !== profile.state
                  ? { ...EMPTY, zip, state: suggested }
                  : { ...profile, zip });
              }}
            />
          </label>
        </div>
        {profile.zip.length === 5 && (
          <p role="status" className="quiet">
            {zipMatches.length === 1
              ? "State suggested from a 2020 Census ZIP area. Confirm it matches your current home; ZIP areas may change."
              : zipMatches.length > 1
                ? "This Census ZIP area crosses state lines. Select your state explicitly. We cannot infer your district."
                : "ZIP not covered by the Census snapshot. Select your state explicitly."}
          </p>
        )}
        <p className="quiet">
          Saved only in this browser. CivicPrep never collects a street address.
          Use the <a href={HOUSE_LOOKUP} target="_blank" rel="noreferrer">official House address lookup</a> if you do not know your district.
          The House roster was published {DISTRICTS.housePublished}; other local answers were checked November 29, 2026.
          Study the official serving on your interview date.
        </p>
        <p className="quiet">
          D.C. and territory residents: USCIS also accepts a statement that there are no voting representatives.
          Nonvoting delegates or the resident commissioner may be named.
        </p>
      </details>
      {storageError && <p role="status">Location preferences cannot be saved in this browser.</p>}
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
        : s.name + " has no U.S. senators."
      : type === "representative"
        ? s.kind === "state"
          ? representative(profile) ?? (profile.district && currentHouse()
            ? "No current name was verified for this seat. Use the official House lookup."
            : "Your district is not inferred from county or ZIP. Use the official exact-address lookup.")
          : s.name + " has no voting representatives in Congress. USCIS also accepts the nonvoting delegate or resident commissioner’s name."
        : type === "governor"
          ? s.kind === "district"
            ? "D.C. does not have a governor."
            : s.governor || "Governor name not verified. Check the government source before marking this answer correct."
          : s.kind === "district"
            ? "D.C. is not a state and does not have a state capital."
            : s.capital || "Capital not verified; check USCIS.";
  return (
    <aside className="dynamic-notice">
      <strong>For {s.name}{profile.county ? " · " + profile.county : ""}</strong>
      <p>{text}</p>
      <a
        target="_blank"
        rel="noreferrer"
        href={type === "representative"
          ? HOUSE_LOOKUP
          : type === "senator"
            ? "https://www.senate.gov/general/contact_information/senators_cfm.xml"
            : type === "capital"
              ? s.capitalSource
              : s.governorSource}
      >
        Official location source
      </a>
      <small> · Snapshot {type === "representative" ? DISTRICTS.housePublished : "November 29, 2026"}. Recheck officials on interview day.</small>
    </aside>
  );
}
