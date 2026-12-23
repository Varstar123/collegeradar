import {cache} from 'react';
import {getColleges} from './colleges';

const directory = cache(getColleges);
export const findDirectoryCollege = cache(async (id:string) => {
 const {colleges}=await directory();
 return colleges.find(college=>college.id===id);
});
