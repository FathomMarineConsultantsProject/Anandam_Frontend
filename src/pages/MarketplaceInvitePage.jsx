import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Mail, MessageCircle, MessageSquare, Send, ArrowRight, Users, AlertCircle, Inbox, ExternalLink, Copy, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { invitationsApi } from '../api/invitationsApi';
// The artwork is already present in the project's src/assets/invitationpage folder.
// These are the ORIGINAL Figma PNGs, not temporary screenshot crops.
import heroSlide1 from '../assets/invitationpage/Property 1=image 459.png';
import heroSlide2 from '../assets/invitationpage/Property 1=image 460.png';
import heroSlide3 from '../assets/invitationpage/Property 1=image 461.png';
import coachArt from '../assets/invitationpage/image 454.png';
import resortArt from '../assets/invitationpage/image 426.png';
import seafarerArt from '../assets/invitationpage/image 455.png';
import familyArt from '../assets/invitationpage/image 454 (1).png';
import beachArt from '../assets/invitationpage/mockup-free-o-hNU32-rr0-unsplash 1.png';
import landingArt from '../assets/invitationpage/Frame 2147241312.png';
import '../styles/marketplaceInvite.css';

const HERO_SLIDES = [
  { src: heroSlide1, alt: 'Families practising wellbeing together' },
  { src: heroSlide2, alt: 'A seafaring family enjoying time together' },
  { src: heroSlide3, alt: 'Family doing yoga and gentle stretching' },
];

const TYPES = [
  { value: 'PRACTITIONER', title: 'Wellness Coaches And Practitioners', detail: 'Counsellors, yoga teachers, fitness and personality coaches, nutritionists and spiritual guides', art: coachArt },
  { value: 'RESORT', title: 'Homestays, Resorts & Ashrams', detail: 'Wellness resorts, retreats, homestays, spas and experience hosts', art: resortArt },
  { value: 'SEAFARER', title: 'A Seafarer', detail: 'A crewmate, cadet you mentor or a friend on another ship', art: seafarerArt },
  { value: 'FAMILY', title: 'Your Family', detail: 'A partner, parent or grown-up child who can book stays, gifts and programmes', art: familyArt },
];
const SPECIALTIES = {
  PRACTITIONER: ['Counsellor or therapist', 'Yoga or meditation teacher', 'Fitness or strength coach', 'Nutritionist', 'Personality development coach', 'Spiritual guide', 'Sleep coach', 'Art or music therapist'],
  RESORT: ['Wellness resort', 'Homestay', 'Ashram', 'Retreat centre', 'Spa', 'Experience host'],
  SEAFARER: ['Crewmate', 'Cadet', 'Mentor', 'Officer', 'Friend on another ship'],
  FAMILY: ['Partner', 'Parent', 'Adult child', 'Friend of the family'],
};
const CHANNELS = [{ value: 'EMAIL', label: 'Email', Icon: Mail }, { value: 'WHATSAPP', label: 'WhatsApp', Icon: MessageCircle }, { value: 'SMS', label: 'Text message', Icon: MessageSquare }];
const KNOW = ['I\'ve had sessions with them', 'WhatsApp', 'Text message', 'Friend or family', 'Worked together', 'Other'];
const TONES = [{ value: 'WARM', label: 'Warm' }, { value: 'PROFESSIONAL', label: 'Professional' }, { value: 'SHIP', label: 'From the ship' }];
const EMAIL_RE = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;
// Public Anandam application URL. NEVER use the current browser origin or the
// protected Git-preview Vercel deployment in invitations. The backend returns
// only a relative signupPath, so every sharing channel uses this one public host.
const PUBLIC_ANANDAM_ORIGIN = 'https://anandam-frontend-nine.vercel.app';
const fullLink = path => {
  const incoming = String(path || '').trim();
  const signup = new URL(incoming || '/signup', PUBLIC_ANANDAM_ORIGIN);
  // Preserve the backend referral token but force this public hostname even if
  // an older API response unexpectedly contains a full/preview URL.
  return `${PUBLIC_ANANDAM_ORIGIN}${signup.pathname}${signup.search}${signup.hash}`;
};
const parseEmails = value => [...new Set(String(value).split(/[\s,;]+/).map(v => v.trim().toLowerCase()).filter(Boolean))];
const addLink = (message, link) => `${String(message).trim()}\n\nJoin Anandum using my invitation link:\n${link}`;
const composeUrl = ({ to = '', bcc = '', subject, body }) => {
  const p = new URLSearchParams({ view: 'cm', fs: '1', tf: '1', su: subject, body });
  if (to) p.set('to', to);
  if (bcc) p.set('bcc', bcc);
  return `https://mail.google.com/mail/?${p.toString()}`;
};
function scriptFor(tone, name, kind, inviterName = 'I') {
  const target = name?.trim() || 'there';
  const who = kind === 'PRACTITIONER' ? 'your counselling, coaching or wellbeing work' : kind === 'RESORT' ? 'your wonderful stays and wellness experiences' : kind === 'SEAFARER' ? 'your life and work at sea' : 'you and the family';
  switch (tone) {
    case 'PROFESSIONAL': return `Hello ${target},\n\nI would like to invite you to join ANANDUM, a wellness marketplace connecting seafarers, families, practitioners and places. I believe ${who} would be a great fit for our community.\n\nPlease consider joining through my personal invitation link below.\n\nBest regards,\n${inviterName}`;
    case 'SHIP': return `Ahoy ${target}!\n\nGreetings from the ship. Between watches and port calls, we all need good people and places to turn to. I'd love to have you aboard ANANDUM, where crews and their families can connect with support wherever they are.\n\nCome join us using the link below. Fair winds!\n${inviterName}`;
    default: return `Hi ${target}!\n\nI thought of you because ${who} could really help someone in our seafaring community. I've found ANANDUM, a friendly place for crews, families and wellbeing support.\n\nIt would mean a lot if you joined us. It's free to create an account, and I'd be happy to see you there.\n\nWarmly,\n${inviterName}`;
  }
}
function Field({ label, required, children }) { return <label className="ai-field"><span>{label}{required && <b> *</b>}</span>{children}</label>; }
function Choice({ active, children, onClick, className = '' }) { return <button type="button" aria-pressed={active} className={`ai-choice ${active ? 'is-selected' : ''} ${className}`} onClick={onClick}>{children}</button>; }

