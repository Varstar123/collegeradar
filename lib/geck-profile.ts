export const geckSources = {
  home: 'https://www.geckkd.ac.in/',
  brochure: 'https://www.geckkd.ac.in/upload/Placement_bro_2025.pdf',
  admission: 'https://www.geckkd.ac.in/upload/news/admission-notification.pdf',
  hostel: 'https://www.geckkd.ac.in/hostel.php',
  canteen: 'https://www.geckkd.ac.in/canteen.php',
};
export type CollegePhoto = { src: string; title: string; caption: string; source?: string; description?: string; credit?:string; license?:string; licenseUrl?:string; capturedOn?:string };
export const campusPhotos: CollegePhoto[] = [
  { src:'/assets/geck/campus-wide.jpg',title:'A first look at your next campus.',caption:'Main academic building · Official college photograph',source:geckSources.home },
  { src:'/assets/geck/campus-about.jpeg',title:'The everyday spaces of GECK.',caption:'Campus entrance · Official college photograph',source:'https://www.geckkd.ac.in/about.php' },
  { src:'/assets/geck/hostel.jpeg',title:'Beyond the classroom.',caption:'Ladies hostel · Official college photograph',source:geckSources.hostel },
];
export const geckCourses = [
  'Applied Electronics and Instrumentation Engineering', 'Civil Engineering', 'Chemical Engineering',
  'Computer Science and Design', 'Electronics and Communication Engineering', 'Mechanical Engineering', 'Electrical and Computer Engineering',
];
export const geckLabs: CollegePhoto[] = [
  {src:'/assets/geck/brochure-p18-0.jpeg',title:'Chemical Engineering Lab',caption:'Chemical engineering',source:geckSources.brochure},
  {src:'/assets/geck/brochure-p18-1.jpeg',title:'Geotechnical Engineering Lab',caption:'Civil engineering',source:geckSources.brochure},
  {src:'/assets/geck/brochure-p18-2.jpeg',title:'Thermal Engineering Lab',caption:'Mechanical engineering',source:geckSources.brochure},
  {src:'/assets/geck/brochure-p18-3.jpeg',title:'Research Lab',caption:'Research facilities',source:geckSources.brochure},
  {src:'/assets/geck/brochure-p18-4.jpeg',title:'Software Design and Development Lab',caption:'Computing',source:geckSources.brochure},
  {src:'/assets/geck/brochure-p18-5.jpeg',title:'Digital Electronics Lab',caption:'Electronics',source:geckSources.brochure},
];
export const geckClubs = [
  {title:'IEEE student branch',src:'/assets/geck/ieee.jpeg',text:'Technical workshops, projects and professional networking.',source:'https://www.geckkd.ac.in/ieee.php'},
  {title:'National Service Scheme',src:'/assets/geck/nss.jpg',text:'Volunteering, community projects and service activities.',source:'https://www.geckkd.ac.in/nss.php'},
  {title:'The Media People',src:'/assets/geck/media.png',text:'Photography, video, design and student storytelling.',source:'https://www.geckkd.ac.in/media.php'},
];
export const geckFees = [
  {name:'Tuition',amount:6300,group:'CEE-listed charges'},
  {name:'Admission',amount:240,group:'CEE-listed charges'},
  {name:'Special fee (R)',amount:1740,group:'CEE-listed charges'},
  {name:'Special fee (PD)',amount:370,group:'CEE-listed charges'},
  {name:'Caution deposit',amount:1000,group:'CEE-listed charges'},
  {name:'Bus',amount:1300,group:'Institution / university'},
  {name:'Administration',amount:1050,group:'Institution / university'},
  {name:'Affiliation',amount:790,group:'Institution / university'},
  {name:'Arts & sports',amount:530,group:'Institution / university'},
  {name:'Examination',amount:1885,group:'Institution / university'},
  {name:'PTA fund',amount:7500,group:'Other listed funds'},
  {name:'Co-operative membership',amount:210,group:'Other listed funds'},
  {name:'Student welfare',amount:2500,group:'Other listed funds'},
  {name:'Alumni fund',amount:1000,group:'Other listed funds'},
  {name:'Career guidance & placement cell fund',amount:1000,group:'Other listed funds'},
];
export const geckRecruiters = [
  { name:'PlanetSpark',logo:'/assets/recruiters/planet-spark-brochure.png',scale:1 },
  { name:'Larsen & Toubro',logo:'/assets/recruiters/larsen-toubro-brochure.png',scale:1 },
  { name:'Quest',logo:'/assets/recruiters/quest-brochure.png',scale:1 },
  { name:'Yokogawa India',logo:'/assets/recruiters/yokogawa-brochure.png',scale:1 },
  { name:'Walkaroo',logo:'/assets/recruiters/walkaroo-brochure.png',scale:1 },
  { name:'Schneider Electric',logo:'/assets/recruiters/schneider-electric-brochure.png',scale:1 },
  { name:'UST',logo:'/assets/recruiters/ust-brochure.png',scale:1 },
  { name:'Aarbee Structures',logo:'/assets/recruiters/aarbee-brochure.png',scale:1 },
  { name:'Sutherland',logo:'/assets/recruiters/sutherland-brochure.png',scale:1 },
  { name:'OPmobility',logo:'/assets/recruiters/opmobility-brochure.png',scale:1 },
  { name:'Digital Core Technologies',logo:'/assets/recruiters/digital-core-brochure.png',scale:1 },
  { name:'Sobha',logo:'/assets/recruiters/sobha-brochure.png',scale:1 },
  { name:'Jaya Hind',logo:'/assets/recruiters/jaya-hind-brochure.png',scale:1 },
  { name:'Ashok Leyland',logo:'/assets/recruiters/ashok-leyland-brochure.png',scale:1 },
  { name:'myG',logo:'/assets/recruiters/myg-brochure.png',scale:1 },
  { name:'Digital University Kerala',logo:'/assets/recruiters/duk-brochure.png',scale:1 },
  { name:'Stellantis',logo:'/assets/recruiters/stellantis-brochure.png',scale:1 },
  { name:'Wheels India Limited',logo:'/assets/recruiters/wheels-india-brochure.png',scale:1 },
  { name:'Daesung Parts',logo:'/assets/recruiters/daesung-brochure.png',scale:1 },
  { name:'IP Rings',logo:'/assets/recruiters/ip-rings-brochure.png',scale:1 },
  { name:'ZF Rane',logo:'/assets/recruiters/zf-rane-brochure.png',scale:1 },
  { name:'Chemraw',logo:'/assets/recruiters/chemraw-brochure.png',scale:1 },
  { name:'TATA Electronics (Wistron)',logo:'/assets/recruiters/tata-wistron-brochure.png',scale:1 },
  { name:'Paradigm',logo:'/assets/recruiters/paradigm-brochure.png',scale:1 },
  { name:'HCLTech',logo:'/assets/recruiters/hcltech-brochure.png',scale:1 },
  { name:'Sophrosyne Technologies',logo:'/assets/recruiters/sophrosyne-brochure.png',scale:1 },
  { name:'Welspun',logo:'/assets/recruiters/welspun-brochure.png',scale:1 },
  { name:'TCS',logo:'/assets/recruiters/tcs-brochure.png',scale:1 },
  { name:'QBurst',logo:'/assets/recruiters/qburst-brochure.png',scale:1 },
  { name:'VKC',logo:'/assets/recruiters/vkc-brochure.png',scale:1 },
  { name:'Hyosung',logo:'/assets/recruiters/hyosung-brochure.png',scale:1 },
];

export const geckCoursePhotos: Record<string, {src: string; alt: string}> = {
  'Applied Electronics and Instrumentation Engineering': {src:'/assets/geck/brochure-p18-3.jpeg',alt:'Research laboratory pictured in the official GECK brochure'},
  'Civil Engineering': {src:'/assets/geck/brochure-p18-1.jpeg',alt:'GECK geotechnical engineering laboratory'},
  'Chemical Engineering': {src:'/assets/geck/brochure-p18-0.jpeg',alt:'GECK chemical engineering laboratory'},
  'Computer Science and Design': {src:'/assets/geck/brochure-p18-4.jpeg',alt:'GECK software design and development laboratory'},
  'Electronics and Communication Engineering': {src:'/assets/geck/brochure-p18-5.jpeg',alt:'GECK digital electronics laboratory'},
  'Mechanical Engineering': {src:'/assets/geck/brochure-p18-2.jpeg',alt:'GECK thermal engineering laboratory'},
};
