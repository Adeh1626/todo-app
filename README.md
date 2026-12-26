# To-Do Lists

A simple to-do list web app with user accounts. Users sign up, log in, create lists, and add, edit, tick off and delete items. Everything is stored on a server and each user can only see their own data.

**Live app:** [https://adeh-todo-lists.vercel.app/login]
**Test account:** monsuratkubura@gmail.com / Abcdef&123 (has lists with a mix of done and open items)

## Stack and hosting

- React and Vite, with React Router
- Supabase: email and password login, Postgres database, Row Level Security rules
- Hosted on Vercel (the web app) and Supabase (database and login), both on free plans

## Run it locally

1. Install Node.js (LTS version) and Git.
2. Create a free project at supabase.com. In its SQL Editor, run the contents of `supabase/schema.sql`.
3. In Supabase go to Authentication, then Sign In / Providers, then Email, and turn off "Confirm email".
4. Get the code and install it:

   git clone [https://github.com/Adeh1626/todo-app.git]
   cd todo-app
   npm install

5. Copy `.env.example` to `.env.local` and fill in your Supabase project URL and publishable key (Connect button in the Supabase dashboard).
6. Run `npm run dev` and open http://localhost:5173.

## How data is kept private

Every table has Row Level Security switched on. The rules only let a logged-in user read or change rows whose user_id is their own, so editing URLs or sending hand-made requests cannot reveal another user's data. Passwords are handled by Supabase Auth and stored as hashes, never as plain text. Only the public publishable key is in the app, and no secret keys are in this repository.

## Extras

Beyond the required features, I added:

- **Due dates:** an optional due date on each item that can be set when adding and changed when editing. Open items whose date has passed are shown in red as overdue.
- **Dark mode:** the app follows the device's light or dark setting.
- **CI with tests:** a GitHub Actions workflow (`.github/workflows/ci.yml`) runs the lint check, the tests and a test build on every push. Run the tests yourself with `npm test`.

## Known issues

- Free Supabase projects pause after a week without activity. If the app shows errors, the project may need resuming.
- Password reset by email is not included.
- Deleting a list uses the browser's standard confirmation box.