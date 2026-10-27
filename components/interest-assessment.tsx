'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import catalogue from '@/lib/onboarding-catalogue.json';
import {
  answeredQuestionCount, assessmentQuestions, assessmentSyllabusSource, buildAssessmentResult,
  engineeringAreas, interestOptions, isAssessmentAnswer, unsureOption,
  type AssessmentAnswers, type EngineeringAreaId, type ReasoningQuestion,
} from '@/lib/keam-assessment';
import styles from './interest-assessment.module.css';
import { useAuthOverlay } from './auth-overlay';

const resultDraftKey = 'cr-assessment-results-v1';

function AreaIcon({ area }: { area: EngineeringAreaId }) {
  const shapes: Record<EngineeringAreaId, ReactNode> = {
    computing: <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="m8 8-2 2 2 2m8-4 2 2-2 2m-6 9h4m-2-4v4"/></>,
    electronics: <><rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9 3v4m6-4v4m-6 10v4m6-4v4M3 9h4m-4 6h4m10-6h4m-4 6h4"/></>,
    mechanical: <><circle cx="12" cy="12" r="4"/><path d="m9 3-1 3-3 1-2 3 2 2-1 3 3 2 1 3h4l1-3 3-1 2-3-2-2 1-3-3-2-1-3H9Z"/></>,
    civil: <><path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6M9 10h.01M15 10h.01M12 4V2"/></>,
    process: <><path d="M9 3h6m-5 0v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 15h8"/><circle cx="11" cy="17" r=".5"/></>,
  };
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[area]}</svg>;
}

function courseLabel(course: string) {
  if (course === 'B.Tech. (Agrl. Engg.)') return 'Agricultural Engineering (B.Tech.)';
  return course.includes('including Block Chain') && !course.endsWith(')') ? `${course})` : course;
}

