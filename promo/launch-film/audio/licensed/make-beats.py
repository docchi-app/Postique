#!/usr/bin/env python3
"""beats.json for the licensed edit: film t=0 is a kick; beat = 60/bpm s; kicks every half beat. usage: make-beats.py <variant> out.json"""
import json,sys
v=sys.argv[1];T=json.load(open(__file__.rsplit('/audio/',1)[0]+'/timeline.json'));V=T['variants'][v];B=60/T['bpm'];n=V['beats']
b=[round(i*B,4) for i in range(n+1)]
json.dump({'bpm':T['bpm'],'beat':B,'beats_per_bar':4,'duration':n*B,'beats':b,'bars':b[::4],'kicks':[round(i*B/2,4) for i in range(2*n+1)],
 'sections':[{'name':m['name'],'beat':m['at'],'t':round(m['at']*B,4)} for m in V['music']],
 'scenes':[{'id':s['id'],'beat':s['at'],'t':round(s['at']*B,4),'len_beats':s['len']} for s in V['scenes']]},open(sys.argv[2],'w'),indent=1)
