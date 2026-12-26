import { useEffect } from "react";
import { Link } from "react-router-dom";

export default function ComingSoonPage({ title, why, missing }) {
  useEffect(() => {
    document.title = `${title} · OmniResolve`;
  }, [title]);

  return (
    <section className="readable">
      <p className="eyebrow">Coming soon</p>
      <h1>{title}</h1>
      <p className="lede">{why}</p>
      <section className="card empty">
        <h2>Not in the API yet</h2>
        <p className="muted">{missing}</p>
        <p className="hint">
          The inbox views already run on the tickets this account can load.{" "}
          <Link to="/">Back to the overview</Link>
        </p>
      </section>
    </section>
  );
}
