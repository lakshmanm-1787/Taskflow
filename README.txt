TASKFLOW - START HERE

FILES
- index.html: public landing page
- login.html / register.html: Supabase authentication pages
- app.html: dashboard with task and project create/complete/delete
- app.js: page logic and Supabase calls; local demo mode when config is not set
- style.css: responsive design
- config.js: your Supabase project URL and anon/public key
- supabase.sql: database tables and row-level security policies

SETUP
1. Extract this folder to your computer.
2. Open config.js in VS Code.
3. In Supabase Dashboard, open Project Settings > API. Copy the Project URL and anon/public key.
4. Replace YOUR_SUPABASE_PROJECT_URL and YOUR_SUPABASE_ANON_KEY in config.js. Keep the quotes.
   Example URL format: https://abcdefghijklmnop.supabase.co
   Do not use the database password or service_role key in browser code.
5. In Supabase Dashboard > SQL Editor > New query, paste all of supabase.sql and click Run.
6. In Supabase Dashboard > Authentication > URL Configuration, add your local site URL to allowed URLs.
   If using VS Code Live Server, the URL is commonly http://127.0.0.1:5500 (use the port shown in your browser).
7. Start the website with VS Code Live Server. Open index.html through Live Server, not by double-clicking the file.
8. Click Get Started, register, then log in. If email confirmation is enabled, confirm the email before logging in.
9. After login, the app.html dashboard lets you add tasks/projects, mark tasks complete and delete them.

DEMO MODE
If config.js has placeholder values, app.html stores sample tasks/projects in this browser's localStorage. Login/signup requires a valid Supabase configuration.

If login redirects unexpectedly, check the Supabase Auth URL Configuration and confirm the exact Live Server origin is listed under Redirect URLs / Site URL as appropriate.
