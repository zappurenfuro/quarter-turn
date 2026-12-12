from shapes import horse, bird, cv2, np
import gzip
from pathlib import Path
def pack(f,t):
 m=f(t)
 m=cv2.medianBlur(m,3)
 x=m[:,44:940].T.copy()
 m=np.where(x>200,3,np.where(x>100,2,np.where(x>27,1,0))).astype('uint16')
 r,j=np.nonzero(np.diff(m,axis=1))
 n=np.bincount(r,minlength=896)
 a1=np.empty(896+len(r),'<u2')
 a1[np.cumsum(n)+np.arange(896)]=65535
 a1[r+np.arange(len(r))]=(j+1)*4+m[r,j+1]
 return a1.tobytes()
F=90
Path('src/profiles.gz').write_bytes(gzip.compress(b''.join(pack(f,i/F) for i in range(F) for f in [horse,bird]),6,mtime=0))
for f in [horse,bird]:
 mat=f(0); y,x=np.where(mat>0)
 p=mat[y.min():y.max()+1,x.min():x.max()+1]
 p=cv2.resize(p,(144,round(144*p.shape[0]/p.shape[1])),interpolation=cv2.INTER_AREA)
 cv2.imwrite('src/icon'+f.__name__+'.png',np.dstack([np.full_like(p,240)]*3+[p]))