export default function MarketplaceInvitePage() {
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  // Rotate only the three original hero illustrations. Reuse the existing page state.
  useEffect(() => {
    if (heroPaused) return undefined;
    const interval = window.setInterval(() => {
      setHeroIndex(previous => (previous + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => window.clearInterval(interval);
  }, [heroPaused]);
  const changeHero = direction => setHeroIndex(previous => (previous + direction + HERO_SLIDES.length) % HERO_SLIDES.length);
  const [kind, setKind] = useState('PRACTITIONER');
  const [specialty, setSpecialty] = useState('Counsellor or therapist');
  const [recipientName, setRecipientName] = useState('');
  const [recipientCity, setRecipientCity] = useState('');
  const [channel, setChannel] = useState('EMAIL');
  const [destination, setDestination] = useState('');
  const [relationship, setRelationship] = useState(KNOW[0]);
  const [relationshipNote, setRelationshipNote] = useState('');
  const [tone, setTone] = useState('WARM');
  const [message, setMessage] = useState(scriptFor('WARM', '', 'PRACTITIONER', 'Your friend'));
  const [senderName, setSenderName] = useState('Your friend');
  const [personalPath, setPersonalPath] = useState('');
  const [linkError, setLinkError] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [bulkStatus, setBulkStatus] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [previewType, setPreviewType] = useState('EMAIL');
  const [inbox, setInbox] = useState([]);
  const [inboxError, setInboxError] = useState('');
  const [inboxLoading, setInboxLoading] = useState(false);
  const [pendingAccept, setPendingAccept] = useState('');
  const formRef = useRef(null);
  const bulkRef = useRef(null);
  const inboxRef = useRef(null);
  const bulkEmails = useMemo(() => parseEmails(bulkText), [bulkText]);
  const badEmails = useMemo(() => bulkEmails.filter(email => !EMAIL_RE.test(email) || email.length > 254), [bulkEmails]);
  const link = personalPath ? fullLink(personalPath) : '';
  const chosen = TYPES.find(item => item.value === kind) || TYPES[0];
  const refreshInbox = useCallback(async () => {
    setInboxLoading(true); setInboxError('');
    try { const r = await invitationsApi.inbox(); setInbox(r?.invitations || []); }
    catch (e) { setInboxError(e?.message || 'Unable to load invitations.'); }
    finally { setInboxLoading(false); }
  }, []);
  useEffect(() => {
    let live = true;
    invitationsApi.personalLink().then(r => {
      if (!live) return;
      setPersonalPath(r?.signupPath || '');
      if (r?.senderName) {
        setSenderName(r.senderName);
        setMessage(scriptFor('WARM', '', 'PRACTITIONER', r.senderName));
      }
    }).catch(e => { if (live) setLinkError(e?.message || 'Unable to get your personal link.'); });
    refreshInbox();
    return () => { live = false; };
  }, [refreshInbox]);
  const setKindValue = value => {
    setKind(value);
    const specialtyFirst = SPECIALTIES[value]?.[0] || '';
    setSpecialty(specialtyFirst);
    setMessage(scriptFor(tone, recipientName, value, senderName));
    setError(''); setFeedback('');
  };
  const setToneValue = value => { setTone(value); setMessage(scriptFor(value, recipientName, kind, senderName)); };
  const subject = `${senderName} invited you to ANANDUM`;
  const openExternal = (popup, url) => {
    if (popup && !popup.closed) { try { popup.location.href = url; return true; } catch { /* browser preference */ } }
    // Don't silently navigate away from the filled form if the browser blocked popups.
    setFallbackUrl(url);
    return false;
  };
  const [fallbackUrl, setFallbackUrl] = useState('');
  const singleSend = async e => {
    e.preventDefault(); setError(''); setFeedback(''); setFallbackUrl('');
    const to = destination.trim();
    if (!recipientName.trim() || !recipientCity.trim() || !to || !relationship || (relationship === 'Other' && !relationshipNote.trim()) || !message.trim()) {
      setError('Fill in their name, city, contact details, how you know them and a message.'); return;
    }
    if (channel === 'EMAIL' && !EMAIL_RE.test(to)) { setError('Please enter a valid email address.'); return; }
    if (channel !== 'EMAIL' && !/^\+?[0-9 ()-]{8,22}$/.test(to)) { setError('Enter a phone number including country code.'); return; }
    // Reserve the popup synchronously so browsers do not block opening Gmail after an API call.
    const popup = window.open('', '_blank');
    setSending(true);
    try {
      const actualRelationship = relationship === 'Other' ? relationshipNote.trim() : (relationshipNote.trim() ? `${relationship} — ${relationshipNote.trim()}` : relationship);
      const response = await invitationsApi.prepare({ kind, specialty, recipientName, recipientCity, channel, destination: to, relationship: actualRelationship, tone, message });
      const publicLink = fullLink(response.signupPath);
      const body = addLink(`Inviting: ${recipientName} (${chosen.title})\nCity: ${recipientCity}\nHow we know each other: ${actualRelationship}\n\n${message}`, publicLink);
      let url;
      if (channel === 'EMAIL') url = composeUrl({ to, subject, body });
      else if (channel === 'WHATSAPP') url = `https://wa.me/${to.replace(/\D/g, '')}?text=${encodeURIComponent(body)}`;
      else url = `sms:${to}?&body=${encodeURIComponent(body)}`;
      const opened = openExternal(popup, url);
      setFeedback(opened ? `${channel === 'EMAIL' ? 'Gmail compose' : channel === 'WHATSAPP' ? 'WhatsApp' : 'Messaging app'} opened with the invitation. You still need to send it there.` : 'Invitation prepared. Use the Open message button to continue.');
      refreshInbox();
    } catch (e2) { if (popup && !popup.closed) popup.close(); setError(e2?.message || 'Unable to prepare the invitation.'); }
    finally { setSending(false); }
  };
  const bulkSend = async () => {
    setBulkStatus(''); setFallbackUrl('');
    if (!bulkEmails.length || bulkEmails.length > 50 || badEmails.length) {
      setBulkStatus(badEmails.length ? `Check these email addresses: ${badEmails.slice(0, 3).join(', ')}` : 'Enter between 1 and 50 email addresses.'); return;
    }
    const popup = window.open('', '_blank');
    setBulkLoading(true);
    try {
      const bulkMsg = `Hello,\n\nI'd love to invite you to join ANANDUM—a wellness community for seafarers, families, practitioners, resorts and retreats. I thought it might be useful to you.\n\nCreate your free account using my invitation link below.\n\nWarm regards,\n${senderName}`;
      const response = await invitationsApi.bulk({ emails: bulkEmails, message: bulkMsg });
      const url = composeUrl({ bcc: bulkEmails.join(','), subject, body: addLink(bulkMsg, fullLink(response.signupPath)) });
      const opened = openExternal(popup, url);
      setBulkStatus(opened ? `Gmail compose opened with ${bulkEmails.length} contacts in BCC. Review and press Send in Gmail.` : 'Invitation prepared. Click Open Gmail compose to continue.');
      refreshInbox();
    } catch (e) { if (popup && !popup.closed) popup.close(); setBulkStatus(e?.message || 'Unable to prepare bulk invitations.'); }
    finally { setBulkLoading(false); }
  };
  // This is the SENDER'S PREVIEW, not an invitation addressed to the viewer.
  // Navigate to the actual signed-in inbox to accept invitations, never
  // mark a preview as accepted or expose development signup URLs here.
  const viewReceivedInvitations = () => {
    inboxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    void refreshInbox();
  };
  const copyLink = async () => {
    try {
      if (!link) throw Error(linkError || 'Personal link is still loading.');
      await navigator.clipboard.writeText(link);
      setFeedback('Your personal signup link has been copied.');
    } catch { setFeedback('Copy the invite link from the field below.'); }
  };
  const accept = async id => {
    setPendingAccept(id);
    try { await invitationsApi.accept(id); await refreshInbox(); }
    catch (e) { setInboxError(e?.message || 'Could not accept this invitation.'); }
    finally { setPendingAccept(''); }
  };
  return <main className="ai-page" aria-label="Invite to Anandum">
    <section className="ai-hero">
      <div className="ai-hero-copy"><h1>Bring Your Crew, Your Family And The People Who Help You</h1>
        <p>Seafarers, families and crews know who really helps. Invite a crewmate or family member, a counsellor, yoga teacher, fitness coach, or the homestay, resort or ashram you love.</p>
        <div className="ai-hero-actions"><button className="ai-primary" type="button" onClick={() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Send an invitation</button>
          <button className="ai-outline" type="button" disabled title="Invitation tracking is planned for a later release">See who has joined (coming soon)</button></div>
      </div>
      <div
        className="ai-hero-carousel"
        role="region"
        aria-label="Invitation illustration slideshow"
        aria-roledescription="carousel"
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        onFocusCapture={() => setHeroPaused(true)}
        onBlurCapture={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setHeroPaused(false);
        }}
      >
        <div className="ai-hero-image-stage">
          <img
            key={heroIndex}
            src={HERO_SLIDES[heroIndex].src}
            alt={HERO_SLIDES[heroIndex].alt}
            className="ai-hero-carousel-image"
            loading="eager"
            decoding="async"
          />
        </div>
        <div className="ai-hero-carousel-controls">
          <button type="button" className="ai-slide-arrow" aria-label="Previous illustration" onClick={() => changeHero(-1)}><ChevronLeft size={17}/></button>
          <div className="ai-slide-dots" aria-label="Choose illustration">
            {HERO_SLIDES.map((slide, index) => <button
              key={slide.src}
              type="button"
              className={`ai-slide-dot ${heroIndex === index ? 'is-active' : ''}`}
              aria-label={`Show illustration ${index + 1} of ${HERO_SLIDES.length}`}
              aria-current={heroIndex === index ? 'true' : undefined}
              onClick={() => setHeroIndex(index)}
            />)}
          </div>
          <button type="button" className="ai-slide-arrow" aria-label="Next illustration" onClick={() => changeHero(1)}><ChevronRight size={17}/></button>
        </div>
      </div>
    </section>
    <section className="ai-main-section" ref={formRef}>
      <div className="ai-section-heading"><h2>Who Would You Like To Invite?</h2><p>Choose a kind of invitation. The message and recipient details change to match.</p></div>
      <div className="ai-type-grid">{TYPES.map(item => <button type="button" key={item.value} aria-pressed={kind === item.value}
        className={`ai-type-card ${kind === item.value ? 'selected' : ''}`} onClick={() => setKindValue(item.value)}>
        <img src={item.art} alt="" /><strong>{item.title}</strong><span>{item.detail}</span>
      </button>)}</div>
      {kind === 'FAMILY' && <div className="ai-family-note" role="note">
        <p><strong>This invites them to Anandüm only.</strong> They get their own account and are not added to your family.</p>
        <p>To add someone to your family, create a family invitation instead.</p>
        <Link to="/family">Open My family <ArrowRight size={14} aria-hidden="true" /></Link>
      </div>}
      <div className="ai-two-panel">
        <form className="ai-form-panel" onSubmit={singleSend}>
          <div className="ai-group"><div className="ai-label">{kind === 'PRACTITIONER' ? 'What Do They Do?' : kind === 'RESORT' ? 'What Kind Of Place?' : 'How Do You Know Them?' } <b>*</b></div>
            <div className="ai-choice-list">{SPECIALTIES[kind].map(item => <Choice key={item} active={specialty === item} onClick={() => setSpecialty(item)}>{item}</Choice>)}</div></div>
          <div className="ai-form-grid"><Field label="Their Name" required><input value={recipientName} onChange={e => { const next = e.target.value; setMessage(prev => prev === scriptFor(tone, recipientName, kind, senderName) ? scriptFor(tone, next, kind, senderName) : prev); setRecipientName(next); }} maxLength={100} required placeholder="e.g. Ananya Joshi" /></Field>
            <Field label="Town Or City" required><input value={recipientCity} onChange={e => setRecipientCity(e.target.value)} maxLength={120} required placeholder="e.g. Kochi" /></Field></div>
          <div className="ai-group"><div className="ai-label">Send It By</div><div className="ai-choice-list ai-channels">{CHANNELS.map(({ value, label, Icon }) => <Choice key={value} active={channel === value} onClick={() => { setChannel(value); setDestination(''); }}><Icon size={15}/> {label}</Choice>)}</div>
            <input className="ai-contact-input" type={channel === 'EMAIL' ? 'email' : 'tel'} autoComplete="off" required value={destination} onChange={e => setDestination(e.target.value)}
              placeholder={channel === 'EMAIL' ? 'name@example.com' : '+91 9876543210'} aria-label={channel === 'EMAIL' ? 'Recipient email' : 'Recipient phone number with country code'} />
          </div>
          <div className="ai-group"><div className="ai-label">How You Know Them <b>*</b></div><div className="ai-choice-list">{KNOW.map(item => <Choice key={item} active={relationship === item} onClick={() => setRelationship(item)}>{item}</Choice>)}</div><input className="ai-contact-input" value={relationshipNote} maxLength={100} onChange={e => setRelationshipNote(e.target.value)} placeholder={relationship === 'Other' ? 'Tell us how you know them (required)' : 'Add a detail about how you know them (optional)'}/></div>
          <div className="ai-group"><div className="ai-label">Your Message <b>*</b></div><div className="ai-choice-list">{TONES.map(item => <Choice key={item.value} active={tone === item.value} onClick={() => setToneValue(item.value)}>{item.label}</Choice>)}</div>
            <textarea value={message} onChange={e => setMessage(e.target.value)} rows={7} maxLength={3000} required aria-label="Edit your invitation message" />
            <small>The message is editable. Your invitation link will be added automatically.</small>
          </div>
          {error && <div role="alert" className="ai-alert ai-error"><AlertCircle size={16}/>{error}</div>}
          {feedback && <div role="status" className="ai-alert ai-success"><Check size={16}/>{feedback}</div>}
          {fallbackUrl && <a className="ai-external-link" href={fallbackUrl} target="_blank" rel="noopener noreferrer">Open message <ExternalLink size={15}/></a>}
          <div className="ai-form-footer"><button type="submit" className="ai-primary" disabled={sending}><Send size={15}/> {sending ? 'Preparing…' : 'Send invitation'}</button></div>
        </form>
        <aside className="ai-preview-panel">
          <div className="ai-preview-toggle"><Choice active={previewType === 'EMAIL'} onClick={() => setPreviewType('EMAIL')}>Email</Choice><Choice active={previewType === 'MESSAGE'} onClick={() => setPreviewType('MESSAGE')}>Chat message</Choice></div>
          <h3>Seafarers would love to book you</h3>{previewType === 'EMAIL' ? <div className="ai-email-heading"><p>From: {senderName} via ANANDUM</p><p>Subject: {subject}</p></div> : <p className="ai-chat-heading">Message preview · {senderName}</p>}
          <img className="ai-preview-beach" src={beachArt} alt="Peaceful seaside beach" />
          <h3>{kind === 'PRACTITIONER' ? 'Seafarers would love to book you' : kind === 'RESORT' ? 'Share your wonderful stay with seafarers' : 'Bring the people who matter together'}</h3>
          <p className="ai-message-preview">{message || 'Your personal message will appear here.'}</p>
          <div className="ai-preview-accept-guide">
            <strong>Received an invitation?</strong>
            <p>Already on ANANDUM? Open your invitations below and select <b>Accept invitation</b> on the invitation sent to you. If you are new, open the signup link you received to create an account.</p>
            <button type="button" className="ai-primary ai-preview-inbox-button" onClick={viewReceivedInvitations}>
              <Inbox size={16} /> View &amp; accept invitation
            </button>
          </div>
          <div className="ai-preview-footnote">This is an example of the message your recipient sees. Only the intended recipient can accept their invitation.</div>
        </aside>
      </div>
    </section>
    <section className="ai-link-box"><div><h2>Or Share Your Personal Invite Link</h2><p>Anyone who joins using this link will land on the Anandum signup page, where they can choose their account type.</p></div>
      <div className="ai-link-row"><input type="text" aria-label="Personal invitation link" readOnly value={link || (linkError ? linkError : 'Loading your invitation link…')} onFocus={e => e.target.select()}/><button className="ai-primary" type="button" onClick={copyLink} disabled={!link}><Copy size={15}/> Copy link</button></div>
    </section>
    <section className="ai-bulk-box" ref={bulkRef}><div><h2>Invite Many At Once</h2><p>For fleet welfare teams, crew networks and family groups. Add up to 50 email addresses. Your Gmail message will put everyone in BCC.</p><p className="ai-muted">No message is sent until you press Send in Gmail.</p></div>
      <div className="ai-bulk-input"><textarea rows={5} aria-label="Bulk invite email addresses" value={bulkText} onChange={e => setBulkText(e.target.value)} placeholder="Paste email addresses separated by commas, spaces or new lines"/>
        <div className="ai-bulk-meta"><span className={bulkEmails.length > 50 || badEmails.length ? 'ai-text-error' : ''}>{bulkEmails.length} / 50 unique emails{badEmails.length ? ` · ${badEmails.length} invalid` : ''}</span><button type="button" className="ai-primary" onClick={bulkSend} disabled={bulkLoading || !bulkEmails.length || bulkEmails.length > 50 || !!badEmails.length}>{bulkLoading ? 'Preparing…' : 'Send invite'}</button></div>
        {bulkStatus && <p role="status" className="ai-bulk-status">{bulkStatus}</p>}
        {fallbackUrl && <a className="ai-external-link" href={fallbackUrl} target="_blank" rel="noopener noreferrer">Open Gmail compose <ExternalLink size={15}/></a>}
      </div>
    </section>
    <section className="ai-inbox" ref={inboxRef}><div className="ai-section-heading ai-inbox-title"><div><h2>Invitations For You</h2><p>Already have an Anandum account? Accept invitations sent to your registered email here.</p></div><button type="button" onClick={refreshInbox} className="ai-outline">Refresh inbox</button></div>
      {inboxError && <p className="ai-alert ai-error" role="alert">{inboxError}</p>}
      {inboxLoading ? <p className="ai-muted">Loading invitations…</p> : inbox.length ? <div className="ai-inbox-grid">{inbox.map(item => <article key={item.id} className="ai-inbox-item"><div><strong>{item.senderName} invited you</strong><small>{new Date(item.createdAt).toLocaleDateString('en-IN')}</small></div><p>{item.message}</p><span className="ai-status">{item.status === 'ACCEPTED' ? 'Accepted' : 'Waiting for your response'}</span>{item.status === 'PREPARED' && <button type="button" className="ai-primary" disabled={pendingAccept === item.id} onClick={() => accept(item.id)}>{pendingAccept === item.id ? 'Accepting…' : 'Accept invitation'}</button>}</article>)}</div> : <div className="ai-inbox-empty"><Inbox size={22}/><span>No invitations have arrived in your Anandum account yet.</span></div>}
    </section>
    <section className="ai-landing-section"><div className="ai-section-heading"><h2>What They See When They Open It</h2><p>A personal signup page with your name on it, followed by a choice of Anandum account type.</p></div>
      <div className="ai-landing-card"><img src={landingArt} alt="A quiet place by the sea" /><div><span className="ai-kicker"><Users size={15}/> {senderName} invited you</span><h3>Seafarers Are Looking For A Counsellor Or Therapist</h3><p>Meet people at sea in their ship's time—by video, voice or chat. Practitioners, resort owners and families can find their place in Anandum too.</p>
        <div className="ai-steps"><span>Step 1<br/><strong>Open your invitation link</strong></span><span>Step 2<br/><strong>Choose account type</strong></span><span>Step 3<br/><strong>Create your account</strong></span><span>Step 4<br/><strong>Explore Anandum</strong></span></div>
        <a className="ai-primary ai-demo-link" href={link || '/signup'}>Preview signup <ArrowRight size={16}/></a></div></div>
    </section>
  </main>;
}
