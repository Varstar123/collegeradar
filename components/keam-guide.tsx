'use client';

import { useState } from 'react';

const prospectus = 'https://www.cee.kerala.gov.in/keam2026/pdf/Prospectus.pdf';
const application = 'https://cee.kerala.gov.in/keamonline2026/pdf/howtoapply.pdf';
const notification = 'https://cee.kerala.gov.in/keam2026/noti_view/3/Upload1';
const stages = [
  { name: 'Before applying', title: 'Get your essentials ready.', summary: 'Check your route, eligibility and documents first.', steps: [
    ['Choose the right route', 'Engineering and B.Pharm use CEE entrance tests. Architecture needs NATA; medical and medical-allied routes need NEET-UG. Register separately for NEET/NATA where required.', notification],
    ['Check engineering eligibility', 'For 2026: age 17 by 31 December; Physics and Mathematics plus Chemistry, with 45% combined. If Chemistry was not studied, the substitution order is Computer Science, Biotechnology, then Biology. SC/ST/SEBC and eligible PD candidates: 40%. Check nativity and course-specific conditions too.', notification],
    ['Prepare your documents', 'Keep SSLC/equivalent, birth-date and nativity proof, a recent photo and signature ready. Add reservation, disability and income documents where applicable. Use the certificate formats specified by CEE.', notification],
  ] },
  { name: 'While applying', title: 'One application. Five steps.', summary: 'Complete every stage in the official CEE portal.', steps: [
    ['Register once', 'Use an accessible email and mobile number. Save your application number and password. Already registered? Log in; do not create a second application.', 'https://www.cee.kerala.gov.in/keamonline2026/'],
    ['Fill and review', 'Check personal details, chosen courses, academic information, reservation claims and exam centre before final submission.', application],
    ['Pay the application fee', 'Engineering-only, 2026: ₹925 general/other categories, ₹400 SC, nil ST. Other course combinations and UAE centres have different charges. Confirm payment success in the portal.', notification],
    ['Upload and check', 'Upload clear images and certificates using the portal’s current size and format instructions. Preview every file; check names, signatures and official seals.', application],
    ['Save the acknowledgement', 'Finish all five stages. Download the acknowledgement and keep your receipt. A registration number alone does not complete the application.', application],
  ] },
  { name: 'After applying', title: 'Keep going after you submit.', summary: 'The exam is only one part of admission.', steps: [
    ['Check for defects', 'Revisit the candidate portal and clear defects by the notified deadline. Keep the acknowledgement; do not post it to CEE.', prospectus],
    ['Prepare for exam day', 'Follow your admit card’s date, centre and reporting instructions. Bring the admit card, specified photo ID and transparent ballpoint pen. Engineering: 180 minutes; Mathematics 75, Physics 45, Chemistry 30 questions. Correct +4; incorrect −1.', prospectus],
    ['Submit and verify board marks', 'Enter qualifying marks and upload mark lists during CEE’s separate window. Check board, year and subject details; defective documents can withhold your rank.', 'https://cee.kerala.gov.in/keam2026/noti_view/64/Upload1'],
    ['Register your college options', 'Rank publication is not a seat offer. Enter college–course preferences and confirm options for each phase unless CEE announces otherwise.', prospectus],
    ['Follow your allotment memo', 'Check the phase-specific payment and joining instructions. Keep receipts and original documents ready. Joining, upgrades, cancellation and refunds follow that phase’s rules.', prospectus],
  ] },
];

