import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

export function FocusHero() {
  return (
    <section className="focus-hero" aria-labelledby="focus-heading">
      <div className="hero-copy">
        <h2 id="focus-heading">Focus on<br /> <em>what matters.</em></h2>
        <p>Choose a timed focus block or log a session.</p>
        <Link className="primary-button" href="/timer">
          Timer options
          <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <div className="hero-art" aria-hidden="true" />
    </section>
  );
}
