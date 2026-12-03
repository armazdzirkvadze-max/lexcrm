# LexCRM

Legal practice manager for law firms: clients, cases (with notes and
documents), tasks, billing, calendar and team, in English, Georgian, Russian
and Turkish. Navy and gold theme with light and dark mode.

Built on the free [TailAdmin React](https://github.com/TailAdmin/free-react-tailwind-admin-dashboard)
template (MIT, see `LICENSE-TAILADMIN.md`): React 19, Vite, TypeScript,
Tailwind CSS v4, Base UI, ApexCharts, FullCalendar, Firebase (Auth, Firestore,
Storage).

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
npm run lint
```

## Where things live

- `src/App.tsx`: routes
- `src/lib/firebase.ts`: Firebase config; `src/lib/db.ts`: Firestore helpers
- `src/lib/types.ts`: data shapes and option lists (stored values stay in English)
- `src/contexts/auth-context.tsx`: signed-in user, profile and firm
- `src/contexts/firm-data-context.tsx`: live clients, cases, tasks, billing, events
- `src/pages/main/*`: dashboard, clients, cases (+ case detail), tasks, billing, calendar, team
- `src/pages/others/auth/*`: sign in, sign up, reset password, firm setup
- `src/messages/{en,ka,ru,tr}.json`: all UI text (`app.*` keys)
- `src/index.css`: theme tokens (`brand-*` = gold, `gray-*` = navy-tinted neutrals)
