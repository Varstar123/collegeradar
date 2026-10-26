-- Research leads, not verified profiles.
insert into public.colleges (id,name,district,type,short,color,url,published) values
('geck','Government Engineering College Kozhikode','Kozhikode','Government','GECK','#dce8e0','https://www.geckkd.ac.in/',true),
('cet','College of Engineering Trivandrum','Thiruvananthapuram','Government','CET','#dce8e0','https://www.cet.ac.in/',true),
('gect','Government Engineering College Thrissur','Thrissur','Government','GECT','#e9e5d8','https://gectcr.ac.in/',true),
('tkm','TKM College of Engineering','Kollam','Aided','TKM','#e1e8eb','https://tkmce.ac.in/',true),
('mace','Mar Athanasius College of Engineering','Ernakulam','Aided','MACE','#ece3d9','https://www.mace.ac.in/',true),
('rit','Rajiv Gandhi Institute of Technology','Kottayam','Government','RIT','#e4e7d8','https://www.rit.ac.in/',true),
('nss','NSS College of Engineering','Palakkad','Aided','NSS','#e2e5ef','https://www.nssce.ac.in/',true),
('mec','Government Model Engineering College','Ernakulam','Government','MEC','#e4ece4','https://www.mec.ac.in/',true),
('barton','Government Engineering College Barton Hill','Thiruvananthapuram','Government','GECB','#e6e2dc','https://www.gecbh.ac.in/',true),
('rajagiri','Rajagiri School of Engineering & Technology','Ernakulam','Private','RSET','#dce9e5','https://www.rajagiritech.ac.in/',true),
('fisat','Federal Institute of Science and Technology','Ernakulam','Private','FISAT','#ece3d8','https://fisat.ac.in/',true)
on conflict (id) do nothing;
