export const surveyCategories = [
 {id:'faculty',label:'Faculty & teaching',description:'Teaching quality, subject knowledge and approachability.',group:'Learning',required:true},
 {id:'classrooms',label:'Classrooms',description:'Seating, ventilation, equipment and everyday learning conditions.',group:'Learning',required:true},
 {id:'labs',label:'Labs & practical learning',description:'Equipment, hands-on access and practical instruction.',group:'Learning'},
 {id:'library',label:'Library & study spaces',description:'Books, digital resources and quiet study areas.',group:'Learning'},
 {id:'internet',label:'Internet & digital facilities',description:'Wi-Fi reliability, connectivity and student access.',group:'Learning'},
 {id:'sports',label:'Sports & fitness',description:'Facilities, coaching and opportunities to participate.',group:'Campus life'},
 {id:'campus_life',label:'Campus life',description:'Student culture, friendships and day-to-day experience.',group:'Campus life',required:true},
 {id:'events',label:'Events & clubs',description:'Cultural events, technical activities and active student clubs.',group:'Campus life'},
 {id:'hostels',label:'Hostels',description:'Room conditions, cleanliness, rules and essential facilities.',group:'Everyday needs'},
 {id:'canteen',label:'Canteen food',description:'Food quality, hygiene, variety and affordability.',group:'Everyday needs'},
 {id:'healthcare',label:'Healthcare & hospital access',description:'First aid, medical support and access to nearby hospitals.',group:'Everyday needs'},
 {id:'local_amenities',label:'Nearby food & accommodation',description:'Access to restaurants, hotels, shops and everyday services.',group:'Everyday needs'},
 {id:'transport',label:'Transport & connectivity',description:'Commute options, public transport and campus access.',group:'Everyday needs'},
 {id:'accessibility',label:'Accessibility & inclusion',description:'Accessible facilities and support for different student needs.',group:'Student support'},
 {id:'safety',label:'Safety & student support',description:'Campus safety, counselling and responsiveness to concerns.',group:'Student support'},
 {id:'placements',label:'Placement support',description:'Career guidance, placement training and opportunities you experienced.',group:'Future opportunities'},
 {id:'internships',label:'Internships & industry exposure',description:'Industry connections, internships and practical exposure.',group:'Future opportunities'},
 {id:'alumni',label:'Alumni engagement',description:'Access to alumni, mentoring and useful guidance.',group:'Future opportunities'},
] as const;
export type SurveyRatings = Record<string,number>;
export type SurveySummary = {category:string;average:number;responses:number;latest_response:string}[];
