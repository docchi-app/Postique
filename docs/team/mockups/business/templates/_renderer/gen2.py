import json
J=[]
def add(**j): J.append(j)
# Bold look
add(tpl='newin',kit='k1',look='bold',slide=0,out='bold/newin-k1-bold.jpg')
add(tpl='newin',kit='k1',look='bold',slide=4,out='bold/newin-k1-bold-s5.jpg')
add(tpl='offer',kit='k2',look='bold',fmt='story',out='bold/offer-k2-bold-story.jpg')
add(tpl='offer',kit='k2',look='bold',out='bold/offer-k2-bold-feed.jpg')
add(tpl='prices',kit='k3',look='bold',out='bold/prices-k3-bold.jpg')
# Status versions of the five static templates
for k in ['k1','k2','k3']:
    add(tpl='newin',kit=k,status=True,out=f'status/newin-{k}-status.jpg')
    add(tpl='prices',kit=k,fmt='story',out=f'status/prices-{k}-status.jpg')
    add(tpl='love',kit=k,status=True,out=f'status/love-{k}-status.jpg')
    add(tpl='restock',kit=k,fmt='story',out=f'status/restock-{k}-status.jpg')
    add(tpl='fest',kit=k,look='paper' if k=='k2' else 'deep',status=True,out=f'status/fest-{k}-status.jpg')
# Ugly photos: one kit per template (+ k3 New in for Hindi)
U=[('newin','k1',{}),('newin','k3',{}),('reel','k1',{'fmt':'story','t':0,'beat':0.6667}),('prices','k2',{}),('offer','k3',{'fmt':'story'}),
   ('love','k1',{'slide':2}),('restock','k2',{'fmt':'story'}),('ba','k3',{}),('fest','k1',{'look':'deep'})]
for t,k,o in U: add(tpl=t,kit=k,ugly=True,out=f'ugly/{t}-{k}-ugly.jpg',**o)
# Collab (C1 = @riya.wears x Neel Threads)
for s in range(5): add(tpl='newin',kit='c1',slide=s,out=f'collab/newin-c1-s{s+1}.jpg')
add(tpl='newin',kit='c1',status=True,out='collab/newin-c1-status.jpg',cta='Gifted by @neel.threads &nbsp;·&nbsp; code RIYA10')
json.dump(J,open('jobs-more.json','w')); print(len(J))
