import cv2,numpy as np,subprocess,sys
from multiprocessing import Pool
cv2.setNumThreads(2)
# name, src start, out frames, speed, roll(deg CCW), gain, warm(b,g,r), max zoom
S=[('fruct',1.45,40,.5,25,2.0,(.92,1,1.04)),('prajituri',0.0,40,.5,18,1.9,(.95,1,1.03)),('meniu',2.62,40,.55,22,1.9,(.95,1,1.02)),
('lumanari',4.6,40,1.0,17,1.25,(1,1,1)),('masa',6.68,60,.65,6,1.35,(.92,1,1.05)),('brad',9.2,60,1.15,6,1.3,(.93,1,1.05)),
('sala',16.35,60,.65,14,1.75,(.88,1.02,1.06)),('sala2',19.1,40,.8,16,1.9,(.85,1.03,1.08)),('pahare',23.55,40,.9,30,1.8,(.98,1,1)),('sigla',29.75,140,.52,31,2.3,(.8,1.05,1.12))]
W,H=2160,3840
def lut(g):
    x=np.linspace(0,1,256); y=1-(1-x)**g; y=y*(1-.10*(1-x)**6)  # filmic lift, keep blacks
    return y
def run(k):
    name,ss,n,sp,roll,gain,wb=S[k]; dur=n/30*sp
    p=subprocess.Popen(['ffmpeg','-v','error','-threads','2','-ss',str(ss),'-t',str(dur+.15),'-i','in/v.bin','-map','0:v:0','-vf',f'fps={30/sp:.4f}' if sp<=.5 or sp>=1 else f'setpts=PTS','-pix_fmt','bgr24','-f','rawvideo','-'],stdout=subprocess.PIPE)
    want=[i if (sp<=.5 or sp>=1) else round(i*2*sp) for i in range(n)]; fr=[];j=0
    while len(fr)<n:
        b=p.stdout.read(W*H*3)
        if len(b)<W*H*3: break
        while len(fr)<n and want[len(fr)]==j: fr.append(np.frombuffer(b,np.uint8).reshape(H,W,3))
        j+=1
    p.kill()
    while len(fr)<n: fr.append(fr[-1])
    g=[cv2.createCLAHE(3,(8,8)).apply(cv2.cvtColor(cv2.resize(f,(540,960),interpolation=cv2.INTER_AREA),6)) for f in fr]
    path=[np.zeros(4)]
    for a,b in zip(g,g[1:]):
        q=cv2.goodFeaturesToTrack(a,400,.005,10); r,s,_=cv2.calcOpticalFlowPyrLK(a,b,q,None,winSize=(31,31),maxLevel=4)
        M,_=cv2.estimateAffinePartial2D(q[s==1]-[270,480],r[s==1]-[270,480],ransacReprojThreshold=2)
        d=np.zeros(4) if M is None else np.array([M[0,2]*4,M[1,2]*4,np.arctan2(M[1,0],M[0,0]),np.log(np.hypot(M[0,0],M[1,0]))]); path.append(path[-1]+d)
    P=np.array(path); t=np.linspace(-1,1,n)
    sm=np.stack([np.polyval(np.polyfit(t,P[:,c],3 if c<2 else 1),t) for c in range(4)],1); D=P-sm
    rot=np.deg2rad(-roll)-(P[:,2]-P[:,2].mean()); # out->src angle
    def mats(z):
        out=[]
        for i in range(n):
            zz=z*np.exp(D[i,3])*(1-.05*i/n); a=-rot[i]; c,s=np.cos(a)*zz,np.sin(a)*zz
            cx,cy=W/2+D[i,0],H/2+D[i,1]
            out.append(np.float32([[c,-s,cx-c*540+s*960],[s,c,cy-s*540-c*960]]))
        return out
    def ok(ms,clampit=False):
        m=0
        for M in ms:
            q=M@np.array([[0,1080,0,1080],[0,0,1920,1920],[1,1,1,1]]); m=max(m,-q.min(),(q[0]-W).max(),(q[1]-H).max())
        return m
    z=2.0
    while ok(mats(z))>0 and z>.75: z*=.98
    rep=ok(mats(z)); L=lut(gain)
    luts=[np.clip(L*w*255,0,255).astype(np.uint8) for w in wb]; tab=np.stack(luts,1)[None]
    yy,xx=np.mgrid[0:1920,0:1080]; vig=(1-.28*(((xx-540)/760)**2+((yy-960)/1250)**2).clip(0,1))[...,None]
    for i,M in enumerate(mats(z)):
        o=cv2.warpAffine(fr[i],M,(1080,1920),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REFLECT)
        o=cv2.bilateralFilter(o,5,14,3); o=cv2.LUT(o,tab); o=cv2.addWeighted(o,1.35,cv2.GaussianBlur(o,(0,0),2.2),-.35,0)
        cv2.imwrite(f'c/{k}_{i:03d}.png',(o*vig).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,1])
    return f'{name} zoom {z:.2f} edge {rep:.0f} jitter px {np.abs(D[:,:2]).max(0).round()}'
if __name__=='__main__':
    ks=[int(x) for x in sys.argv[1:]] or range(len(S))
    with Pool(2) as p:
        for r in p.imap(run,ks,1): print(r,flush=True)
    import glob
    im=np.vstack([np.hstack([cv2.resize(cv2.imread(f'c/{k}_{int((S[k][2]-1)*q):03d}.png'),(180,320)) for k in range(10)]) for q in (0,.5,1)]); cv2.imwrite('t.jpg',im)
