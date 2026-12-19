// universal link (19/12): i link corti /l/... aprono l'app InPlace per iPhone e Mac se è installata
const AASA = {applinks: {details: [{appIDs: ["R9MJLPH8HC.com.matteomilita.inplace"], components: [{"/": "/l/*", comment: "link d'ascolto"}]}]}};
export const onRequestGet = () => new Response(JSON.stringify(AASA), {headers: {"Content-Type": "application/json", "Cache-Control": "public, max-age=3600"}});
