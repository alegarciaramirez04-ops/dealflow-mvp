"use client";

import { useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";

import {
  analyzeDeal,
  estimateRent,
  getListingAddress,
  getListingImage,
  getListingPrice,
  getListingUrl,
  type DealAnalysis,
  type DealInputs,
  type LoanType,
  type PropertyListing
} from "@/lib/dealflow";
import { createBrowserSupabaseClient } from "@/lib/supabase";

type SavedDealRow = {
  id: string;
  name: string;
  address: string | null;
  deal_data: DealAnalysis;
  created_at: string;
};

const emptyDeal: DealInputs = {
  propertyName: "",
  address: "",
  price: 0,
  down: 0,
  loanType: "bank",
  rate: 6.5,
  years: 30,
  rent: 0,
  yourRent: 0,
  taxes: 0,
  insurance: 150,
  repairs: 0,
  vacancy: 0,
  utilities: 0,
  other: 0
};

const cityOptions = [
  { city: "Alexandria", state: "MN" },
  { city: "Minneapolis", state: "MN" },
  { city: "Saint Paul", state: "MN" },
  { city: "Rochester", state: "MN" },
  { city: "Duluth", state: "MN" },
  { city: "Mankato", state: "MN" },
  { city: "Saint Cloud", state: "MN" },
  { city: "Fargo", state: "ND" },
  { city: "Sioux Falls", state: "SD" },
  { city: "Des Moines", state: "IA" },
  { city: "Milwaukee", state: "WI" },
  { city: "Madison", state: "WI" },
  { city: "Kansas City", state: "MO" },
  { city: "Indianapolis", state: "IN" },
  { city: "Cleveland", state: "OH" },
  { city: "Columbus", state: "OH" },
  { city: "Charlotte", state: "NC" },
  { city: "Atlanta", state: "GA" },
  { city: "Tampa", state: "FL" },
  { city: "Orlando", state: "FL" },
  { city: "Phoenix", state: "AZ" },
  { city: "Dallas", state: "TX" },
  { city: "Houston", state: "TX" },
  { city: "Austin", state: "TX" }
];

function money(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(Number.isFinite(value) ? value : 0);
}

function numberValue(value: string) {
  return Number(value) || 0;
}

export function DealFlowApp() {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const supabase = useMemo(
    () => supabaseConfigured ? createBrowserSupabaseClient() : null,
    [supabaseConfigured]
  );
  const [session, setSession] = useState<Session | null>(null);
  const [authMode, setAuthMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMessage, setAuthMessage] = useState("");

  const [city, setCity] = useState("");
  const [stateCode, setStateCode] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minBeds, setMinBeds] = useState("");
  const [listings, setListings] = useState<PropertyListing[]>([]);
  const [searchMessage, setSearchMessage] = useState("");

  const [deal, setDeal] = useState<DealInputs>(emptyDeal);
  const [analysis, setAnalysis] = useState<DealAnalysis | null>(null);
  const [savedDeals, setSavedDeals] = useState<SavedDealRow[]>([]);
  const [saveMessage, setSaveMessage] = useState("");

  const cityMatches = city.trim()
    ? cityOptions
      .filter((option) => option.city.toLowerCase().startsWith(city.trim().toLowerCase()))
      .slice(0, 6)
    : [];

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [supabase]);

  useEffect(() => {
    if (session) {
      loadSavedDeals(session.access_token);
    } else {
      setSavedDeals([]);
    }
  }, [session]);

  function updateDeal<K extends keyof DealInputs>(key: K, value: DealInputs[K]) {
    setDeal((current) => ({
      ...current,
      [key]: value
    }));
  }

  async function handleAuth() {
    setAuthMessage("");

    if (!supabase) {
      setAuthMessage("Add Supabase environment variables before using accounts.");
      return;
    }

    const result = authMode === "sign-up"
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });

    if (result.error) {
      setAuthMessage(result.error.message);
      return;
    }

    setAuthMessage(authMode === "sign-up"
      ? "Account created. Check your email if confirmation is enabled."
      : "Signed in.");
  }

  async function handleSignOut() {
    if (!supabase) return;

    await supabase.auth.signOut();
    setSession(null);
    setSavedDeals([]);
  }

  async function searchDeals() {
    setSearchMessage("Searching live listings...");
    setListings([]);

    const response = await fetch("/api/search-deals", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        city,
        state: stateCode,
        maxPrice,
        minBeds
      })
    });

    const data = await response.json();

    if (!response.ok) {
      setSearchMessage(data.error || "Search failed.");
      return;
    }

    setListings(data.listings || []);
    setSearchMessage(data.listings?.length ? "" : "No matching deals found.");
  }

  function analyzeCurrentDeal() {
    const nextAnalysis = analyzeDeal({
      ...deal,
      propertyName: deal.propertyName || "Unnamed Deal"
    });
    setAnalysis(nextAnalysis);
    setSaveMessage("");
  }

  function analyzeFromListing(listing: PropertyListing) {
    const price = getListingPrice(listing);
    const rent = listing.rentEstimate || listing.rent || estimateRent(price);
    const nextDeal: DealInputs = {
      ...emptyDeal,
      propertyName: getListingAddress(listing),
      address: getListingAddress(listing),
      price,
      down: price * 0.035,
      loanType: "bank",
      rate: 6.5,
      years: 30,
      rent,
      taxes: price * 0.01 / 12,
      insurance: 150,
      repairs: rent * 0.1
    };

    setDeal(nextDeal);
    setAnalysis(analyzeDeal(nextDeal));
    setSaveMessage("");
    document.getElementById("analyzer")?.scrollIntoView({ behavior: "smooth" });
  }

  async function loadSavedDeals(token: string) {
    const response = await fetch("/api/saved-deals", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    const data = await response.json();

    if (response.ok) {
      setSavedDeals(data.deals || []);
    }
  }

  async function saveDeal() {
    if (!session) {
      setSaveMessage("Sign in to save deals.");
      return;
    }

    const dealToSave = analysis || analyzeDeal({
      ...deal,
      propertyName: deal.propertyName || "Unnamed Deal"
    });

    const response = await fetch("/api/saved-deals", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`
      },
      body: JSON.stringify({ deal: dealToSave })
    });
    const data = await response.json();

    if (!response.ok) {
      setSaveMessage(data.error || "Could not save this deal.");
      return;
    }

    setSaveMessage("Deal saved.");
    await loadSavedDeals(session.access_token);
  }

  async function deleteSavedDeal(id: string) {
    if (!session) return;

    await fetch(`/api/saved-deals/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${session.access_token}`
      }
    });
    await loadSavedDeals(session.access_token);
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-white/10 bg-slate-950/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-400">DealFlow</p>
            <h1 className="text-xl font-black">Real Estate Deal Analyzer</h1>
          </div>
          <a
            href="#auth"
            className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950"
          >
            {session ? "Account" : "Sign in"}
          </a>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-5 py-16 text-center">
        <p className="text-sm font-bold uppercase tracking-[0.24em] text-blue-300">Hosted MVP</p>
        <h2 className="mt-4 text-4xl font-black leading-tight md:text-6xl">
          Find, score, and save rental deals in one simple dashboard.
        </h2>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-slate-300">
          Search live listings through a secure backend, run the numbers, and save deals to your own account.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-5">
        <div className="rounded-2xl border border-white/10 bg-slate-900 p-4 shadow-2xl">
          <div className="grid gap-3 md:grid-cols-[0.9fr_1fr_0.55fr_0.65fr_0.5fr_auto]">
            <select
              aria-label="Popular city"
              value={city && stateCode ? `${city},${stateCode}` : ""}
              onChange={(event) => {
                const selectedCity = cityOptions.find(
                  (option) => `${option.city},${option.state}` === event.target.value
                );

                if (!selectedCity) return;

                setCity(selectedCity.city);
                setStateCode(selectedCity.state);
              }}
              className="rounded-lg border border-white/10 bg-slate-950 px-4 py-3 outline-none focus:border-blue-400"
            >
              <option value="">Popular city</option>
              {cityOptions.map((option) => (
                <option key={`${option.city}-${option.state}`} value={`${option.city},${option.state}`}>
                  {option.city}, {option.state}
                </option>
              ))}
            </select>
            <div className="relative">
              <input
                value={city}
                onChange={(event) => setCity(event.target.value)}
                placeholder="City"
                className="w-full rounded-lg border border-white/10 bg-slate-950 px-4 py-3 outline-none focus:border-blue-400"
              />
              {cityMatches.length > 0 ? (
                <div className="absolute left-0 right-0 top-14 z-20 overflow-hidden rounded-lg border border-white/10 bg-slate-950 shadow-xl">
                  {cityMatches.map((option) => (
                    <button
                      key={`${option.city}-${option.state}`}
                      type="button"
                      onClick={() => {
                        setCity(option.city);
                        setStateCode(option.state);
                      }}
                      className="block w-full px-4 py-3 text-left text-sm hover:bg-slate-800"
                    >
                      {option.city}, {option.state}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <input
              value={stateCode}
              onChange={(event) => setStateCode(event.target.value)}
              placeholder="State"
              className="rounded-lg border border-white/10 bg-slate-950 px-4 py-3 outline-none focus:border-blue-400"
            />
            <input
              value={maxPrice}
              onChange={(event) => setMaxPrice(event.target.value)}
              placeholder="Max price"
              className="rounded-lg border border-white/10 bg-slate-950 px-4 py-3 outline-none focus:border-blue-400"
            />
            <input
              value={minBeds}
              onChange={(event) => setMinBeds(event.target.value)}
              placeholder="Beds"
              className="rounded-lg border border-white/10 bg-slate-950 px-4 py-3 outline-none focus:border-blue-400"
            />
            <button
              type="button"
              onClick={searchDeals}
              className="rounded-lg bg-blue-500 px-5 py-3 font-bold text-white transition hover:bg-blue-400"
            >
              Search
            </button>
          </div>
          {searchMessage ? <p className="mt-3 text-sm text-slate-300">{searchMessage}</p> : null}
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing, index) => {
            const price = getListingPrice(listing);
            const rent = listing.rentEstimate || listing.rent || estimateRent(price);
            const image = getListingImage(listing);
            const quickAnalysis = analyzeDeal({
              ...emptyDeal,
              propertyName: getListingAddress(listing),
              price,
              down: price * 0.035,
              rent,
              taxes: price * 0.01 / 12,
              repairs: rent * 0.1
            });

            return (
              <article key={`${getListingAddress(listing)}-${index}`} className="rounded-2xl border border-white/10 bg-slate-900 p-4">
                {image ? (
                  <img src={image} alt="" className="h-44 w-full rounded-xl object-cover" />
                ) : (
                  <div className="grid h-44 place-items-center rounded-xl bg-slate-950 text-sm font-bold text-slate-500">
                    No image
                  </div>
                )}
                <div className="mt-4 flex items-start justify-between gap-3">
                  <h3 className="font-black leading-snug">{getListingAddress(listing)}</h3>
                  <span className="rounded-lg bg-emerald-500 px-2 py-1 text-sm font-black text-slate-950">
                    {quickAnalysis.dealScore}
                  </span>
                </div>
                <div className="mt-3 space-y-1 text-sm text-slate-300">
                  <p>Price: <strong className="text-white">{money(price)}</strong></p>
                  <p>Estimated rent: <strong className="text-white">{money(rent)}</strong></p>
                  <p>Quick cash flow: <strong className="text-white">{money(quickAnalysis.cashFlow)}</strong></p>
                </div>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => analyzeFromListing(listing)}
                    className="flex-1 rounded-lg bg-emerald-500 px-3 py-2 text-sm font-bold text-slate-950"
                  >
                    Analyze
                  </button>
                  <a
                    href={getListingUrl(listing)}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-bold"
                  >
                    View
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section id="analyzer" className="mx-auto mt-12 grid max-w-6xl gap-6 px-5 lg:grid-cols-[1fr_0.85fr]">
        <div className="rounded-2xl border border-white/10 bg-slate-900 p-5">
          <h2 className="text-2xl font-black">Analyze a Deal</h2>
          <p className="mt-2 text-sm text-slate-300">Start manually, or click Analyze on a search result.</p>

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <input value={deal.propertyName} onChange={(e) => updateDeal("propertyName", e.target.value)} placeholder="Deal nickname or address" className="rounded-lg bg-slate-950 px-4 py-3 md:col-span-2" />
            <input value={deal.address} onChange={(e) => updateDeal("address", e.target.value)} placeholder="Street address optional" className="rounded-lg bg-slate-950 px-4 py-3 md:col-span-2" />
            <NumberInput label="Price" value={deal.price} onChange={(value) => updateDeal("price", value)} />
            <NumberInput label="Down payment" value={deal.down} onChange={(value) => updateDeal("down", value)} />
            <select value={deal.loanType} onChange={(e) => updateDeal("loanType", e.target.value as LoanType)} className="rounded-lg bg-slate-950 px-4 py-3">
              <option value="bank">Bank loan</option>
              <option value="private">Private money / interest only</option>
            </select>
            <NumberInput label="Interest rate" value={deal.rate} onChange={(value) => updateDeal("rate", value)} />
            <NumberInput label="Loan term years" value={deal.years} onChange={(value) => updateDeal("years", value)} />
            <NumberInput label="Monthly rent" value={deal.rent} onChange={(value) => updateDeal("rent", value)} />
            <NumberInput label="Current rent if house hacking" value={deal.yourRent} onChange={(value) => updateDeal("yourRent", value)} />
            <NumberInput label="Taxes monthly" value={deal.taxes} onChange={(value) => updateDeal("taxes", value)} />
            <NumberInput label="Insurance monthly" value={deal.insurance} onChange={(value) => updateDeal("insurance", value)} />
            <NumberInput label="Repairs monthly" value={deal.repairs} onChange={(value) => updateDeal("repairs", value)} />
            <NumberInput label="Vacancy monthly" value={deal.vacancy} onChange={(value) => updateDeal("vacancy", value)} />
            <NumberInput label="Utilities monthly" value={deal.utilities} onChange={(value) => updateDeal("utilities", value)} />
            <NumberInput label="Other monthly" value={deal.other} onChange={(value) => updateDeal("other", value)} />
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={analyzeCurrentDeal} className="rounded-lg bg-blue-500 px-5 py-3 font-bold">
              Analyze Deal
            </button>
            <button type="button" onClick={saveDeal} className="rounded-lg bg-emerald-500 px-5 py-3 font-bold text-slate-950">
              Save Deal
            </button>
          </div>
          {saveMessage ? <p className="mt-3 text-sm text-slate-300">{saveMessage}</p> : null}
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-900 p-5">
          <h2 className="text-2xl font-black">Results</h2>
          {analysis ? (
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl bg-slate-950 p-5">
                <p className="text-sm text-slate-400">Deal Score</p>
                <p className="text-5xl font-black text-emerald-400">{analysis.dealScore}/100</p>
                <p className="mt-2 text-slate-300">{analysis.decisionAdvice}</p>
              </div>
              <Metric label="Monthly cash flow" value={money(analysis.cashFlow)} />
              <Metric label="Cash-on-cash return" value={`${analysis.cashOnCash.toFixed(2)}%`} />
              <Metric label="Payment" value={money(analysis.payment)} />
              <Metric label="Total monthly expenses" value={money(analysis.totalExpenses)} />
              <Metric label="House hack cost" value={`${money(analysis.houseHackCost)} / month`} />
              <Metric label="Suggested offer" value={money(analysis.suggestedOffer)} />
              <p className="rounded-xl bg-slate-950 p-4 text-sm text-slate-300">{analysis.offerAdvice}</p>
            </div>
          ) : (
            <p className="mt-4 text-slate-300">Run a deal to see the score, cash flow, and offer guidance.</p>
          )}
        </div>
      </section>

      <section id="auth" className="mx-auto mt-12 grid max-w-6xl gap-6 px-5 pb-16 lg:grid-cols-[0.75fr_1fr]">
        <div className="rounded-2xl border border-white/10 bg-slate-900 p-5">
          <h2 className="text-2xl font-black">Account</h2>
          {session ? (
            <div className="mt-4">
              <p className="text-sm text-slate-300">Signed in as {session.user.email}</p>
              <button type="button" onClick={handleSignOut} className="mt-4 rounded-lg bg-slate-800 px-4 py-2 font-bold">
                Sign out
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <div className="flex gap-2">
                <button type="button" onClick={() => setAuthMode("sign-in")} className={`rounded-lg px-4 py-2 font-bold ${authMode === "sign-in" ? "bg-blue-500" : "bg-slate-800"}`}>
                  Sign in
                </button>
                <button type="button" onClick={() => setAuthMode("sign-up")} className={`rounded-lg px-4 py-2 font-bold ${authMode === "sign-up" ? "bg-blue-500" : "bg-slate-800"}`}>
                  Sign up
                </button>
              </div>
              <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full rounded-lg bg-slate-950 px-4 py-3" />
              <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" type="password" className="w-full rounded-lg bg-slate-950 px-4 py-3" />
              <button type="button" onClick={handleAuth} className="rounded-lg bg-emerald-500 px-5 py-3 font-bold text-slate-950">
                {authMode === "sign-in" ? "Sign in" : "Create account"}
              </button>
              {authMessage ? <p className="text-sm text-slate-300">{authMessage}</p> : null}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-900 p-5">
          <h2 className="text-2xl font-black">Saved Deals</h2>
          {!session ? <p className="mt-4 text-slate-300">Sign in to view your saved deals.</p> : null}
          {!supabaseConfigured ? (
            <p className="mt-4 rounded-xl bg-amber-500/10 p-3 text-sm text-amber-200">
              Supabase is not configured yet. Add the env vars from .env.example to enable accounts.
            </p>
          ) : null}
          {session && savedDeals.length === 0 ? <p className="mt-4 text-slate-300">No saved deals yet.</p> : null}
          <div className="mt-4 grid gap-3">
            {savedDeals.map((row) => (
              <article key={row.id} className="rounded-xl bg-slate-950 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-black">{row.name}</h3>
                    <p className="text-sm text-slate-400">{new Date(row.created_at).toLocaleDateString()}</p>
                  </div>
                  <span className="rounded-lg bg-emerald-500 px-2 py-1 text-sm font-black text-slate-950">
                    {row.deal_data.dealScore}
                  </span>
                </div>
                <div className="mt-3 grid gap-2 text-sm text-slate-300 md:grid-cols-3">
                  <p>Cash flow: <strong className="text-white">{money(row.deal_data.cashFlow)}</strong></p>
                  <p>Cash-on-cash: <strong className="text-white">{row.deal_data.cashOnCash.toFixed(2)}%</strong></p>
                  <p>Offer: <strong className="text-white">{money(row.deal_data.suggestedOffer)}</strong></p>
                </div>
                <button type="button" onClick={() => deleteSavedDeal(row.id)} className="mt-3 rounded-lg bg-red-600 px-3 py-2 text-sm font-bold">
                  Delete
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

function NumberInput({
  label,
  value,
  onChange
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <input
      value={value || ""}
      onChange={(event) => onChange(numberValue(event.target.value))}
      placeholder={label}
      type="number"
      className="rounded-lg bg-slate-950 px-4 py-3"
    />
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-950 p-4">
      <span className="text-sm text-slate-400">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
