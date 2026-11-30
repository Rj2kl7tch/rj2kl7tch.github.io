Daily Sports Research - refresh package.
1. mkdir work && cd work && base64 -d < ../pkg.txt | tar xz     (or: base64 -d pkg.txt | tar xz)
2. ./refresh.sh     (downloads fresh NBA/NFL/NHL data from GitHub releases, rebuilds site/index.html; ~1 min)
3. Sanity-check site/index.html (> 1.2 MB, contains 'zonedata' and 'simdata'), then publish it with the Artifact tool to the same URL.

GitHub Pages copy (rj2kl7tch.github.io): after publishing the artifact, run
  python3 site/mkgh.py site/index.html <clone of Rj2kl7tch/rj2kl7tch.github.io>/index.html
then commit and push to main. mkgh.py wraps the artifact page in a full HTML document.
