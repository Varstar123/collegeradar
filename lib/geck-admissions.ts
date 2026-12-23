// Transcribed from CEE's final last-rank tables, college code KKE.
// Each round declares its own column order: 2026 phase 1 moves BH before LA.
export const checkedOn='31 October 2026';
// CEE 2026 option-registration notification, fee schedule on page 5.
export const geckAnnualFee=8650;
export const cutoffBranches={AE:'Applied Electronics and Instrumentation Engineering',CE:'Civil Engineering',CH:'Chemical Engineering',CSD:'Computer Science and Design',EC:'Electronics and Communication Engineering',ME:'Mechanical Engineering',EL:'Electrical and Computer Engineering'};
export type CutoffBranch=keyof typeof cutoffBranches;
export const categories=['SM','EZ','MU','LA','DV','VK','BH','BX','KN','KU','SC','ST','EW','FW','SD','PD'] as const;
export type CutoffCategory=typeof categories[number];
export type CutoffPhase=number|'spot';
export const categoryLabels:Record<CutoffCategory,string>={SM:'State merit',EZ:'Ezhava',MU:'Muslim',LA:'Latin Catholic and Anglo Indian',DV:'Dheevara and related communities',VK:'Viswakarma and related communities',BH:'Other Backward Hindu',BX:'Other Backward Christian',KN:'Kusavan and related communities',KU:'Kudumbi',SC:'Scheduled Castes',ST:'Scheduled Tribes',EW:'Economically Weaker Sections',FW:'Tuition fee waiver',SD:'Serving defence personnel',PD:'Persons with disabilities'};
type Round={year:number;phase:CutoffPhase;source:string;columns:readonly CutoffCategory[];rows:Partial<Record<CutoffBranch,(number|null)[]>>};
const standard:CutoffCategory[]=['SM','EZ','MU','LA','DV','VK','BH','BX','KN','KU','SC','ST','EW','FW','SD','PD'];
export const cutoffRounds:Round[]=[
 {year:2024,phase:1,source:'https://www.cee.kerala.gov.in/keam2024/list/lastrank/lastrank_p1_final.pdf',columns:['SM','EZ','MU','LA','BH','DV','VK','BX','KN','KU','SC','ST','EW','FW','SD','PD'],rows:{
  AE:[10662,16547,13670,51257,16000,28588,15247,43347,50197,null,48917,null,31395,10041,35925,null],
  CE:[12316,17011,15664,27785,20053,33855,14363,null,null,null,41716,47656,21434,10134,null,null],
  CSD:[8027,9138,8415,10177,9190,19436,11599,null,null,null,34820,50479,12820,5824,null,null],
  CH:[7778,11669,10233,22031,11825,14798,13567,null,null,null,35028,51756,19054,7715,null,null],
  EC:[4270,7326,7554,12949,7266,19622,8867,null,null,null,34941,52168,10013,4532,null,null],
  ME:[10977,17212,16972,32647,16346,40250,14296,27339,null,45992,43213,40242,20651,10209,null,null],
 }},
 {year:2024,phase:2,source:'https://www.cee.kerala.gov.in/keam2024/list/lastrank/lastrank_p2.pdf',columns:['SM','EZ','MU','LA','BH','DV','VK','BX','KN','KU','SC','ST','EW','FW','SD','PD'],rows:{
  AE:[11712,17646,15742,49088,21728,33855,15247,null,50197,null,52039,null,34194,11500,35925,null],
  CE:[13207,16790,17673,45132,20053,40250,14363,41776,null,null,45962,47656,33867,10134,null,null],
  CH:[7778,13827,11555,22031,13545,18230,15458,null,null,null,43880,null,24509,9164,null,null],
  CSD:[8853,10929,9667,18860,10420,28588,11599,null,null,null,34820,50479,13697,7004,null,null],
  EC:[5044,8553,8253,14253,8116,23974,8867,null,null,null,38027,52168,11151,4659,null,null],
  ME:[10842,19693,18253,32647,14831,45534,19371,27339,null,null,47659,40242,21042,10209,null,null],
 }},
 {year:2026,phase:2,source:'https://www.cee.kerala.gov.in/keam2026/list/lastrank/lastrank_engg_p2.pdf',columns:standard,rows:{
  AE:[9347,14245,11681,39051,54377,15026,19454,60124,null,null,58970,null,30308,8302,13549,null],
  CE:[11788,16043,14255,30329,27835,12615,13185,16652,53942,47343,38875,48077,25559,7134,null,null],
  CSD:[8107,10575,8420,16070,14046,11227,10653,32180,null,null,38228,37486,17124,5196,null,null],
  CH:[7318,10834,9959,15145,24341,10256,10323,13995,38024,49693,36683,65352,15507,6873,null,null],
  EC:[4538,9064,6922,13685,21174,8780,8456,22546,16117,null,30879,64727,11821,4491,null,null],
  ME:[10199,14783,12501,20310,15154,14465,14491,null,37711,46376,46065,null,23724,9700,null,null],
  EL:[null,11909,8070,30552,47942,16930,10987,57838,null,null,48411,56903,21066,null,null,null],
 }},
 {year:2026,phase:1,source:'https://www.cee.kerala.gov.in/keam2026/list/lastrank/lastrank_p1.pdf',columns:['SM','EZ','MU','BH','LA','DV','VK','BX','KN','KU','SC','ST','EW','FW','SD','PD'],rows:{
  AE:[8302,13955,10143,12238,39051,53411,12467,30724,null,null,54976,null,26454,7355,13549,null],
  CE:[10713,13519,12045,13185,30329,27835,12223,16652,53942,47343,36450,46617,24909,5901,null,null],
  CSD:[7298,8862,7788,8859,15528,14046,8262,24109,null,31695,28876,37486,15194,5071,null,null],
  CH:[6703,9814,9175,9746,12673,24341,9603,13995,38024,48843,31818,65352,15507,6672,13636,null],
  EC:[4027,6989,5739,6552,13685,21174,6723,22546,16117,null,30268,64727,10421,3410,null,null],
  ME:[9050,13538,11757,13606,20310,15154,13616,null,37711,46376,45133,null,21398,9567,null,null],
 }},
 {year:2025,phase:2,source:'https://www.cee.kerala.gov.in/keam2025/list/lastrank/last_rank_engg_p2_final.pdf',columns:standard,rows:{
  AE:[12426,19074,15332,61615,63837,18681,26305,50040,47064,null,62776,null,44531,11944,null,null],
  CE:[15103,22661,19126,38628,32701,20781,22009,28193,30513,null,49687,29061,35816,12736,null,null],
  CSD:[9520,12463,10352,36312,32850,10026,13859,null,null,null,40338,60199,23344,4959,null,null],
  CH:[8885,16917,14196,28290,29621,18045,16836,24173,48612,null,58142,65515,23516,10674,null,null],
  EC:[5654,10420,9042,20125,17074,10304,10326,16652,22152,46717,37917,66839,12076,6031,null,null],
  ME:[13015,19315,18198,44603,40741,16945,19448,45820,33150,58817,46087,null,24628,14582,null,27833],
 }},
 {year:2025,phase:1,source:'https://www.cee.kerala.gov.in/keam2025/list/lastrank/p1_last_rank_final.pdf',columns:standard,rows:{
  AE:[11530,17344,14099,46014,48210,15918,15676,41092,47064,null,62150,null,36579,10197,null,null],
  CE:[12998,19951,16470,38628,32701,20191,18040,18336,30513,null,47867,29061,35251,10533,null,null],
  CSD:[8401,9283,9483,27482,32850,10026,9757,null,null,34281,34033,60199,18379,4959,null,null],
  CH:[8328,14121,12350,24460,29621,11858,16836,28193,48612,null,47823,65515,23149,9302,null,null],
  EC:[4847,9093,7427,16363,17074,8768,9131,16652,22152,46717,32017,66839,11365,5484,null,null],
  ME:[9575,16560,15599,28335,40741,16067,15672,45820,33150,58817,46087,null,24628,12198,null,null],
 }},
];
export function closingRank(year:number,phase:CutoffPhase,branch:CutoffBranch,category:CutoffCategory){
 const round=cutoffRounds.find(item=>item.year===year&&item.phase===phase);
 return round?.rows[branch]?.[round.columns.indexOf(category)]??null;
}
export const nirfOutcomes=[
 {year:'2023–24',graduated:258,placed:112,median:425000,higherStudies:17},
 {year:'2022–23',graduated:228,placed:81,median:402000,higherStudies:8},
 {year:'2021–22',graduated:229,placed:149,median:350000,higherStudies:38},
];
export const researchSources={
 ceeFees:'https://www.cee.kerala.gov.in/keam2026/noti_view/87/Upload1',
 collegeduniaFees:'https://collegedunia.com/engineering/kerala-colleges',
 shikshaFees:'https://www.shiksha.com/college/government-engineering-college-kozhikode-60447/fees',
 shikshaCutoffs:'https://www.shiksha.com/college/government-engineering-college-kozhikode-60447/cutoff',
 careers360:'https://www.careers360.com/colleges/government-engineering-college-kozhikode',
 nirf:'https://www.geckkd.ac.in/upload/nirf/NIRF_2025_Engineering.pdf',
 disclosure:'https://www.geckkd.ac.in/upload/mandatory%20discosure%202024_25.pdf',
 nba:'https://www.geckkd.ac.in/nba.php',
 nba2023:'https://www.geckkd.ac.in/upload/nba_11_12_2023.pdf',
 nbaEC:'https://www.geckkd.ac.in/upload/NBA_2023.pdf',
 registry:'https://www.nbaind.org/Accreditationprogram',
 accord:'https://www.nbaind.org/Accreditation/InternationalRecognition',
 nirfRankings:'https://www.nirfindia.org/Rankings/2025/EngineeringRankingALL.html',
 indiaToday:'https://bestcolleges.indiatoday.in/rankings/engineering-govt',
 outlook:'https://www.outlookindia.com/education',
 cee:'https://www.cee.kerala.gov.in/keam2026/',
};
