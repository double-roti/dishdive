import { useState } from "react";
import api from "../../axios";
import { searchErrorMessage } from "../../context/authHelpers";
import AiDishCard from "./AiDishCard";

const EXAMPLES = [
  "Spicy cheesy burger under Rs. 1000",
  "Creamy pasta",
  "Something sweet and cold",
  "Vegetarian under Rs. 500",
];

// Public page: Guests can use AI Craving Search without logging in.
export default function CravingSearch() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const run = async (text) => {
    const q = (text ?? query).trim();
    if (!q) return setError("Type something to search for.");
    setQuery(q); setError(""); setResult(null); setLoading(true);
    try {
      setResult((await api.post("/ai-search", { query: q })).data);
    } catch (err) {
      setError(searchErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="dd-discover-page">
      <section className="dd-hero-banner">
        <h1>What are you craving?</h1>
        <form onSubmit={(e) => { e.preventDefault(); run(); }} className="dd-ai-bar">
          <input value={query} onChange={(e) => setQuery(e.target.value)} maxLength={300} placeholder="Search for a dish or craving…" aria-label="Search for a dish" />
          <button className="dd-btn-solid" disabled={loading}>{loading ? "Searching…" : "Search"}</button>
        </form>
        <div className="dd-ai-chips">
          {EXAMPLES.map((ex) => <button key={ex} type="button" className="dd-chip-btn" disabled={loading} onClick={() => run(ex)}>{ex}</button>)}
        </div>
        {error && <p className="dd-inline-alert" role="alert">{error}</p>}
      </section>

      {result && result.foodRelated === false && <p className="dd-muted-note">{result.message}</p>}
      {result && result.foodRelated !== false && (
        <>
          <h2 style={{ margin: "8px 0 4px" }}>{result.count} matching dish{result.count === 1 ? "" : "es"}</h2>
          {result.count === 0
            ? <p className="card muted">{result.message}</p>
            : <div className="grid">{result.dishes.map((d) => <AiDishCard key={d._id} dish={d} />)}</div>}
        </>
      )}
    </main>
  );
}



