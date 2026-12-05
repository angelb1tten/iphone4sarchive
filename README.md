# My iPhone 4s Gallery

A photo gallery styled as an iPhone 4s running iOS 5. You slide to unlock, browse albums, open a grid and view photos. It's plain HTML, CSS and JS, so it runs on GitHub Pages with no build step.

## Files

| File | What it is |
|---|---|
| `index.html` | The page |
| `photos.js` | **Edit this one.** Your albums, name in the status bar, "+" link and About text |
| `style.css` | Styling |
| `app.js` | Lock screen, navigation, viewer, clock, battery |
| `assets/` | Phone, wallpaper and water images |
| `photos/` | Put your pictures here |

## Adding photos

Put pictures in `photos/`, one subfolder per album, then list them in `photos.js`:

```js
{
  title: "Trip to Penang",
  photos: [
    { src: "photos/penang/01.webp", caption: "Ferry" },
    { src: "photos/penang/02.webp" },
  ],
},
```

Photos that aren't in an album appear under **Camera Roll**. **Photo Stream** shows every photo.

`photos.js` uses the same format as the Nokia N8 gallery, so you can copy that `photos.js` and `photos/` folder straight over.

## Putting it on GitHub Pages

1. Create a new repo, for example `iphone4s`.
2. Upload everything in this folder.
3. Go to **Settings → Pages**, then set **Deploy from a branch**, **main / (root)**.
4. The site goes live at `https://<user-or-org>.github.io/iphone4s/`.

## How it works

- **Slide to unlock** opens the albums. You can also press Enter on the slider, or tap the camera icon to jump straight into the first album.
- **Home button** goes back one screen. From Albums it locks the phone again. **Esc** does the same.
- **Viewer:** swipe or use ← → to change photo, tap to hide the bars, and ▶ starts a slideshow.
- **Clock and date** follow the visitor's device time and language.
- **Battery** shows the visitor's real battery level in browsers that share it (Chrome, Edge, Android). Safari doesn't, so it shows full there.
- **"+"** opens the `contact` link, and **Edit** shows the `about` text.
