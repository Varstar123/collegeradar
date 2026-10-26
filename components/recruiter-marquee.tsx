import { geckRecruiters } from '@/lib/geck-profile';

export default function RecruiterMarquee() {
  return <div className="recruiter-marquee" role="region" aria-label="Recruiter logos from the college brochure" tabIndex={0}>
    <div className="recruiter-marquee-track">{[0,1].map(copy=><ul className="recruiter-marquee-group" key={copy} aria-hidden={copy===1?true:undefined}>{geckRecruiters.map(recruiter=><li className="recruiter-logo-card" key={recruiter.name}><div className="recruiter-logo-frame"><img src={recruiter.logo} alt={`${recruiter.name} logo`} width="140" height="64" style={{transform:`scale(${recruiter.scale})`}} loading="eager"/></div><span>{recruiter.name}</span></li>)}</ul>)}</div>
  </div>;
}
