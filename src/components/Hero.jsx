import { ArrowDown, ArrowUpRight, MessageSquareText } from 'lucide-react';
import ChatWidget from './ChatWidget';
import SignalField from './SignalField';
import Sculpture from './Sculpture';
import PocketPad from './PocketPad';
import { useIntroDone } from '../lib/intro';
import './Hero.css';

const options = new URLSearchParams(window.location.search);
const keypad = options.has('keypad');
const waves = options.has('waves');
const combined = !options.has('chrome');
const RESUME_URL = '/Atharav Narang.pdf';

export default function Hero() {
  const ready = useIntroDone();
  const openAssistant = () => window.dispatchEvent(new Event('assistant:open'));

  return (
    <section className={`hero${keypad ? '' : ' gallery'}${ready ? ' is-ready' : ''}`} id="home" aria-label="Introduction">
      <div className="hero-intro">
        <h1>Atharav <br />Narang<span>.</span></h1>
        <p>I build AI systems and measure whether they actually work.</p>
      </div>
      {keypad ? <PocketPad /> : waves ? <SignalField /> : <Sculpture combined={combined} />}
      <div className="hero-bottom">
        <div className="hero-actions">
          <a href="#projects" className="btn btn-primary">
            See my work <ArrowDown size={16} aria-hidden="true" />
          </a>
          <a href={RESUME_URL} className="btn btn-secondary" target="_blank" rel="noopener noreferrer">
            Resume <ArrowUpRight size={16} aria-hidden="true" />
          </a>
          <button type="button" className="btn btn-secondary" onClick={openAssistant}>
            <MessageSquareText size={16} aria-hidden="true" /> Ask AI
          </button>
        </div>
        <p className="hero-meta">Open to SWE and AI internships <span>Bengaluru · remote or relocation</span></p>
      </div>
      <ChatWidget />
    </section>
  );
}
