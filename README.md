# Twenty-two tulips

A 3D tulip field that turns into a bouquet and a letter. It is plain HTML, CSS and JavaScript (three.js), with nothing to install except Node 20 or newer for the build step.

| File | What it is |
|---|---|
| `private/content.js` | Your notes, letter, star text and password hint |
| `private/` | Also put `song.mp3`, `voice.mp3` and the photos here |
| `index.html` | The page markup |
| `style.css` | The look: colours, cards, envelope, letter |
| `js/main.js` | Starts everything, and asks for the password online |
| `js/story.js` | The story: camera, opening tulips, the bouquet, each frame |
| `js/scene/` | The 3D parts: tulips, field and sky, stars, effects, wrapping |
| `js/ui.js`, `js/sound.js` | Note cards, letter, extras; music, voice and wind |
| `vendor/` | three.js and the fonts, kept here so nothing loads from elsewhere |
| `build.mjs` | Locks `private/` with a password and writes `docs/` |
| `docs/` | The finished site. This is the part GitHub Pages shows |

## Work on it

Open the folder in VS Code, install the **Live Server** extension, right-click `index.html` and choose **Open with Live Server**. It reloads when you save. Double-clicking `index.html` will not work: the browser only runs the code from a server like Live Server.

Your progress is saved in the browser. Use **Start over** at the end to replay it.

## Put it online

1. Build the locked site and choose a password:

       node build.mjs

2. Create an empty **public** repository on GitHub, then run this in the folder:

       git init -b main
       git add .
       git status
       git commit -m "Tulips"
       git remote add origin https://github.com/YOUR-NAME/YOUR-REPO.git
       git push -u origin main

   Before you commit, check that `git status` does not list `private/`.

3. On GitHub, go to **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/docs`.

To update it later, run `node build.mjs` again, then commit and push.

## Good to know

- `private/` is never uploaded, so GitHub is not a backup of it. Keep a copy.
- The repository name, commit messages and password hint are public. Keep the surprise out of them.
- The password ignores capital letters. If you forget it, build again with a new one.
