'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowRight, ArrowUpRight, BarChart3, Building2, Check, ChevronRight, CircleDot, Map, Megaphone, ShieldCheck, Sparkles, Store, Wrench } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { BrandLogoMark } from '@/components/ui/primitives';
import { SignInModal } from './SignInModal';
import { LandingJourneys, LandingNewmarket } from './LandingJourneys';
import './landing.css';

const features = [
  { number: '01', icon: BarChart3, title: 'See the bigger picture.', description: 'Bring the signals that matter into one clear view for centre leadership.', tags: 'COMMAND CENTRE  /  RETAIL INTELLIGENCE' },
  { number: '02', icon: Wrench, title: 'Keep operations moving.', description: 'Follow maintenance requests from the first report through to verification.', tags: 'MAINTENANCE  /  WORK ORDERS' },
  { number: '03', icon: Megaphone, title: 'Make marketing happen.', description: 'Coordinate campaigns, tenant participation and exhibition opportunities in one place.', tags: 'CAMPAIGNS  /  EXHIBITIONS' },
  { number: '04', icon: Store, title: 'Connect your tenants.', description: 'Give stores a simpler way to find notices, contribute and stay in the loop.', tags: 'TENANT PORTAL  /  COMMUNICATIONS' },
];

export function LoginGateway() {
  const { state, theme, toggleTheme, authLoading, authError, signInWithGoogle, enterDemoProfile } = useAppStore();
  const [signInOpen, setSignInOpen] = useState(false);
  const router = useRouter();
  const launchUser = (id: string) => { router.push('/'); enterDemoProfile(id); };
  const centre = state.users.find((user) => user.role === 'centre_manager');
  const roles = [
    { role: 'centre_manager', label: 'Centre leadership', detail: 'The whole picture, at a glance.', icon: Building2 },
    { role: 'marketing_lead', label: 'Marketing', detail: 'Campaigns, creativity and courts.', icon: Megaphone },
    { role: 'facilities_lead', label: 'Facilities', detail: 'From reported to resolved.', icon: Wrench },
    { role: 'store_manager', label: 'Tenant teams', detail: 'A more connected store experience.', icon: Store },
  ];
  const launchRole = (role: string) => {
    const user = state.users.find((item) => item.role === role);
    if (user) launchUser(user.id);
    else setSignInOpen(true);
  };

  return (
    <div className="nmo-landing">
      <a className="nmo-skip" href="#nmo-main">Skip to content</a>
      <header className="nmo-header">
        <a className="nmo-brand" href="#top" aria-label="Newmarket ONE home"><BrandLogoMark className="h-9 w-9" /><span>NEWMARKET <b>ONE</b><small>CONNECTED RETAIL INTELLIGENCE</small></span></a>
        <nav className="nmo-nav" aria-label="Landing navigation"><a href="#platform">The platform</a><a href="#experience">The experience</a><a href="#journeys">Profile journeys</a><a href="#newmarket">Newmarket</a></nav>
        <button className="nmo-nav-cta" onClick={() => setSignInOpen(true)}>Explore the demo <ArrowUpRight size={15} /></button>
      </header>
      <main id="nmo-main">
        <section id="top" className="nmo-hero">
          <div className="nmo-hero-image" aria-hidden="true" />
          <div className="nmo-hero-shade" aria-hidden="true" />
          <div className="nmo-wrap nmo-hero-content">
            <div className="nmo-hero-copy">
              <div className="nmo-eyebrow"><span className="nmo-pulse" /> A NEW PERSPECTIVE ON RETAIL</div>
              <h1>One centre.<br /><em>One connected</em><br />future.</h1>
              <p>Meet the digital workspace bringing your people, operations and opportunities together — designed around Mall at Newmarket.</p>
              <div className="nmo-actions"><button className="nmo-button nmo-button-gold" onClick={() => centre ? launchUser(centre.id) : setSignInOpen(true)}>Enter the experience <ArrowRight size={17} /></button><a className="nmo-button nmo-button-ghost" href="#platform">Discover the platform <ArrowDown size={16} /></a></div>
              {authError && <p className="nmo-auth-error" role="alert">{authError}</p>}
              <div className="nmo-hero-note"><span className="nmo-note-line" /> AN INTERACTIVE CONCEPT BY KABELO KADIAKA &amp; SIHLE MAKAMA</div>
            </div>
            <div className="nmo-floating-card" aria-label="Illustrative platform preview"><div className="nmo-card-top"><span><CircleDot size={14} /> THE CENTRE, CONNECTED</span><span>01 / 04</span></div><div className="nmo-card-title">Clarity for every<br /><i>decision.</i></div><div className="nmo-chart" aria-hidden="true"><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /></div><div className="nmo-card-bottom"><span>ONE SHARED VIEW</span><span>Illustrative preview <ArrowUpRight size={14} /></span></div></div>
          </div>
          <div className="nmo-hero-foot nmo-wrap"><span>BUILT FOR THE PEOPLE BEHIND THE PRECINCT</span><span>CONCEPT EXPERIENCE &nbsp; / &nbsp; 2026</span></div>
        </section>
        <div className="nmo-ticker" aria-label="Platform areas"><div><span>LEADERSHIP</span><b>✳</b><span>OPERATIONS</span><b>✳</b><span>MARKETING</span><b>✳</b><span>TENANT EXPERIENCE</span><b>✳</b><span>RETAIL INTELLIGENCE</span></div></div>
        <section id="platform" className="nmo-section nmo-intro nmo-wrap"><div className="nmo-section-label"><span>01</span> THE OPPORTUNITY</div><div><h2>Everything a centre needs.<br /><em>Beautifully connected.</em></h2><p>Great retail experiences happen when the people behind them can see what matters and act together. Newmarket ONE brings everyday work into one thoughtful, connected workspace.</p><a href="#experience" className="nmo-text-link">Explore what’s possible <ArrowRight size={16}/></a></div></section>
        <section id="experience" className="nmo-capabilities"><div className="nmo-wrap"><div className="nmo-section-heading"><div><div className="nmo-section-label"><span>02</span> THE PLATFORM</div><h2>Less chasing.<br /><em>More moving forward.</em></h2></div><p>From the first maintenance report to the next great campaign, give every team a better way to work.</p></div><div className="nmo-feature-grid">{features.map(({number,icon:Icon,title,description,tags}) => <article className="nmo-feature" key={number}><div className="nmo-feature-top"><div className="nmo-icon"><Icon size={21}/></div><span>{number} / 04</span></div><div><h3>{title}</h3><p>{description}</p></div><div className="nmo-feature-tags">{tags} <ArrowUpRight size={15}/></div></article>)}</div></div></section>
        <section className="nmo-insight nmo-wrap"><div className="nmo-insight-copy"><div className="nmo-section-label"><span>03</span> DESIGNED FOR CLARITY</div><h2>Your centre has a story.<br /><em>See it unfold.</em></h2><p>Bring operational priorities, tenant activity and marketing initiatives into focus. Explore a concept workspace that helps teams find context and move from insight to action.</p><ul><li><Check size={16}/> Role-aware views for different teams</li><li><Check size={16}/> A shared picture of centre activity</li><li><Check size={16}/> An interactive, locally simulated demo</li></ul><button className="nmo-button nmo-button-dark" onClick={() => centre ? launchUser(centre.id) : setSignInOpen(true)}>Explore command centre <ArrowRight size={16}/></button></div><div className="nmo-product"><div className="nmo-product-head"><div className="nmo-product-brand"><BrandLogoMark className="h-7 w-7"/><span>NEWMARKET ONE<small>COMMAND CENTRE</small></span></div><span className="nmo-demo-chip">CONCEPT VIEW</span></div><div className="nmo-product-body"><div className="nmo-product-title"><div><small>GOOD MORNING</small><h3>Welcome to your centre.</h3><p>Your day, in perspective.</p></div><Sparkles size={20}/></div><div className="nmo-product-stats"><div><span>YOUR TEAMS</span><strong>Connected</strong><small>One shared workspace</small></div><div><span>YOUR OPERATIONS</span><strong>In focus</strong><small>Priorities in one place</small></div></div><div className="nmo-product-list"><div><span className="nmo-product-icon"><Wrench size={15}/></span><span><b>Operations &amp; maintenance</b><small>Follow work from start to finish</small></span><ChevronRight size={16}/></div><div><span className="nmo-product-icon"><Megaphone size={15}/></span><span><b>Marketing &amp; campaigns</b><small>Bring the centre together</small></span><ChevronRight size={16}/></div><div><span className="nmo-product-icon"><Map size={15}/></span><span><b>Your retail precinct</b><small>Explore the bigger picture</small></span><ChevronRight size={16}/></div></div></div></div></section>
        <section id="people" className="nmo-people"><div className="nmo-wrap"><div className="nmo-section-label"><span>04</span> MADE FOR PEOPLE</div><div className="nmo-section-heading"><h2>One platform.<br /><em>Many perspectives.</em></h2><p>Explore the demo through the lens of the people who keep a centre moving.</p></div><div className="nmo-roles">{roles.map(({role,label,detail,icon:Icon})=><button key={role} className="nmo-role" onClick={()=>launchRole(role)}><span className="nmo-role-icon"><Icon size={19}/></span><span><b>{label}</b><small>{detail}</small></span><ArrowUpRight size={18}/></button>)}</div><button className="nmo-all-roles" onClick={()=>setSignInOpen(true)}>Explore all demo profiles <ArrowRight size={16}/></button></div></section>
        <LandingJourneys users={state.users} onLaunch={launchUser} />
        <LandingNewmarket />
        <section className="nmo-final"><div className="nmo-final-glow"/><div className="nmo-wrap nmo-final-inner"><div className="nmo-eyebrow"><span className="nmo-pulse"/> THE NEXT CHAPTER STARTS HERE</div><h2>Let’s see what<br /><em>better can look like.</em></h2><p>Step inside Newmarket ONE and explore a more connected future for your centre.</p><div className="nmo-actions"><button className="nmo-button nmo-button-gold" onClick={()=>centre ? launchUser(centre.id) : setSignInOpen(true)}>Launch the demo <ArrowRight size={17}/></button><button className="nmo-button nmo-button-ghost" onClick={()=>setSignInOpen(true)}>Choose a perspective <ArrowUpRight size={16}/></button></div><div className="nmo-disclaimer"><ShieldCheck size={15}/> Interactive concept · Demonstration data · No client endorsement implied</div></div></section>
      </main>
      <footer className="nmo-footer"><div className="nmo-wrap"><div className="nmo-footer-brand"><BrandLogoMark className="h-9 w-9"/><div><strong>NEWMARKET ONE</strong><span>CONNECTED RETAIL INTELLIGENCE</span></div></div><p>A proposed concept for Mall at Newmarket.<br/>By Kabelo Kadiaka &amp; Sihle Makama · Carter Retail OS</p><div className="nmo-footer-links"><a href="#platform">Platform</a><a href="#people">Perspectives</a><a href="#top">Back to top ↑</a></div><small>Concept demonstration. Operational figures and records are simulated. Architectural imagery is illustrative.</small></div></footer>
      <SignInModal open={signInOpen} onClose={()=>setSignInOpen(false)} users={state.users} authLoading={authLoading} authError={authError} theme={theme} onToggleTheme={toggleTheme} onGoogleSignIn={signInWithGoogle} onSelectDemoUser={launchUser} />
    </div>
  );
}
