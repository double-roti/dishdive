import { useState } from "react";
import api from "../../axios";
import { errorMessage } from "../../context/authHelpers";
import AiDishCard from "./AiDishCard";

const EXAMPLES = [
  "I want something spicy and cheesy under Rs. 1000",
  "Find me creamy pasta",
  "Something sweet and cold",
  "Find something vegetarian under Rs. 500",
];

// Public page: Guests can use AI Craving Search without logging in.
export default function CravingSearch() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const run = async (text) => {
    const q = (text ?? query).trim();
    if (!q) return setError("Please describe what you are craving.");
    setQuery(q); setError(""); setResult(null); setLoading(true);
    try {
      setResult((await api.post("/ai-search", { query: q })).data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const activeFilters = result
    ? Object.entries(result.filters).filter(([k, v]) => k !== "isFoodRelated" && (Array.isArray(v) ? v.length : v !== null))
    : [];

  return (
    <>
      <section className="hero">
        <h1>What are you craving?</h1>
        <p>Describe it in your own words. AI understands your craving; the dishes come from our database.</p>
        <form onSubmit={(e) => { e.preventDefault(); run(); }} className="searchbar">
          <input value={query} onChange={(e) => setQuery(e.target.value)} maxLength={300} placeholder="e.g. something spicy and cheesy under Rs. 1000" aria-label="Craving" />
          <button className="btn" disabled={loading}>{loading ? "Thinkingâ€¦" : "Search"}</button>
        </form>
        <div className="examples">
          {EXAMPLES.map((ex) => <button key={ex} type="button" className="chip" disabled={loading} onClick={() => run(ex)}>{ex}</button>)}
        </div>
      </section>

      {loading && <p className="center"><span className="spinner" /> Gemini is interpreting your cravingâ€¦</p>}
      {error && <p className="alert" role="alert">{error}</p>}

      {result && result.foodRelated === false && <p className="card muted">{result.message}</p>}
      {result && result.foodRelated !== false && (
        <>
          <section className="card">
            <h2>Interpreted filters</h2>
            <p className="muted small">{result.source === "alias" ? "Answered from a saved earlier search (no AI call)." : "Interpreted by Gemini."}</p>
            {activeFilters.length === 0 ? <p className="muted">No specific filters detected.</p> : (
              <div className="tags">
                {activeFilters.map(([k, v]) => <span key={k} className="tag filter"><b>{k}:</b> {Array.isArray(v) ? v.join(", ") : String(v)}</span>)}
              </div>
            )}
          </section>
          <h2>{result.count} matching dish{result.count === 1 ? "" : "es"}</h2>
          {result.count === 0
            ? <p className="card muted">{result.message} Try a different craving, or make sure the database has dishes (see README: <code>npm run seed</code>).</p>
            : <div className="grid">{result.dishes.map((d) => <AiDishCard key={d._id} dish={d} />)}</div>}
        </>
      )}
    </>
  );
}



