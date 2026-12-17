# Courseware

Free, beginner-friendly digital art lessons in seven modules: Free Software, Lines, Shapes & Contour Lining, Perspective, Basic Strokes & Shading, Light & Shadow, and Color Theory.
Static HTML, CSS, and JavaScript hosted on GitHub Pages, with Supabase for accounts and progress.

No build step and no npm install. Open the folder and it runs.

## Run it locally (VS Code)

1. Open this folder in VS Code.
2. Install the **Live Server** extension (by Ritwick Dey).
3. Right-click `index.html` and choose **Open with Live Server**.

Don't double-click the HTML files. The scripts are ES modules and browsers block them on `file://` pages.

With no Supabase keys in `assets/js/config.js`, the site runs in **local demo mode**: accounts and progress save in that one browser only. A badge in the footer shows when you're in this mode. It's for testing, not real users.

## Connect Supabase (real accounts)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste all of `supabase/schema.sql`, and run it.
3. Go to **Project Settings > API**. Copy the **Project URL** and the **anon public** key into `assets/js/config.js`.
4. Go to **Authentication > URL Configuration**:
   - **Site URL:** your live site, for example `https://YOUR-USERNAME.github.io/courseware/`
   - **Redirect URLs:** add
     - `https://YOUR-USERNAME.github.io/courseware/**`
     - `http://127.0.0.1:5500/**` (Live Server, for local testing)
5. Optional: **Authentication > Providers > Email** controls whether new users must confirm their email. It's on by default. The site handles both settings.

The anon key is designed to be public. User data is protected by the Row Level Security policies in `schema.sql`: each user can only read and change their own rows.

**Free plan note:** Supabase pauses free projects after about a week with no activity. Data is kept, but logins fail until you press **Resume project** in the dashboard. Upgrade or keep the site in regular use once real students depend on it.

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository.
2. In the repo, go to **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, then save.
4. Your site appears at `https://YOUR-USERNAME.github.io/REPO-NAME/` after a minute or two.

All links are relative, so the site works at a repo URL or a custom domain. The `.nojekyll` file tells GitHub to serve the files as they are.

## Project map

```
index.html            Start page: log in, register, reset password, guest
courseware.html       Home: continue where you left off, featured courses
courses.html          Dashboard: accurate progress for every course
software.html         Lesson pages, one per module (shells; content comes from courses-data.js)
lines.html
shapes-contour.html
perspective.html
basic-strokes.html
light-shadow.html
color-theory.html
profile.html          Name, password, theme, download data, reset, delete account
reset.html            Where password reset emails land
about.html  privacy.html  terms.html  404.html

assets/css/theme.css      All styles. Light and dark tokens at the top.
assets/js/config.js       App name, contact email, Supabase keys
assets/js/courses-data.js Courses and lessons (edit this to add content)
assets/js/store.js        All data access: Supabase or local demo mode
assets/js/app.js          Shared header, footer, theme toggle, page access rules
assets/js/art.js          Vanishing point drawing and course card art
assets/lessons/           Web copies of lesson pictures and practice sheets, one folder per course
assets/js/auth-page.js    Start page logic
assets/js/dashboard.js    Dashboard logic
assets/js/lesson.js       Lesson engine shared by all course pages
assets/js/profile.js      Profile page logic
supabase/schema.sql       Database tables and security rules
```

## Adding lessons

Open `assets/js/courses-data.js` and add an object to a course's `lessons` array:

```js
{ id: 'vanishing-points-2', title: 'Placing vanishing points', content: `<p>...</p>` }
```

Lesson videos are self-hosted in `assets/videos/<course>/`. To add one, compress it, then use the `hosted` helper in `courses-data.js`:

```sh
ffmpeg -i original.mp4 -vf "scale=-2:'min(720,ih)'" -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p   -c:a aac -b:a 96k -ac 2 -movflags +faststart assets/videos/basic-strokes/hatching.mp4
ffmpeg -ss 8 -i assets/videos/basic-strokes/hatching.mp4 -frames:v 1 -vf scale=960:-2 assets/videos/basic-strokes/hatching.webp
```

```js
{ id: 'hatching', title: 'Hatching', video: hosted('basic-strokes/hatching', '0:52'), content: `<p>...</p>` }
```

- The `.webp` is the poster frame shown before play. Videos use `preload="none"`, so nothing downloads until the learner presses play.
- Keep every file well under GitHub's 100 MB limit (the settings above give about 1–2.5 MB per minute), and commit a video only when it's final: replaced files stay in git history.
- To add captions, put a WebVTT file next to the video and add `captions: 'assets/videos/…vtt'` to the video object.

Other creators' tutorials are embedded from YouTube instead of re-uploaded. Use the 11-character id from the link (`youtu.be/ID` or `watch?v=ID`):

```js
video: { youtube: 'AbCdEfGhIjK', length: '8:09', credit: 'Video by Davies Media Design' }
```

- Leave `youtube` empty (`''`) to show a "Video coming soon" box.
- Nothing loads from YouTube until the learner presses play.

### Lesson helper

Every lesson has an **Ask the lesson helper** box (`assets/js/lesson-helper.js`). A small AI language model (all-MiniLM-L6-v2, about 23 MB, downloaded once from Hugging Face) runs in the learner's browser, matches the question to the closest paragraphs in the current module, and shows those paragraphs with a link to their lesson. It never writes its own text, so it can't invent facts. Questions that don't match the module get "Sorry, this may not be related to the lesson at hand." Nothing is sent or saved, and the conversation is deleted when the learner leaves the lesson.

The helper reads the lesson text directly, so new or edited lessons are covered automatically. Tuning values (how close a match must be) are at the top of the file.

### Sketch check (prototype)

Add `sketchCheck: 'tone'` to a lesson to let learners check a photo or scan of their shading. Everything runs in the learner's browser (`assets/js/sketch-check.js`) and nothing is uploaded or saved:

- Tone measurements run on every device: value steps used, darkest tone, halftones.
- Browsers with WebGPU can also ask an on-device AI model (SmolVLM-500M via Transformers.js) a few narrow questions: is it a camera photo, is it shaded, where is the light. The model downloads once (about 360 MB) from Hugging Face and stays in the browser cache.
- Leaving the lesson deletes the sketch and feedback, after a warning.

Only *The three areas of a form* (Light & Shadow) uses it so far.

- `id` must be unique and should never change once people have progress, because progress is saved by id.
- Progress % is always completed lessons divided by current lessons. Adding or removing lessons keeps every user's numbers correct.
- A course with an empty `lessons` array shows as "Coming soon".

## Adding a new course

1. Add a course object to `COURSES` in `courses-data.js`.
2. Copy `lines.html`, rename it, and change `data-course` on `<main>` to the new course id.
3. Set the course's `page` field to the new file name.

## Page access

| Page | Who can open it |
| --- | --- |
| index, about, privacy, terms, reset | Anyone |
| courseware, courses, lesson pages | Logged-in users and guests |
| profile | Logged-in users only |

Guests can take lessons, but their progress clears when the browser closes.

## Accessibility

Light and dark mode follow the device setting until the user picks one. The site has keyboard focus styles, a skip link, labelled forms, live regions for messages, progress bars with ARIA values, reduced motion support, and color contrast checked for both themes.

## Not built yet

- Muse, the AI assistant (planned last; it needs a server-side function so the API key stays private)
- Social login (Google), available in Supabase whenever you want it
