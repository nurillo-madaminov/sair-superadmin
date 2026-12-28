# Sair superadmin

Sair's own panel: approving agencies, reviewing trips, hiding a trip, suspending an agency, and seeing Payme and Click payments. Next.js, talking to the Sair Supabase project (see `sair-backend`).

    npm install
    npm run dev
    npm test
    npm run typecheck

Sign-in is phone plus SMS code. Only users listed in `platform_admins` get in, and the database enforces that on every read and action; the screen's own check is only for what to show.
