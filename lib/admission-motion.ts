type OrbitGeometry = {
 width:number;
 offsetFraction:number;
 tilt:number;
 roll:number;
 depth:number;
};

import type { JourneyStep } from './admission-journey';

// CSS optimizers may serialize 640ms as .64s. Web Animations always takes ms.
export function journeyDurationMs(cssTime:string,fallback=640):number{
 const match=/^(\d*\.?\d+)(ms|s)$/i.exec(cssTime.trim());
 if(!match)return fallback;
 const value=Number(match[1])*(match[2].toLowerCase()==='s'?1000:1);
 return Number.isFinite(value)?value:fallback;
}

export type JourneyNavigation = {
 step:JourneyStep;
 from:JourneyStep;
 phase:'idle'|'moving';
 direction:1|-1;
 sequence:number;
};
export type JourneyNavigationEvent =
 | {type:'start';to:JourneyStep;direction:1|-1;reduced:boolean}
 | {type:'motion-finished';sequence:number}
 | {type:'reset'}
 | {type:'cancel'};

export const initialJourneyNavigation:JourneyNavigation={step:'audience',from:'audience',phase:'idle',direction:1,sequence:0};

export function journeyNavigationReducer(state:JourneyNavigation,event:JourneyNavigationEvent):JourneyNavigation{
 if(event.type==='start'){
  if(state.phase!=='idle'||event.to===state.step)return state;
  return {...state,from:state.step,step:event.to,direction:event.direction,phase:event.reduced?'idle':'moving',sequence:state.sequence+1};
 }
 if(event.type==='reset')return {...initialJourneyNavigation,sequence:state.sequence+1};
 if(event.type==='cancel')return {...state,phase:'idle',sequence:state.sequence+1};
 if(event.sequence!==state.sequence)return state;
 if(event.type==='motion-finished'&&state.phase==='moving')return {...state,phase:'idle'};
 return state;
}

// Travel along an elliptical orbit while spinning around the sheet's own axis.
// Both layers share one clock, so the independent movements settle together.
export function journeyOrbitFrames(side:'left'|'right',incoming:boolean,geometry:OrbitGeometry){
 const direction=side==='left'?-1:1;
 const sideAngle=Math.PI/3;
 const radiusX=geometry.width*geometry.offsetFraction/Math.sin(sideAngle);
 const radiusZ=geometry.depth/(1-Math.cos(sideAngle));
 const travel=[];const spin=[];
 for(let index=0;index<=32;index++){
  const progress=index/32;
  const phase=incoming?1-progress:progress;
  const angle=direction*sideAngle*phase;
  const x=radiusX*Math.sin(angle);
  const y=12*Math.sin(Math.PI*progress);
  const z=radiusZ*(Math.cos(angle)-1);
  // Exactly one sheet is foremost on either side of the handoff. No CSS
  // z-index transition competes with this animation or leaks into the next turn.
  const foremost=incoming?progress>=.5:progress<.5;
  travel.push({offset:progress,transform:`translate3d(${x}px, ${y}px, ${z}px)`,zIndex:foremost?'30':'20'});
  // The reference leads with a fan-like lean, then reveals/turns the face.
  // A squared spin phase lets the departing page remain readable longer.
  const turn=geometry.tilt*phase*phase;
  const lean=geometry.roll*phase+8*Math.sin(Math.PI*phase);
  spin.push({offset:progress,transform:`rotateY(${-direction*turn}deg) rotateZ(${direction*lean}deg) scale(${1-.12*phase})`});
 }
 return {travel,spin};
}
