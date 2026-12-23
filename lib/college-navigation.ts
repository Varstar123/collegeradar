export const collegeSections=[
 {id:'admissions',label:'ADMISSIONS'},
 {id:'fees',label:'FEES & QUOTAS'},
 {id:'placements',label:'PLACEMENTS'},
 {id:'recruiters',label:'RECRUITERS'},
 {id:'student-ratings',label:'SURVEY RATINGS'},
 {id:'written-reviews',label:'REVIEWS'},
 {id:'verification',label:'SOURCES'},
] as const;
export function collegeSectionOffset(navHeight:number,scrollPadding:number,scrollMargin:number){
 // Native anchor scrolling adds root scroll-padding and target scroll-margin.
 // Allow two pixels for fractional layout and smooth-scroll rounding.
 return Math.max(navHeight+20,scrollPadding+scrollMargin)+2;
}
export function currentCollegeSection(tops:number[],offset:number|number[],atBottom=false){
 if(atBottom)return collegeSections[collegeSections.length-1].id;
 let index=0;
 for(let i=0;i<tops.length;i++)if(tops[i]<=(Array.isArray(offset)?offset[i]:offset))index=i;
 return collegeSections[Math.min(index,collegeSections.length-1)].id;
}
