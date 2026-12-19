# Art jobs for the Creator screens (D-B3 fix pass). Renderer: design/business-templates 4f8ec81 (D-A4) _renderer/ + renderer.patch.
# python3 art-jobs.py -> art.json; node <renderer>/run.js art.json art/ ; then downscale to 720 wide.
import json
J=[]
def add(out, **j): j['out']=out+'.jpg'; J.append(j)
R0={'fmt':'story','t':0,'beat':0.6667}
PH=[{'n':'ph'}]   # empty photo slot (grey, icon), before photos are added
P1=[{'n':'k1-cake2','fy':58,'hr':1},{'n':'k1-cookies','fy':55,'hr':1},{'n':'k1-brownies','fy':45,'hr':1}]
P3=[{'n':'k3-hands','fy':55,'hr':1},{'n':'k3-bridal','fy':45,'hr':1},{'n':'k3-hand1'}]
D1=dict(nologo=True,nowa=True)
# Day 0/1: only the name and the photos are known. Every line is neutral and true (D-B3, Design DA r2 MUST 4):
#   New in and Product Reel = "New this week" (the shop's name is already on the post); Festival = greeting only (no order line);
#   Offer = its numbers hidden ("Add your offer" on the card). No claims the shop never made.
NEW={'k1':'New this week','k3':'इस हफ़्ते नया'}
OFFER_HIDE={'k1':['This weekend','15%','on every Christmas'],'k3':['शादी का मौसम','20%','पूरे दुल्हन']}
for d,ph in (('d0',None),('d1',True)):
  for k,P in (('k1',P1),('k3',P3)):
    p=lambda i: ([P[i]] if ph else PH)
    add(f'{d}-{k}-newin',tpl='newin',kit=k,slide=0,photos=p(0),copyPatch={'newin':{'name':NEW[k]}},hide=['[data-loud]'],**D1)
    add(f'{d}-{k}-reel',tpl='reel',kit=k,photos=p(1),copyPatch={'reel':{'name':NEW[k]}},hide=['[data-loud]','[data-cta]'],**R0,**D1)
    add(f'{d}-{k}-fest',tpl='fest',kit=k,look='deep',photos=p(2),copyPatch={'fest':{'order':''}},**D1)
    add(f'{d}-{k}-offer',tpl='offer',kit=k,fmt='story',photos=p(0 if k=='k1' else 2),hideText=OFFER_HIDE[k],hide=['[data-cta]'],**D1)
# Board 2: number given once at Share -> the Status gets the order pill (the shop said customers order on WhatsApp)
add('b2-k1-newin-status-wa',tpl='newin',kit='k1',status=True,photos=[P1[0]],copyPatch={'newin':{'name':NEW['k1']}},hide=['[data-loud]'],nologo=True)
# Board 3: day 14, full kit, a new photo shared in from the Gallery. Unnamed photo -> "Fresh today" until she names it.
PS=[{'n':'k1-stack','fy':50}]
CP={'newin':{'name':'Double Choc Cookies','price':'480','unit':'box of 6'},'reel':{'name':'Double Choc Cookies','price':'480','unit':'box of 6'}}
add('c-k1-newin',tpl='newin',kit='k1',slide=0,photos=PS,copyPatch=CP)
add('c-k1-newin-status',tpl='newin',kit='k1',status=True,photos=PS,copyPatch=CP)
add('c-k1-offer',tpl='offer',kit='k1',fmt='story',photos=PS)
add('c-k1-newin-gen',tpl='newin',kit='k1',slide=0,photos=PS,copyPatch={'newin':{'name':'Fresh today'}},hide=['[data-loud]'])
add('c-k1-reel-gen',tpl='reel',kit='k1',photos=PS,copyPatch={'reel':{'name':'Fresh today'}},hide=['[data-loud]'],**R0)
# Day-14 Home feed (full kit, D-A4 defaults)
add('full-fest-k1',tpl='fest',kit='k1',swatch='deep')  # D-A4 default for K1 Festival
add('full-reel-k1-frame0',tpl='reel',kit='k1',**R0)
add('full-restock-k1-story',tpl='restock',kit='k1',fmt='story')
# Board 4: Look sheet on Offer (K1). States carry through: M -> L -> L+ticket -> L+ticket+deep -> Bold (L, ticket). Swatches: tint, mid, deep + Bold (D-A4).
add('o-k1-M',tpl='offer',kit='k1',fmt='story',frame='scallopc',size='M')
add('o-k1-L',tpl='offer',kit='k1',fmt='story',frame='scallopc',size='L')
add('o-k1-L-ticket',tpl='offer',kit='k1',fmt='story',frame='ticket',size='L')
add('o-k1-L-ticket-deep',tpl='offer',kit='k1',fmt='story',frame='ticket',size='L',swatch='deep')
add('o-k1-L-ticket-bold',tpl='offer',kit='k1',fmt='story',frame='ticket',size='L',look='bold')
# Board 5: words (bbox of the line being edited). Long names step down, then take a 3rd line (D-A4 fit: 3 lines, height budget), before the meter goes red.
add('w-k1-newin',tpl='newin',kit='k1',slide=0,bbox='Dark Chocolate Truffle Cake')
add('w-k1-newin-price',tpl='newin',kit='k1',slide=0,bbox='1,100')
add('w-k3-newin',tpl='newin',kit='k3',slide=0,bbox='राजस्थानी दुल्हन मेहंदी')
add('w-k1-newin-long',tpl='newin',kit='k1',slide=0,copyPatch={'newin':{'name':'Eggless Dark Chocolate Truffle Cake'}},bbox='Eggless Dark')        # 35 chars
add('w-k3-newin-long',tpl='newin',kit='k3',slide=0,copyPatch={'newin':{'name':'राजस्थानी दुल्हन मेहंदी, हाथ और पैर दोनों'}},bbox='राजस्थानी दुल्हन')  # 41 chars
# Too long (red) only when even 3 lines at the smallest size can't hold it; the post keeps the last text that fit:
add('w-k1-newin-lastfit',tpl='newin',kit='k1',slide=0,copyPatch={'newin':{'name':'Eggless Dark Chocolate Truffle Cake with Fresh Strawberries and Cream'}},bbox='Eggless Dark')  # 68 chars, 3 lines
add('w-k1-newin-long-status',tpl='newin',kit='k1',status=True,copyPatch={'newin':{'name':'Eggless Dark Chocolate Truffle Cake'}})
# Board 6: creator brand deal; D-A4 label (56 px type, cap height 41 px, opaque pill, >= 24 px clear of the photo)
add('c1-newin',tpl='newin',kit='c1',slide=0)
add('c1-newin-paid',tpl='newin',kit='c1',slide=0,dealKind='paid')
add('c1-newin-none',tpl='newin',kit='c1',slide=0,nodeal=True,hideText=['@neel.threads'])
add('c1-newin-status',tpl='newin',kit='c1',status=True,cta='Get it at @neel.threads &nbsp;·&nbsp; code RIYA10')
add('c1-reel',tpl='reel',kit='c1',**R0)
# Board 8: video slot (R1.1), poster frame from the cookie photo
add('v-k1-offer',tpl='offer',kit='k1',fmt='story',photos=[P1[1]])
json.dump(J,open('art.json','w'),indent=0); print(len(J))
