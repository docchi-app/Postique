# Fix pass jobs: python3 gen3.py -> jobs-fix.json (stills) and reels-fix.json (Reels)
import json
J=[]
def add(**j): J.append(j)
K=['k1','k2','k3']
for k in K:
    for s in range(5): add(tpl='newin',kit=k,slide=s,out=f'elegant/newin-{k}-s{s+1}.jpg')
    add(tpl='reel',kit=k,fmt='story',t=0,beat=0.6667,out=f'elegant/reel-{k}-frame0.jpg')
    add(tpl='prices',kit=k,out=f'elegant/prices-{k}.jpg')
    add(tpl='offer',kit=k,fmt='story',out=f'elegant/offer-{k}-story.jpg')
    add(tpl='offer',kit=k,out=f'elegant/offer-{k}-feed.jpg')
    for s in range(3): add(tpl='love',kit=k,slide=s,out=f'elegant/love-{k}-s{s+1}.jpg')
    add(tpl='restock',kit=k,fmt='story',out=f'elegant/restock-{k}-story.jpg')
    add(tpl='restock',kit=k,out=f'elegant/restock-{k}-feed.jpg')
    add(tpl='fest',kit=k,look='paper' if k=='k2' else 'deep',out=f'elegant/fest-{k}.jpg')
    # Status: native 9:16 for all five static templates
    add(tpl='newin',kit=k,status=True,out=f'status/newin-{k}-status.jpg')
    add(tpl='prices',kit=k,fmt='story',out=f'status/prices-{k}-status.jpg')
    add(tpl='love',kit=k,status=True,out=f'status/love-{k}-status.jpg')
    add(tpl='restock',kit=k,fmt='story',out=f'status/restock-{k}-status.jpg')
    add(tpl='fest',kit=k,look='paper' if k=='k2' else 'deep',status=True,out=f'status/fest-{k}-status.jpg')
for s in range(2): add(tpl='ba',kit='k3',slide=s,out=f'elegant/ba-k3-s{s+1}.jpg')
add(tpl='newin',kit='k1',look='bold',slide=0,out='bold/newin-k1-bold.jpg')
add(tpl='newin',kit='k1',look='bold',slide=4,out='bold/newin-k1-bold-s5.jpg')
add(tpl='offer',kit='k2',look='bold',fmt='story',out='bold/offer-k2-bold-story.jpg')
add(tpl='offer',kit='k2',look='bold',out='bold/offer-k2-bold-feed.jpg')
add(tpl='prices',kit='k3',look='bold',out='bold/prices-k3-bold.jpg')
for s in range(5): add(tpl='newin',kit='c1',slide=s,out=f'collab/newin-c1-s{s+1}.jpg')
add(tpl='newin',kit='c1',status=True,out='collab/newin-c1-status.jpg',cta='Get it at @neel.threads &nbsp;·&nbsp; code RIYA10')
add(tpl='newin',kit='c1',status=True,dealKind='paid',out='collab/newin-c1-status-paid.jpg',cta='Get it at @neel.threads &nbsp;·&nbsp; code RIYA10')
# Fix pass (D-A4, DA r2 MUST 6): a 35-char English and a 40-char Hindi product name in every product-name slot
EN='Eggless Dark Chocolate Truffle Cake'; HI='राजस्थानी दुल्हन मेहंदी दोनों हाथ और पैर'
for kit,q in [('k1',EN),('k3',HI)]:
    for t,o,lab in [('newin',{'slide':0},'newin-feed'),('newin',{'status':True},'newin-status'),('reel',{'fmt':'story','t':0,'beat':0.6667},'reel-frame0'),('reel',{'fmt':'story','t':0,'beat':0.6667,'target':'reel'},'reel-cut'),
                    ('restock',{},'restock-feed'),('restock',{'fmt':'story'},'restock-story'),('offer',{},'offer-feed'),('offer',{'fmt':'story'},'offer-story'),('offer',{'fmt':'story','target':'reel'},'offer-reelcut'),
                    ('prices',{},'prices-feed'),('prices',{'fmt':'story'},'prices-story'),('ba',{'fmt':'story','t':6,'bar':2.553,'target':'reel'},'ba-reel'),('fest',{},'fest-feed'),('fest',{'status':True},'fest-status')]:
        if t=='ba' and kit!='k3': continue
        add(tpl=t,kit=kit,longName=q,out=f'qa/long/{kit}-{lab}.jpg',**o)
