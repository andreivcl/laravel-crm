"""Revelion ad: singer clip (a/ frames) joined on her clap to the animated poster (../pda/o frames), info plates on top.
Run from a working folder holding those frame folders and ../pda/Marcellus-Regular.ttf; writes out/%04d.png."""
import cv2,numpy as np,sys,os
from multiprocessing import Pool
from PIL import Image,ImageDraw,ImageFont,ImageFilter
cv2.setNumThreads(1)
F='/home/user/laravel-crm/studio/public/fonts/'; M='../pda/Marcellus-Regular.ttf'
CLAP=699; P0=657; END=P0+434
def ft(p,s,w=None):
    f=ImageFont.truetype(p,s)
    if w: f.set_variation_by_axes([w])
    return f
def plate(small,big,bs):
    S=2; W,H=1080,420; im=Image.new('RGBA',(W*S,H*S)); d=ImageDraw.Draw(im)
    fs,fb=ft(F+'Cinzel.ttf',38*S,600),ft(F+'Cinzel.ttf',bs*S,800)
    tr=3*S; sw=sum(fs.getlength(c)+tr for c in small)-tr; bw=fb.getlength(big); w=max(sw,bw)+100*S
    assert w<900*S,(big,w/S)
    x0,x1=(W*S-w)/2,(W*S+w)/2; y0,y1=150*S,340*S
    d.rounded_rectangle((x0,y0,x1,y1),26*S,fill=(10,8,5,205),outline=(226,176,84,255),width=2*S)
    x=(W*S-sw)/2
    for c in small: d.text((x,y0+62*S),c,font=fs,fill=(250,243,228,255),anchor='ls'); x+=fs.getlength(c)+tr
    m=Image.new('L',im.size); ImageDraw.Draw(m).text((W*S/2,y0+148*S),big,font=fb,fill=255,anchor='ms')
    g=np.zeros((H*S,W*S,4),np.uint8); g[...,3]=255; ys=np.linspace(0,1,H*S); t=np.clip((np.arange(H*S)-(y0+88*S))/(62*S),0,1)
    for k,v in enumerate(zip((255,240,190),(214,158,62),(250,212,128))): g[...,k]=np.interp(t,[0,.62,1],v)[:,None]
    im.paste(Image.fromarray(g),(0,0),m)
    return np.asarray(im.resize((W,H),Image.LANCZOS)).astype(np.float32)
PL=[(150,262,plate('REZERVĂRI','0745 755 454',84)),(288,366,plate('CLUB BALKANIK · CONSTANȚA','Aleea Ciuleandra 17',66)),
    (372,480,plate('31 DECEMBRIE','Open bar · Bufet',72)),(558,666,plate('ACCES DE LA ORA 20:00','Bilet 499 RON',84))]
ease=lambda x:1-(1-np.clip(x,0,1))**3
def A(n): return cv2.imread(f'a/{min(n,CLAP)+1:04d}.png')
def f(n):
    p=n-P0+1; out=f'out/{n+1:04d}.png'
    if n>=714: os.path.lexists(out) and os.remove(out); os.symlink(os.path.abspath(f'../pda/o/{p:04d}.png'),out); return
    im=A(n).astype(np.float32)
    for a,b,pl in PL:
        if a<=n<b:
            k=min(ease((n-a+1)/9),ease((b-n)/6)); dy=(1-k)*-40
            q=cv2.warpAffine(pl,np.float32([[1,0,0],[0,1,dy]]),(1080,420)); al=q[...,3:]/255*k
            im[:420]=im[:420]*(1-al)+q[...,2::-1]*al
    if n>=660:
        z=1+.10*((n-660)/39)**2 if n<=CLAP else 1.10+.7*ease((n-CLAP)/15)
        def zoom(s,z): return cv2.warpAffine(s,np.float32([[z,0,540*(1-z)],[0,z,640*(1-z)]]),(1080,1920),borderMode=cv2.BORDER_REFLECT)
        if n>694:
            b=.02+.05*max(0,n-CLAP)/6; im=np.mean([zoom(im,z*(1+b*j/7)) for j in range(8)],0)
        else: im=zoom(im,z)
        dark=1-.35*np.clip((n-672)/27,0,1) if n<=CLAP else .65*(1-ease((n-CLAP)/13)); im=im*dark
        s=cv2.imread(f'../pda/o/{p:04d}.png').astype(np.float32)*np.clip((n-666)/26,0,1)
        Y,X=np.mgrid[0:1920,0:1080]; q=np.clip((np.hypot((X-540)/330,(Y-660)/430)-1)/.35,0,1)[...,None]; s=s*np.maximum(q,np.clip((n-690)/8,0,1))
        im=255-(255-im)*(255-s)/255
        fl=np.exp(-((n-CLAP)/(2.0 if n<CLAP else 4.2))**2)
        if fl>.01:
            Y,X=np.mgrid[0:1920,0:1080]; r=np.exp(-(((X-540)/620)**2+((Y-900)/900)**2)); g=(r[...,None]*np.array([120,205,255.])+30*np.array([.5,.8,1]))*fl
            im=255-(255-im)*(255-g.clip(0,255))/255
    cv2.imwrite(out,im.round().clip(0,255).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,1])
if __name__=='__main__':
    fr=[int(x) for x in sys.argv[1:]] or range(END+1)
    with Pool(4) as p: p.map(f,fr,8)
