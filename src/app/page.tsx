"use client";

import { signIn } from "next-auth/react";

function SignInButton({ className = "button button-dark" }: { className?: string }) {
  return <button className={className} onClick={() => signIn("google", { callbackUrl: "/dashboard" })}>Sign in with Google <span aria-hidden="true">↗</span></button>;
}

export default function Home() {
  return (
    <main className="landing">
      <nav className="site-nav">
        <a className="wordmark" href="#top"><span className="wordmark-icon">d</span> daymark</a>
        <div className="nav-links"><a href="#why-daymark">Why Daymark</a><a href="#how-it-works">How it works</a></div>
        <SignInButton />
      </nav>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow"><span /> A little more room to breathe</p>
          <h1>Time off should feel like <em>time off.</em></h1>
          <p className="hero-text">A calmer way for teams to request leave, plan ahead, and actually switch off.</p>
          <div className="hero-actions"><SignInButton className="button button-lime" /><a className="quiet-link" href="#why-daymark">Get to know Daymark <span>↓</span></a></div>
          <p className="hero-note">For the people taking time off, and the people keeping things moving.</p>
        </div>

        <div className="preview-wrap" aria-label="Preview of the Daymark time off dashboard">
          <div className="preview-glow" />
          <div className="preview-card">
            <div className="preview-top"><span className="preview-brand"><i>d</i> daymark</span><span className="preview-avatar">JS</span></div>
            <div className="preview-greeting">MONDAY, DECEMBER 21</div>
            <h2>Your time, <em>well spent.</em></h2>
            <p className="preview-subtitle">A little space to see what’s ahead.</p>
            <div className="preview-balance"><div><small>AVAILABLE ANNUAL LEAVE</small><strong>18 <i>days</i></strong></div><span className="balance-mark">✳</span><div className="balance-track"><i /></div><div className="balance-caption"><span>7 days used</span><span>25 days total</span></div></div>
            <div className="preview-bottom"><div><span className="preview-dot" /><span><b>Team’s looking good</b><small>Only one person away this week</small></span></div><span className="preview-arrow">↗</span></div>
          </div>
          <div className="floating-note"><span>✳</span><div><b>Rest is part of the plan.</b><small>Make taking time feel easy.</small></div></div>
        </div>
      </section>

      <section className="why-section" id="why-daymark">
        <div className="why-intro"><p className="eyebrow">LESS ADMIN. MORE LIVING.</p><h2>Good time off starts<br />with a little clarity.</h2></div>
        <div className="benefit"><span>01</span><div><h3>Know where you stand</h3><p>Balances and requests, clear at a glance.</p></div></div>
        <div className="benefit"><span>02</span><div><h3>Keep the team in sync</h3><p>See who’s away and plan around each other.</p></div></div>
        <div className="benefit"><span>03</span><div><h3>Make room to recharge</h3><p>Simple requests, thoughtful approvals, less chasing.</p></div></div>
      </section>

      <section className="closing" id="how-it-works"><div><p className="eyebrow">READY WHEN YOU ARE</p><h2>Make space for life.</h2></div><SignInButton className="button button-lime" /></section>
      <footer className="site-footer"><a className="wordmark" href="#top"><span className="wordmark-icon">d</span> daymark</a><span>Made for the moments that matter.</span><span>© 2026 Daymark</span></footer>
    </main>
  );
}
