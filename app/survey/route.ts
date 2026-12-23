export function GET(request:Request){return Response.redirect(new URL('/?profile=survey',request.url),307);}
