// Keep this module free of filesystem and account imports: Proxy uses it too.
export function testingEnabled(){
 return !process.env.VERCEL&&(process.env.COLLEGERADAR_TEST_MODE==='true'||(process.env.NODE_ENV==='development'&&process.env.COLLEGERADAR_TEST_MODE!=='false'));
}
