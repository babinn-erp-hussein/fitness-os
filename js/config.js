/* Backend configuration.
   Left as null the app runs local-only on the device (no server, no account).
   Fill this in when a free backend is provisioned:

   export default {
     backend: {
       kind: 'supabase',
       url: 'https://<project-ref>.supabase.co',
       anonKey: '<public anon key - safe in the browser, row level security guards the data>',
     },
   };
*/
export default { backend: null };
