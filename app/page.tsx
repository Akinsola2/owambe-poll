import Link from "next/link";

export default function Home() {
  return (
    <main className="party-page">
      <header className="site-header">
        <Link aria-label="Owambe Polls home" className="brand" href="/">
          <span aria-hidden="true" className="brand-mark">
            <svg fill="none" viewBox="0 0 32 32">
              <path d="M16 2c1.7 7.3 2.7 8.3 10 10-7.3 1.7-8.3 2.7-10 10-1.7-7.3-2.7-8.3-10-10 7.3-1.7 8.3-2.7 10-10Z" />
              <circle cx="16" cy="12" r="2" />
            </svg>
          </span>
          <span>owambe<span className="brand-light">polls</span></span>
        </Link>
        <Link className="host-link" href="/login">
          Host log in <span aria-hidden="true">↗</span>
        </Link>
      </header>

      <section aria-labelledby="hero-title" className="hero">
        <div aria-hidden="true" className="confetti confetti-one">✳</div>
        <div aria-hidden="true" className="confetti confetti-two">✦</div>
        <div aria-hidden="true" className="confetti confetti-three">✳</div>
        <div className="hero-copy">
          <p className="eyebrow"><span className="live-dot" /> THE PARTY HAS A SAY</p>
          <h1 id="hero-title">Owambe<br /><span>Polls</span><i aria-hidden="true">.</i></h1>
          <p className="hero-description">
            Make a poll. Show the QR code. Watch the votes roll in.
          </p>
          <Link className="start-button" href="/dashboard">
            Start a poll <span aria-hidden="true">↗</span>
          </Link>
          <p className="no-signup">
            <span aria-hidden="true">✦</span> Guests vote with one tap. No sign-up needed.
          </p>
        </div>

        <div aria-label="Example live poll results" className="poll-preview">
          <div className="preview-topline">
            <span className="preview-live"><span className="live-dot" /> LIVE POLL</span>
            <span className="preview-menu" aria-hidden="true">•••</span>
          </div>
          <p className="preview-kicker">SETTLE IT ON THE DANCE FLOOR</p>
          <h2>Whose jollof<br />wins tonight?</h2>
          <div className="vote-results">
            <div className="vote-option">
              <div className="vote-label"><span>Nigerian</span><strong>58%</strong></div>
              <div className="vote-track"><span className="vote-fill fill-orange" style={{ width: "58%" }} /></div>
            </div>
            <div className="vote-option">
              <div className="vote-label"><span>Ghanaian</span><strong>29%</strong></div>
              <div className="vote-track"><span className="vote-fill fill-yellow" style={{ width: "29%" }} /></div>
            </div>
            <div className="vote-option">
              <div className="vote-label"><span>Mama Put</span><strong>13%</strong></div>
              <div className="vote-track"><span className="vote-fill fill-teal" style={{ width: "13%" }} /></div>
            </div>
          </div>
          <div className="preview-footer">
            <span><span className="avatar-stack"><i>J</i><i>A</i><i>K</i></span> The room has spoken</span>
            <strong>24 votes</strong>
          </div>
          <div aria-hidden="true" className="vote-sticker">YOUR<br />VOTE<br /><span>COUNTS!</span></div>
        </div>
      </section>

      <footer className="party-footer">
        <span>GOOD FOOD. GREAT MUSIC. EVERYONE GETS A VOTE.</span>
        <span className="footer-note"><i aria-hidden="true">✦</i> Made for the moments that bring us together</span>
      </footer>
    </main>
  );
}