# Ugly kit (T-M1): real bedsheet / dark-room / cluttered photos, budget-phone capture; the kit gets <slot>.fix.jpg
UG=[('reel','k1','u-bedcookies',80,66,{'fmt':'story','t':0,'beat':0.6667}),
    ('offer','k1','u-sheetcookies',8,60,{'fmt':'story'}),
    ('fest','k1','u-bedtray',45,48,{'look':'deep'}),
    ('newin','k2','u-cloths',38,48,{'copyPatch':{'newin':{'name':'Bandhani Chanderi Dupatta','price':'1,850'}}}),
    ('newin','k3','u-mehndi',34,62,{}),
    ('restock','k1','u-box',50,48,{'fmt':'story','copyPatch':{'restock':{'name':'Double choc cookies','price':'480','unit':'box of 6'}}}),
    ('restock','k3','u-hands',55,58,{'fmt':'story'})]
for t,k,n,fx,fy,o in UG: add(tpl=t,kit=k,ugly=True,photos=[{'n':n,'fx':fx,'fy':fy}],out=f'ugly/{t}-{k}-ugly.jpg',**o)
# Hindi 2-line QA: a longer name forces two lines everywhere
Q='गुलाब पिस्ता केक, आधा किलो'
for t,o in [('newin',{}),('reel',{'fmt':'story','t':0,'beat':0.6667}),('offer',{'fmt':'story'}),('restock',{'fmt':'story'}),('ba',{'fmt':'story','t':0,'bar':2.553}),('fest',{'look':'deep'})]:
    add(tpl=t,kit='k3',qaName=Q,out=f'qa/hindi-2line-{t}.jpg',**o)
json.dump(J,open('jobs-fix.json','w')); print(len(J),'stills')
A='/home/user/Postique/music/v1/'
R=[{'name':'product-reel-k1','audio':A+'lofi-chai-break.2e79cd47.m4a','start':24.0,'dur':10.6672,'job':{'tpl':'reel','kit':'k1','fmt':'story','beat':0.6667,'target':'reel'},
    'keys':[['f0-hook',0],['b2-mid',1.5],['b4-close',2.8],['b7-close',4.75],['drop-open',5.7],['drop-close',7.0],['end-closing',8.3],['end-cta-pulse',9.0],['last-frame',10.63]]},
   {'name':'product-reel-c1-collab','audio':A+'punjabi-desi-swag.1f2d2eb8.m4a','start':25.384615384615387,'dur':9.23076923076923,'job':{'tpl':'reel','kit':'c1','fmt':'story','beat':0.5769230769230769,'target':'reel'},
    'keys':[['f0-hook',0],['b2-mid',1.3],['b5-close',3.0],['drop',4.9],['end-cta',7.6],['last-frame',9.2]]},
   {'name':'before-after-k3','audio':A+'lofi-rooftop-tabla.b5883ffb.m4a','start':22.983617021276594,'dur':10.212765957446809,'job':{'tpl':'ba','kit':'k3','fmt':'story','bar':2.5531914893617023,'target':'reel'},
    'keys':[['f0-before',0],['wipe-mid',3.1],['after',5.0],['loop-back',9.6]]},
   {'name':'offer-k2','audio':A+'punjabi-dhol-bounce.a6e704f4.m4a','start':25.164516129032258,'dur':7.741935483870968,'job':{'tpl':'offer','kit':'k2','fmt':'story','beat':0.4838709677419355,'drop':1.935483870967742,'target':'reel'},
    'keys':[['f0',0],['sheen',1.45],['drop-punch',2.0],['bar3-photo3',4.3],['end-card',6.6],['last-frame',7.7]]},
   {'name':'offer-k1','audio':A+'punjabi-dhol-bounce.a6e704f4.m4a','start':25.164516129032258,'dur':7.741935483870968,'job':{'tpl':'offer','kit':'k1','fmt':'story','beat':0.4838709677419355,'drop':1.935483870967742,'target':'reel'},
    'keys':[['f0',0],['sheen',1.45],['breakout',2.4],['bar3-photo2',4.0],['end-card',6.6],['last-frame',7.7]]}]
json.dump(R,open('reels-fix.json','w'),indent=1); print(len(R),'reels')
