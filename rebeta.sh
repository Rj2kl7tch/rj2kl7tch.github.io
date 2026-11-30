set -e
S=/tmp/claude-0/-home-claude/d18434dc-44c2-53a6-9b3a-ef18483f64d8/scratchpad
cd $S/pkgb/site && python3 build_app.py | tail -1 && cd $S
python3 merge.py /root/.claude/projects/-home-claude/d18434dc-44c2-53a6-9b3a-ef18483f64d8/tool-results/artifact-12a2aca6-1796017263-918f.html pkgb/site/index.html >/dev/null
python3 mkgh.py pkgb/site/index.html /tmp/beta_full.html && python3 pkgb/site/mkbeta.py /tmp/beta_full.html /home/claude/rj2kl7tch.github.io