export default function InterestAssessment({ onExplore, signedIn, onResumeResults }: { onExplore: (area: string, courses: string[]) => void; signedIn: boolean; onResumeResults: () => void }) {
  const openAuth = useAuthOverlay();
  const [answers, setAnswers] = useState<AssessmentAnswers>({});
  const [page, setPage] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [awaitingLogin, setAwaitingLogin] = useState(false);
  const loadingHeading = useRef<HTMLHeadingElement>(null);
  const questionHeading = useRef<HTMLLegendElement>(null);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const question = assessmentQuestions[page];
  const area = engineeringAreas.find(item => item.id === question.area)!;
  const answered = answeredQuestionCount(answers);
  const complete = isAssessmentAnswer(question, answers[question.id]);
  const result = showResults && signedIn ? buildAssessmentResult(answers) : null;

  useEffect(() => {
    // A completed check can survive the trip to Google or an email confirmation.
    try {
      const draft = JSON.parse(sessionStorage.getItem(resultDraftKey) || 'null');
      if (!draft || draft.version !== 1 || !draft.answers || typeof draft.savedAt !== 'number' || Date.now() - draft.savedAt > 86400000) return;
      const restored: AssessmentAnswers = {};
      for (const item of assessmentQuestions) {
        if (!isAssessmentAnswer(item, draft.answers[item.id])) return;
        restored[item.id] = draft.answers[item.id];
      }
      setAnswers(restored);
      setPage(assessmentQuestions.length - 1);
      setAwaitingLogin(true);
    } catch { /* The in-page check still works when browser storage is unavailable. */ }
  }, []);

  useEffect(() => {
    if (!awaitingLogin || !signedIn) return;
    setAwaitingLogin(false);
    setPreparing(true);
    onResumeResults();
  }, [awaitingLogin, signedIn, onResumeResults]);

  useEffect(() => {
    if (!preparing || !signedIn) return;
    const timer = window.setTimeout(() => {
      setPreparing(false);
      setShowResults(true);
      try { sessionStorage.removeItem(resultDraftKey); } catch { /* Optional resume storage. */ }
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [preparing, signedIn]);

  useEffect(() => {
    const target = preparing ? loadingHeading.current : showResults ? resultsHeading.current : questionHeading.current;
    const dialog = target?.closest('dialog');
    if (!dialog?.open) return;
    dialog.scrollTop = 0;
    target?.focus({ preventScroll: true });
  }, [page, showResults, preparing]);

  if (preparing && signedIn) return <div className={`${styles.assessment} ${styles.preparing}`} data-assessment-loading>
    <div className={styles.radar} aria-hidden="true"><svg viewBox="0 0 80 80" fill="none"><circle cx="40" cy="40" r="32"/><circle cx="40" cy="40" r="21"/><circle cx="40" cy="40" r="10"/><path d="M40 8v64M8 40h64"/><g className={styles.radarSweep}><path d="M40 40 62 18"/><circle cx="62" cy="18" r="3"/></g><circle cx="40" cy="40" r="3"/></svg></div>
    <span className={styles.preparingEyebrow}>25 answers. Your next direction.</span>
    <h2 ref={loadingHeading} tabIndex={-1}>Bringing your answers together</h2>
    <p className={styles.intro} role="status">Preparing your branch suggestions from your project interests and topic answers.</p>
    <div className={styles.preparingAreas} aria-hidden="true">{engineeringAreas.map(item => <span className={styles.areaIcon} data-area={item.id} key={item.id}><AreaIcon area={item.id}/></span>)}</div>
    <div className={styles.loadingTrack} aria-hidden="true"><span/></div>
    <p className={styles.preparingNote}>A starting point for exploring what you could study next.</p>
  </div>;

  if (result) return <div className={styles.assessment} data-assessment-results>
    <h2 ref={resultsHeading} tabIndex={-1}>Your B.Tech branches to explore</h2>
    <p className={styles.intro}>{result.noInterestSignal
      ? 'Your answers do not show a clear project interest yet. Explore all five areas and try a small activity before narrowing your choices.'
      : result.balancedInterests
        ? 'Your interests are evenly spread across the five areas. Keep several branches open and compare what you would actually study.'
        : 'Start with the areas below. Your project interests lead the suggestions; the topic questions show what you can practise next.'}</p>
    <div className={styles.summary}>
      <span><strong>25</strong> questions completed</span>
      <span><strong>{result.correct}/15</strong> topic questions correct</span>
      <span><strong>{15 - result.attempted}</strong> marked not sure</span>
    </div>
    <div className={styles.recommendations}>
      {result.recommended.map(item => <article key={item.id} className={styles.branch} data-area={item.id}>
        <div className={styles.branchHeading}><span className={styles.areaIcon} data-area={item.id}><AreaIcon area={item.id}/></span><div><h3>{item.name}</h3><p>{item.description}</p></div></div>
        <div className={styles.signals}><span>Project interest <strong>{item.interest}/6</strong></span><span>Topic questions <strong>{item.correct}/3 correct</strong></span></div>
        <p className={styles.branchReason}>{item.interest >= 4 ? 'Your answers show interest in projects in this area.' : item.interest > 0 ? 'You showed some curiosity about projects in this area.' : 'Try a project in this area to see whether it interests you.'} {item.correct < 3 ? 'Revisit the topic explanations below; a missed answer does not rule out these courses.' : 'You answered all three sample topic questions correctly.'}</p>
        <h4>B.Tech courses to investigate</h4>
        <ul className={styles.courses}>{item.courses.slice(0, 4).map(course => <li key={course}>{courseLabel(course)}</li>)}</ul>
        {item.courses.length > 4 && <details className={styles.related}><summary>See {item.courses.length - 4} related course labels</summary><ul className={styles.courses}>{item.courses.slice(4).map(course => <li key={course}>{courseLabel(course)}</li>)}</ul></details>}
        <p className={styles.activity}><strong>Try next:</strong> {item.activity}</p>
        <button type="button" className={styles.explore} onClick={() => onExplore(item.name, item.courses.map(courseLabel))}>Explore colleges with these courses in mind <span aria-hidden="true">↗</span></button>
      </article>)}
    </div>
    <details className={styles.method} open>
      <summary>How your suggestions are chosen</summary>
      <p>Each area has two project-interest questions, scored 0–3 each, and three topic questions, worth one point per correct answer. “Not sure” earns no topic point and is counted separately. There is no negative marking.</p>
      <p>Areas are ordered by interest points, then topic answers correct. Up to three areas with the highest interest points are shown, with ties included; areas with zero interest points appear only when all interests are equal. The points are not combined into a suitability percentage.</p>
      <div className={styles.tableWrap}><table><caption>All five areas</caption><thead><tr><th scope="col">Area</th><th scope="col">Interest</th><th scope="col">Topic questions</th></tr></thead><tbody>{result.scores.map(item => <tr key={item.id}><th scope="row">{item.name}</th><td>{item.interest}/6</td><td>{item.correct}/3 correct<br/><small>{3 - item.attempted} not sure</small></td></tr>)}</tbody></table></div>
      <p>These are broad exploration groups, not a validated aptitude diagnosis, a KEAM mock score, an eligibility check or an admission prediction. Hybrid courses can appear in more than one group.</p>
    </details>
    <details className={styles.review}>
      <summary>Review the 15 topic answers and explanations</summary>
      <ol>{assessmentQuestions.filter((item): item is ReasoningQuestion => item.kind === 'reasoning').map(item => <li key={item.id} data-correct={answers[item.id] === item.correct}>
        <h3>{item.prompt}</h3>
        <p><strong>Your answer:</strong> {answers[item.id] === 4 ? 'Not sure / not learned yet' : item.options[answers[item.id]!]}</p>
        <p><strong>Correct answer:</strong> {item.options[item.correct]}</p>
        <p>{item.explanation}</p>
      </li>)}</ol>
    </details>
    <p className={styles.source}>Original topic questions use concepts from the <a href={assessmentSyllabusSource} target="_blank" rel="noopener noreferrer">CEE KEAM 2026 syllabus</a>. Course labels come from the <a href={catalogue.source} target="_blank" rel="noopener noreferrer">2025 Phase 2 engineering allotment report</a>; some are alternate labels for related courses. Confirm current availability, eligibility, fees and syllabuses before applying.</p>
    <button type="button" className={styles.secondary} onClick={() => { setShowResults(false); setPage(0); }}>Review or change my answers</button>
  </div>;

  const options = question.kind === 'reasoning' ? [...question.options, unsureOption] : interestOptions;
  return <div className={styles.assessment} data-keam-assessment>
    <h2>KEAM B.Tech branch finder</h2>
    <p className={styles.intro}>25 questions: 15 on maths, physics and chemistry, then 10 on engineering projects. Start without an account; sign in when you’re ready to see your free results.</p>
    <div className={styles.progress}>
      <span>Question {page + 1} of {assessmentQuestions.length}</span><span>{answered} answered</span>
      <progress max={assessmentQuestions.length} value={answered} aria-label={`${answered} of ${assessmentQuestions.length} questions answered`}/>
    </div>
    <form onSubmit={event => {
      event.preventDefault();
      if (!complete) return;
      if (page < assessmentQuestions.length - 1) setPage(page + 1);
      else {
        const missing = assessmentQuestions.findIndex(item => !isAssessmentAnswer(item, answers[item.id]));
        if (missing >= 0) setPage(missing);
        else if (signedIn) setPreparing(true);
        else {
          try { sessionStorage.setItem(resultDraftKey, JSON.stringify({ version: 1, answers, savedAt: Date.now() })); } catch { /* Keep answers in component state if storage is blocked. */ }
          setAwaitingLogin(true);
          openAuth('login', undefined, 'assessment-results');
        }
      }
    }}>
      <div key={question.id} className={styles.questionPanel} data-question-id={question.id} data-kind={question.kind} data-area={question.area}>
        <div className={styles.questionType}><span className={styles.areaIcon} data-area={question.area}><AreaIcon area={question.area}/></span><span>{question.kind === 'reasoning' ? question.topic : `Project interests · ${area.name}`}</span></div>
        <fieldset className={styles.question} aria-describedby={`help-${question.id}`}>
          <legend ref={questionHeading} tabIndex={-1}>{question.prompt}</legend>
          <p id={`help-${question.id}`}>{question.kind === 'reasoning' ? 'Choose one answer. It’s fine to say you haven’t learned this yet.' : 'There are no right or wrong answers here. Choose how curious you feel, even if you haven’t tried it.'}</p>
          <div className={styles.options}>
            {options.map((option, value) => <label key={value} className={styles.option} data-selected={answers[question.id] === value} data-unsure={question.kind === 'reasoning' && value === 4}>
              <input type="radio" name={question.id} value={value} checked={answers[question.id] === value} required onChange={() => setAnswers(previous => ({ ...previous, [question.id]: value }))}/>
              <span>{option}</span><span className={styles.selectedMark} aria-hidden="true">✓</span>
            </label>)}
          </div>
        </fieldset>
      </div>
      <div className={styles.navigation}><button type="button" className={styles.secondary} disabled={page === 0} onClick={() => setPage(page - 1)}>Back</button><button className={styles.primary} disabled={!complete}>{page === assessmentQuestions.length - 1 ? 'See my B.Tech suggestions' : 'Continue'}<span aria-hidden="true">→</span></button></div>
    </form>
    {awaitingLogin && !signedIn && <p className={styles.note} role="status">Your answers are ready. Sign in using the results button to view your suggestions.</p>}
    <p className={styles.note}>A course-exploration starter, not a validated aptitude test or KEAM rank prediction. You can close and reopen to continue. Completed answers stay in this tab while you sign in; they are not saved to your account.</p>
  </div>;
}
