import cv2,numpy as np,os,sys
from multiprocessing import Pool
from PIL import Image,ImageDraw,ImageFont,ImageFilter
cv2.setNumThreads(1); F='/home/user/laravel-crm/studio/public/'
O=[(1,40),(0,40),(2,40),(3,40),(4,60),(5,60),(6,60),(7,40),(8,40)]; C=420; N=570
ease=lambda x:1-(1-float(np.clip(x,0,1)))**3
def text(rows):
    S=2; W,H=1080,1920; sh=Image.new('L',(W*S,H*S)); lay=Image.new('RGBA',(W*S,H*S),(0,0,0,0)); d=ImageDraw.Draw(sh)
    for t,font,wg,size,y,col,tr in rows:
        f=ImageFont.truetype(F+'fonts/'+font,size*S); f.set_variation_by_axes([wg]); tr*=S
        w=sum(f.getlength(c)+tr for c in t)-tr if tr else f.getlength(t); assert w<930*S,(t,w/S); x=(W*S-w)/2
        m=Image.new('L',sh.size); q=ImageDraw.Draw(m)
        if tr:
            for c in t: q.text((x,y*S),c,font=f,fill=255,anchor='ls'); x+=f.getlength(c)+tr
        else: q.text((x,y*S),t,font=f,fill=255,anchor='ls')
        k=np.clip((np.arange(H*S)-(y-size*.72)*S)/(size*.72*S),0,1)
        cs=[(255,241,196),(222,166,68),(252,216,136)] if col=='g' else [(255,250,240)]*3
        g=np.stack([np.interp(k,[0,.62,1],[c[i] for c in cs]) for i in range(3)],1).astype(np.uint8)
        lay.paste(Image.fromarray(np.broadcast_to(g[:,None],(H*S,W*S,3)).copy()),(0,0),m); d.bitmap((0,0),m,fill=255)
    a=np.asarray(lay.resize((W,H),Image.LANCZOS)).astype(np.float32); s=np.asarray(sh.resize((W,H),Image.BOX)).astype(np.float32)/255
    s=np.clip(cv2.GaussianBlur(s,(0,0),22)*1.5+cv2.GaussianBlur(s,(0,0),5)*.8,0,.82); return a,s
Ci,Mo='Cinzel.ttf','Montserrat.ttf'
T=[(3,156,text([('REVELION 2027',Mo,700,48,1185,'w',10),('Bufetul e gata',Ci,800,112,1310,'g',0)])),
   (165,336,text([('CLUB BALKANIK · CONSTANȚA',Mo,700,38,1185,'w',4),('Mesele sunt puse',Ci,800,98,1300,'g',0)])),
   (344,424,text([('Mai lipsești',Ci,800,112,1200,'w',0),('doar tu!',Ci,800,132,1335,'g',0)]))]
E1=text([('Începe petrecerea',Ci,800,92,1035,'g',0),('de Anul Nou!',Ci,800,116,1160,'g',0)])
E2=text([('Vino acum la Balkanik',Mo,700,52,1262,'w',0)])
E3=text([('0745 755 454',Mo,700,74,1385,'g',0),('Aleea Ciuleandra 17, Constanța',Mo,600,40,1450,'w',0)])
sign=cv2.imread(F+'footage/poster/sign.png').astype(np.float32)
sign=cv2.GaussianBlur(sign,(0,0),.01) if 0 else sign
def put(im,ts,k,dy,z=1):
    a,s=ts; M=np.float32([[z,0,540*(1-z)],[0,z,1250*(1-z)+dy]]); a=cv2.warpAffine(a,M,(1080,1920)); s=cv2.warpAffine(s,M,(1080,1920))
    im=im*(1-s[...,None]*k); al=a[...,3:]/255*k; return im*(1-al)+a[...,2::-1]*al
def f(n):
    if n<C:
        b=0
        for k,l in O:
            if n<b+l: break
            b+=l
        i=n-b; im=cv2.imread(f'c/{k}_{i:03d}.png').astype(np.float32); z=1+.07*(1-ease(i/7))
        im=cv2.warpAffine(im,np.float32([[z,0,540*(1-z)],[0,z,960*(1-z)]]),(1080,1920))
        if b and i<4: im=im*(1+.35*(1-i/4))
    else:
        t=(n-C)/(N-C); z=1.25*(1.10-.10*ease(t*1.1)); im=cv2.warpAffine(sign,np.float32([[z,0,540-432*z+(0)],[0,z,480-530*z]]),(1080,1920),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
        y=np.interp(np.arange(1920),[0,860,985,1500,1720],[1,1,.24,.10,.03])[:,None,None]; im=im*y
    for a,b,ts in T:
        if a<=n<b: k=min(ease((n-a+1)/9),ease((b-n)/5)); im=im*(1-.68*k*np.exp(-((np.arange(1920)-1255)/185)**4))[:,None,None]; im=put(im,ts,k,(1-ease((n-a+1)/12))*36)
    for a,ts in((C+8,E1),(C+24,E2),(C+36,E3)):
        if n>=a:
            z=1+.018*max(0,np.sin((n-C-60)/20*2*np.pi))**2*(n>C+60) if ts is E3 else 1
            im=put(im,ts,ease((n-a+1)/10),(1-ease((n-a+1)/14))*40,z)
    p=n-C+43
    if 24<=p<=52:
        s=cv2.imread(f'../pda/o/{p:04d}.png').astype(np.float32)*min(1,(p-23)/16); im=255-(255-im.clip(0,255))*(255-s)/255
    fl=np.exp(-((n-C)/(2 if n<C else 5))**2)
    if fl>.01: im=255-(255-im.clip(0,255))*(255-np.array([110,195,250.])*fl*.85)/255
    if n>=N-6: im=im*1
    cv2.imwrite(f'out/{n:04d}.png',im.round().clip(0,255).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,1])
if __name__=='__main__':
    fr=[int(x) for x in sys.argv[1:]] or range(N)
    with Pool(4) as p: p.map(f,fr,6)
