import json
J=[]
def add(out, **j): j['out']=out+'.jpg'; J.append(j)
R0={'fmt':'story','t':0,'beat':0.6667}
P1=[{'n':'k1-cake2','fy':58,'hr':1},{'n':'k1-cookies','fy':55,'hr':1},{'n':'k1-brownies','fy':45,'hr':1}]
P3=[{'n':'k3-hands','fy':55,'hr':1},{'n':'k3-bridal','fy':45,'hr':1},{'n':'k3-hand1'}]
D1=dict(nologo=True,nowa=True)
# Board 1: day 1, name + 3 photos only (no logo, no number, no prices)
add('d1-k1-newin',tpl='newin',kit='k1',slide=0,photos=[P1[0]],copyPatch={'newin':{'name':'Fresh this week'}},hide=['[data-loud]'],**D1)
add('d1-k1-newin-status',tpl='newin',kit='k1',status=True,photos=[P1[0]],copyPatch={'newin':{'name':'Fresh this week'}},hide=['[data-loud]','[data-cta]'],**D1)
add('d1-k1-reel',tpl='reel',kit='k1',photos=[P1[1]],copyPatch={'reel':{'name':'Baked fresh, every day'}},hide=['[data-loud]','[data-cta]'],**R0,**D1)
add('d1-k1-fest',tpl='fest',kit='k1',look='deep',photos=[P1[2]],copyPatch={'fest':{'order':'Christmas orders open now'}},**D1)
add('d1-k1-offer',tpl='offer',kit='k1',fmt='story',photos=[P1[0]],hideText=['This weekend','15%','on every Christmas'],hide=['[data-cta]'],**D1)
add('d1-k3-newin',tpl='newin',kit='k3',slide=0,photos=[P3[0]],copyPatch={'newin':{'name':'इस हफ़्ते नया'}},hide=['[data-loud]'],**D1)
add('d1-k3-newin-status',tpl='newin',kit='k3',status=True,photos=[P3[0]],copyPatch={'newin':{'name':'इस हफ़्ते नया'}},hide=['[data-loud]','[data-cta]'],**D1)
add('d1-k3-reel',tpl='reel',kit='k3',photos=[P3[1]],copyPatch={'reel':{'name':'हाथ से, प्यार से'}},hide=['[data-loud]','[data-cta]'],**R0,**D1)
add('d1-k3-fest',tpl='fest',kit='k3',look='deep',photos=[P3[2]],copyPatch={'fest':{'order':'बुकिंग शुरू है'}},**D1)
add('d1-k3-offer',tpl='offer',kit='k3',fmt='story',photos=[P3[2]],hideText=['शादी का मौसम','20%','पूरे दुल्हन'],hide=['[data-cta]'],**D1)
# Board 2: number given once at Share -> the Status gets the order pill
add('b2-k1-newin-status-wa',tpl='newin',kit='k1',status=True,photos=[P1[0]],copyPatch={'newin':{'name':'Fresh this week'}},hide=['[data-loud]'],nologo=True)
# Board 3: day 14, full kit, a new photo shared in from the Gallery
PS=[{'n':'k1-stack','fy':50}]
CP={'newin':{'name':'Double Choc Cookies','price':'480','unit':'box of 6'},'reel':{'name':'Double Choc Cookies','price':'480','unit':'box of 6'}}
add('c-k1-newin',tpl='newin',kit='k1',slide=0,photos=PS,copyPatch=CP)
add('c-k1-newin-status',tpl='newin',kit='k1',status=True,photos=PS,copyPatch=CP)
add('c-k1-reel',tpl='reel',kit='k1',photos=PS,copyPatch=CP,**R0)
add('c-k1-offer',tpl='offer',kit='k1',fmt='story',photos=PS)
# Board 4: Look sheet on Offer (K1)
for s in 'SML': add(f'o-k1-{s}',tpl='offer',kit='k1',fmt='story',frame='scallopc',size=s)
for f in ['circle','ticket','stamp']: add(f'o-k1-{f}',tpl='offer',kit='k1',fmt='story',frame=f,size='M')
for c in ['paper','stone','blush','deep']: add(f'o-k1-{c}',tpl='offer',kit='k1',fmt='story',frame='scallopc',size='M',swatch=c)
add('o-k1-bold',tpl='offer',kit='k1',fmt='story',frame='scallopc',size='M',look='bold')
# Board 5: words (bbox of the line being edited)
add('w-k1-newin',tpl='newin',kit='k1',slide=0,bbox='Dark Chocolate Truffle Cake')
add('w-k1-newin-long',tpl='newin',kit='k1',slide=0,copyPatch={'newin':{'name':'Eggless Dark Chocolate Truffle Cake'}},bbox='Eggless Dark')
add('w-k3-newin',tpl='newin',kit='k3',slide=0,bbox='राजस्थानी दुल्हन मेहंदी')
# Board 6: creator brand deal
add('c1-newin',tpl='newin',kit='c1',slide=0)
add('c1-newin-paid',tpl='newin',kit='c1',slide=0,c1label='PAID PARTNERSHIP')
add('c1-newin-none',tpl='newin',kit='c1',slide=0,c1label='',hideText=['@neel.threads'])
add('c1-reel',tpl='reel',kit='c1',**R0)
add('c1-newin-status',tpl='newin',kit='c1',status=True,cta='Get it at @neel.threads &nbsp;·&nbsp; code RIYA10')
# Board 8: video slot (R1.1), poster frames from the cookie photo
add('v-k1-offer',tpl='offer',kit='k1',fmt='story',photos=[P1[1]])
json.dump(J,open('art.json','w'),indent=0); print(len(J))
