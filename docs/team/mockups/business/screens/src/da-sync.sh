#!/bin/sh
# Copies the D-A template exports and product photos these screens use, from design/business-templates at SHA, into da/.
# Usage: sh da-sync.sh <sha>   (then: node da-render.cjs <path to an extracted D-A _renderer> to re-make da/gen/)
set -e
SHA=${1:?sha}
T=docs/team/mockups/business/templates
cd "$(dirname "$0")"
mkdir -p da/x da/photos
for f in elegant/newin-k1-s1 elegant/newin-k2-s1 elegant/newin-k3-s1 elegant/reel-k1-frame0 elegant/reel-k2-frame0 elegant/reel-k3-frame0 \
  elegant/prices-k1 elegant/prices-k2 elegant/prices-k3 elegant/offer-k1-feed elegant/offer-k2-feed elegant/offer-k3-feed \
  elegant/love-k1-s1 elegant/love-k2-s1 elegant/love-k3-s1 elegant/restock-k1-feed elegant/restock-k2-feed elegant/restock-k3-feed \
  elegant/fest-k1 elegant/fest-k2 elegant/fest-k3 status/fest-k1-status status/prices-k1-status status/newin-k3-status \
  collab/newin-c1-s1 collab/newin-c1-s2 collab/newin-c1-status; do
  git show "$SHA:$T/$f.jpg" > "da/x/$(basename $f).jpg"
done
for p in k1-cake k1-stack k1-plum k1-plum.ugly k1-brownie k1-pista k1-earlgrey k2-indigo k2-drape k2-redblue k3-hand1 k3-hand2 k3-hand4; do
  git show "$SHA:$T/_renderer/photos/use/$p.jpg" > "da/photos/$p.jpg"
done
git show "$SHA:$T/reels/keys-product-reel-c1-collab/00000__f0-hook.jpg" > da/x/reel-c1-frame0.jpg
# 720 wide is enough for a 390-pt phone at 2x; keeps the branch small
python3 -c "
import glob
from PIL import Image
for f in glob.glob('da/x/*.jpg')+glob.glob('da/photos/*.jpg'):
    a=Image.open(f).convert('RGB')
    if a.width>720: a=a.resize((720,round(a.height*720/a.width)),Image.LANCZOS)
    a.save(f,quality=86)
"
echo "$SHA" > da/SOURCE_SHA
