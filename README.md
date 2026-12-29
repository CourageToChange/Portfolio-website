# Noorun Nobi: portfolio website

My portfolio site. One page, written by hand in HTML, CSS and vanilla JavaScript, with no
framework and no build step.

**Live at <https://noor.noorfamily.uk>**

![The portfolio's preview card: Noorun Nobi, security professional moving into cybersecurity and IT support](site/assets/og-image.png)

It runs on my own server at home. The only way in is an outbound Cloudflare Tunnel, so the site
needs no inbound port.

## Why no framework?

Mostly because it's a CV for security work, and it would be a bit embarrassing to ship it with
forty dependencies I'd never read.

There is one library: a trimmed copy of three.js, for the 3D models in the project
walkthroughs. It is served from this site and only loads when you scroll near the projects.

The page asks no other company's server for anything, fonts included. So there's very little to
patch and very little to audit.

I also just wanted to write it myself.

## How it behaves

- The HTML, CSS and main script come to about 50 KB compressed. The fonts add another 67 KB.
- It still works with JavaScript turned off.
- It honours `prefers-reduced-motion`.
- It has a skip link and real page landmarks for screen readers.

## Look at it locally

```
python -m http.server 8731 --directory site
```

Then open <http://localhost:8731>.

## What's in here

| Path | What it is |
|---|---|
| `site/` | the website itself, ready to copy to a web root |
| `site/index.html` | all of the content |
| `site/*3d.js` | the 3D models |
| `cv/` | the source of the CV PDF |
| `scripts/` | small tools that measure layout, fonts and speed |

<details>
<summary>Regenerating the CV PDF</summary>

The CV is kept as `cv/cv.html` and exported with headless Edge or Chrome:

```
msedge --headless --disable-gpu --no-pdf-header-footer ^
  --print-to-pdf="site/assets/cv/Noorun-Nobi-CV.pdf" "cv/cv.html"
```

</details>
