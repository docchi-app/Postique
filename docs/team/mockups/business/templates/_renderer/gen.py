import json,sys
J=[]
K=['k1','k2','k3']
BEAT={'k1':0.6667,'k2':0.6667,'k3':0.6667}
def add(**j): J.append(j)
for k in K:
    for s in range(5): add(tpl='newin',kit=k,slide=s,out=f'elegant/newin-{k}-s{s+1}.jpg')
    add(tpl='reel',kit=k,fmt='story',t=0,beat=0.6667,out=f'elegant/reel-{k}-frame0.jpg')
    add(tpl='prices',kit=k,out=f'elegant/prices-{k}.jpg')
    add(tpl='offer',kit=k,fmt='story',out=f'elegant/offer-{k}-story.jpg')
    add(tpl='offer',kit=k,out=f'elegant/offer-{k}-feed.jpg')
    for s in range(3): add(tpl='love',kit=k,slide=s,out=f'elegant/love-{k}-s{s+1}.jpg')
    add(tpl='restock',kit=k,fmt='story',out=f'elegant/restock-{k}-story.jpg')
    add(tpl='restock',kit=k,out=f'elegant/restock-{k}-feed.jpg')
    for s in range(2): add(tpl='ba',kit=k,slide=s,out=f'elegant/ba-{k}-s{s+1}.jpg')
    add(tpl='fest',kit=k,look='paper' if k=='k2' else 'deep',out=f'elegant/fest-{k}.jpg')
json.dump(J,open(sys.argv[1],'w'))
print(len(J))