function StagePicture({ stage }: { stage: number }) {
  return <svg viewBox="0 0 300 180" className="keam-picture" data-stage={stage} role="img" aria-label={['Illustration of an identity card and document checklist', 'Illustration of an online application with successful payment', 'Illustration of a college and an admission checklist'][stage]}>
    <rect width="300" height="180" rx="16" fill="var(--guide-art-wash)" /><circle cx="246" cy="35" r="18" fill="#b5e83d" />
    {stage === 0 ? <><rect x="117" y="24" width="119" height="140" rx="9" fill="white" stroke="var(--guide-art-line)" /><path d="M142 54h65M160 84h47M160 112h47M160 140h34" stroke="var(--guide-art-line)" strokeWidth="6" strokeLinecap="round" /><path d="m136 82 6 6 10-13m-16 35 6 6 10-13m-16 35 6 6 10-13" fill="none" stroke="var(--guide-art-ink)" strokeWidth="3" /><rect x="45" y="75" width="95" height="69" rx="8" fill="var(--guide-art-wash)" stroke="var(--guide-art-line)" /><circle cx="70" cy="96" r="9" fill="var(--guide-art-ink)" /><path d="M55 123q15-27 30 0" fill="var(--guide-art-ink)" /><path d="M97 98h26m-26 13h18" stroke="var(--guide-art-line)" strokeWidth="4" /></> : stage === 1 ? <><rect x="50" y="29" width="190" height="119" rx="8" fill="white" stroke="var(--guide-art-line)" /><path d="M50 53h190" stroke="var(--guide-art-wash)" strokeWidth="2" /><circle cx="64" cy="42" r="3" fill="var(--guide-art-line)" /><circle cx="75" cy="42" r="3" fill="var(--guide-art-line)" /><path d="M73 74h89m-89 21h69" stroke="var(--guide-art-line)" strokeWidth="7" strokeLinecap="round" /><rect x="72" y="112" width="82" height="20" rx="5" fill="var(--guide-art-ink)" /><path d="M38 150h215l-12 12H51Z" fill="var(--guide-art-line)" /><circle cx="222" cy="118" r="28" fill="var(--guide-art-ink)" /><path d="m208 117 10 10 18-21" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></> : <><path d="m43 74 89-42 88 42" fill="var(--guide-art-line)" /><path d="M52 75h161v81H52Z" fill="white" stroke="var(--guide-art-line)" /><path d="M117 111h30v45h-30Z" fill="var(--guide-art-ink)" /><path d="M75 93h16v18H75Zm0 31h16v18H75Zm98-31h16v18h-16Zm0 31h16v18h-16Z" fill="var(--guide-art-line)" /><rect x="207" y="80" width="59" height="81" rx="7" fill="var(--guide-art-ink)" /><path d="m218 102 6 6 9-12m-15 29 6 6 9-12" fill="none" stroke="var(--guide-art-wash)" strokeWidth="3" /><path d="M238 103h16m-16 24h16" stroke="var(--guide-art-line)" strokeWidth="3" /></>}
  </svg>;
}

export default function KeamGuide() {
  const [active, setActive] = useState(0);
  const stage = stages[active];
  return <div className="keam-guide"><h2>KEAM, one step at a time.</h2><p className="keam-intro">A quick applicant guide, focused on engineering admissions.</p>

    <div className="keam-stage-buttons" role="group" aria-label="Application stage">{stages.map((item, index) => <button key={item.name} aria-pressed={active === index} aria-controls="keam-stage-content" onClick={() => setActive(index)}><span>{index + 1}</span>{item.name}</button>)}</div>
    <div id="keam-stage-content"><div className="keam-stage-heading"><div><h3>{stage.title}</h3><p>{stage.summary}</p></div><StagePicture stage={active} /></div>
    <ol className="keam-steps">{stage.steps.map(([title, text, source], index) => <li key={title}><span className="keam-step-number" aria-hidden="true">{index + 1}</span><div><h4>{title}</h4><p>{text}</p><a href={source} target="_blank" rel="noopener noreferrer">Official instructions ↗</a></div></li>)}</ol></div>
    <details className="keam-extra"><summary>Engineering rank: what counts?</summary><p>2026: 50% normalized entrance score + 50% normalized final-year qualifying marks. Mathematics : Physics : Chemistry (or permitted substitute) uses 5 : 3 : 2. Raw marks are not a rank prediction.</p><a href={`${prospectus}#page=60`} target="_blank" rel="noopener noreferrer">Prospectus §9.7.4 ↗</a></details>
    <div className="keam-source-footer"><strong>Keep CEE as your final reference</strong><p>Later notifications can revise dates and procedures. This guide does not determine your eligibility or submit an application.</p><a className="button" href="https://cee.kerala.gov.in/cee/index.php" target="_blank" rel="noopener noreferrer">Official CEE updates ↗</a><a href={prospectus} target="_blank" rel="noopener noreferrer">Read the 2026 prospectus ↗</a><p>Help: <a href="tel:04712332120">0471 2332120</a> / <a href="tel:04712338487">0471 2338487</a></p><small>Illustrations explain the steps; they are not screenshots of the application portal.</small></div>
  </div>;
}
