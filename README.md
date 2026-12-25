# Portfolio

This is my personal site, where I showcase my projects, skills and resume.
I built it with Astro and React.

## Run it

You need Node.js 22.12 or newer.

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:4321. The page updates as you save.

| Command | What it does |
|---|---|
| `npm run check:content` | Lists every placeholder still to fill in |
| `npm run typecheck` | Checks the code and the content files |
| `npm run build` | Builds the finished site into `dist/` |
| `npm run preview` | Shows that finished site at http://localhost:4322 |

## Editing content

All of the text, projects and images live in `content/`. No code changes needed.

| File | What it holds |
|---|---|
| `profile.yaml` | Name, headline, bio, contact links, resume |
| `projects/*.md` | One file per project |
| `skills.yaml` | Your skills, each with the animation that plays when someone presses it |
| `education.yaml` | Shown in the About section |
| `certifications.yaml`, `achievements.yaml` | Optional: each section is hidden while its list is empty |

Text that starts with `TODO:` is a placeholder. The site outlines it in orange, tells search
engines to stay away, and the deploy stops until none are left.

GitHub, LinkedIn and resume links appear only once you fill them in. For the resume, put the
file in `public/` and write its name in `profile.yaml`.

### Add a project

1. Copy a file in `content/projects/` and give it a short name, such as `my-project.md`.
   The name becomes the address: `/projects/my-project/`.
2. Change the details at the top. `title`, `summary`, `status` and `order` are required.
3. Write the case study below, with a `## Heading` for each part. The page builds its own
   list of sections from the headings.

### Change a project

- **Order:** change `order`. Lower numbers come first.
- **Full-width module:** set `featured: true`.
- **Behind "View more":** set `more: true` to keep a project off the home page and list it at
  `/projects/` instead.
- **Note:** a few words in `note`, such as `name pending`, sit small beside the title.
- **Stamp:** text in `stamp`, such as `Revamp coming soon`, goes across the picture.
- **Progress:** change `status` to `planned`, `in-progress`, `on-hold` or `built`. A planned project says
  so on its module and at the top of its page.
- **Pictures:** put them in `content/projects/images/`, then list each with its `src` and an
  `alt` that describes it. The first is the main one. Without pictures, the module draws the
  shape named in `art`.
- **Video:** put a short, silent clip in `public/media/` and name it under `video`, with an `alt`.
  The first picture shows until it plays.
- **Links:** `demo`, `website` and `repository` show a button when they hold a full address.
- **Tags:** list any you like under `categories`. They label the card and don't link anywhere.

### Change the skills

Each skill in `skills.yaml` has a `name`, an optional `detail` line and an `animation`: `clock`, `code`, `layout`, `chart`,
`network`, `circuit`, `repair`, `puzzle` or `chat`. Two skills can share one. To draw a new one,
add its name in `src/skills/list.ts` and its scene in `src/skills/animations.ts`.

## Deploying to GitHub Pages

1. Create a repository on GitHub and push this folder to it.
2. In the repository, open **Settings**, then **Pages**, and set **Source** to **GitHub Actions**.
3. Open **Actions**, choose **Deploy to GitHub Pages**, and press **Run workflow**.

The address will be `https://<username>.github.io/<repository>/`. For
`https://<username>.github.io/`, name the repository `<username>.github.io`.

## How it is built

```
content/                      Text, projects and images
public/                       Files served as they are: icon, resume, fallback picture
src/pages/                    Home page, case study page, page not found
src/components/               Navigation, project cards, buttons
src/components/liquid-glass/  Third-party button and panel components (MIT license)
src/scene/                    The 3D scene: forms, shaders, drawing
src/styles/global.css         Colours, type and layout
src/content.config.ts         The rules content files are checked against
```

- Pages are plain HTML. The text, links and case studies work without JavaScript.
- Without WebGL2 the scene is a still picture (`public/scene.jpg`) and the glass is frosted CSS.
- With "reduce motion" switched on, the scene stands still. Everyone else has a **Pause motion**
  button at the foot of the page.
- The scene draws fewer pixels when a computer can't keep up.
