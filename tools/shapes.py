import aggdraw as a, numpy as np, cv2, math
from PIL import Image
from scipy.interpolate import CubicSpline
from math import cos,sin,pi
V=lambda *args: np.array(args,dtype=float)
def init():
 global im,d
 im=Image.new('L',(1000,1000),0)
 d=a.Draw(im)
def finish():
 d.flush()
 return np.array(im)
def path(s,x=0,y=0,c=255):
 d.symbol((x,y),a.Symbol(s),a.Brush(c))
def dot(x,y,r,c=255):
 d.ellipse((x-r,y-r,x+r,y+r),a.Brush(c))
def poly(pts,c=255):
 d.polygon(tuple(np.ravel(pts)),a.Brush(c))
def limb(A,B,r,s,c):
 x,y=B-A
 n=V(-y,x)/max(1,math.hypot(x,y))
 poly([A+r*n,B+s*n,B-s*n,A-r*n],c)
 dot(*A,r,c); dot(*B,s,c)
def spline(pts):
 return CubicSpline(np.linspace(0,1,len(pts)+1),pts+[pts[0]],bc_type='periodic')
# one canter cycle. carpus/hock, fetlock, toe direction
front=spline([[769,511,879,560,29,20],[746,535,847,635,17,32],[691,573,727,711,10,37],[622,578,589,714,14,34],[547,565,461,680,-13,36],[546,554,419,587,-36,18],[608,568,481,527,-35,-5],[691,550,559,539,-36,9],[742,510,624,569,-33,21],[782,482,760,591,-4,34]])
rear=spline([[214,536,98,581,-37,8],[225,562,106,603,-36,11],[249,593,133,642,-35,17],[271,609,182,693,-28,24],[302,605,314,706,2,34],[366,594,463,666,23,28],[444,585,550,662,18,32],[426,604,481,712,13,35],[337,602,345,714,11,32],[260,582,195,684,-18,33]])
def horse(t):
 init()
 q=2*pi*t; y=round(22*sin(q-.95)); h=round(13*sin(q+.8))
 def legs(dt,col):
  j=V(623,461+y)
  k=front((t+dt)%1)
  A=k[:2]; B=k[2:4]; C=B+k[4:]
  limb(V(648,416+y),j,44,29,col)
  limb(j,j*.48+A*.52,27,21,col);limb(j*.48+A*.52,A,21,15,col)
  limb(A,B,12,8,col);dot(*B,11,col)
  limb(B,C*.63+B*.37,9,8,col);limb(C*.6+B*.4,C,12,14,col)
  k=rear((t+dt)%1)
  A=k[:2]; B=k[2:4]; C=B+k[4:]
  j=V(365+.38*(A[0]-300),508+y*.6)
  limb(V(349,422+y),j,62,36,col)
  limb(j,j*.48+A*.52,36,24,col);limb(j*.48+A*.52,A,24,14,col)
  limb(A,B,12,8,col);dot(*B,12,col)
  limb(B,C*.63+B*.37,9,8,col);limb(C*.6+B*.4,C,12,14,col)
 legs(.135,140)
 # windblown crest and broad tail
 for i in range(18):
  z=i/17; a1=cos(q+z*2)*20;b=sin(q+4*z)*25
  tail=46+60*z+24*cos(i*3)
  yy=350+z*154+b
  path(f'M 332 374 C 236 {306+62*z+a1} 207 {412+105*z+a1} {tail} {yy} C 207 {430+105*z+a1} 250 {322+62*z+a1} 328 403 Z',0,y)
 path("M 287 407 C 293 330 347 324 410 344 C 492 368 521 337 601 336 C 667 329 700 369 696 432 C 694 479 663 506 619 505 C 535 550 463 480 391 484 C 340 507 284 477 287 407 Z",0,y)
 path(f'M 552 351 C 642 325 693 {219+h} 801 {261+h} L 818 {313+h} C 733 {310+h} 724 436 669 474 L 608 426 Z',0,y)
 for i in range(14):
  u=i/13; xx=760-135*u
  w=254+h+77*u**1.75
  path(f'M {xx+35} {w+9} Q {xx} {w-41} {xx-104+37*sin(i*3)} {w-5+22*sin(q+i*.65)} Q {xx-25} {w+4} {xx-10} {w+33} Z',0,y)
 path("M 770 266 Q 798 240 833 266 C 854 276 850 290 874 311 L 920 344 Q 941 358 919 381 Q 906 395 900 384 L 897 386 L 867 362 L 820 346 Q 763 350 770 302 Z M 790 263 L 776 216 Q 793 219 809 259 L 818 221 Q 831 248 821 268 Z",0,y+h)
 path("M 826 293 Q 838 276 850 294 Q 837 310 826 293 Z M 907 353 Q 919 346 918 359 Q 906 364 907 353 Z M 896 371 Q 905 379 926 367 Q 914 385 896 371 Z",0,y+h,0)
 dot(838,291+y+h,2.0)
 path('M 806 307 Q 822 344 779 325 Q 814 337 806 307 Z',0,y+h,35)
 path("M 640 357 Q 584 370 597 441 Q 594 381 640 357 Z M 397 362 Q 443 386 399 454 Q 451 385 397 362 Z M 436 458 Q 550 514 584 497 Q 528 506 436 458 Z",0,y,65)
 legs(-.025,255)
 return finish()
def bird(t):
 init()
 q=2*pi*t; y=round(503+26*cos(q-.5))
 # wing bones rotate. The distal feathers lag the wrist
 def wing(near):
  u=cos(q+(0 if near else .16));v=cos(q-.57+(0 if near else .16))
  base=V(590,y)
  elbow=base+V(-98 if near else 34,-135*u)
  wrist=elbow+V(-41 if near else 51,-109*u)
  direction=V(-240+100*v*v if near else -120+130*v*v,-180*v)
  col=255 if near else 147
  # inner wing
  anchor=base+V(-203 if near else -140,6)
  bend=wrist+V(-125,58*u)
  poly([base,elbow+V(43,0),wrist+V(23,0),bend,anchor],col)
  limb(base,elbow,38,47,col);limb(elbow,wrist,47,25,col)
  for i in range(14):
   a1=i/13
   root=wrist*(1-a1)+elbow*a1
   tip=bend*(1-a1)+anchor*a1+V(-40*sin(pi*a1),15*u)
   limb(root,tip,28,10,col)
  for i in range(10):
   z=i/9
   end=wrist+direction*(1-.43*z-.25*z*z)+V(-135*z,108*z*u)
   center=wrist*.44+end*.56+V(-5,8*v)
   n=V(end[1]-wrist[1],wrist[0]-end[0]);n/=max(1,np.linalg.norm(n))
   poly([wrist+n*22,center+n*(16-1*z),end,center-n*16,wrist-n*22],col)
 wing(False)
 v=round(59*sin(q+.5))
 path(f'M 465 1 Q 230 {-26+v} 48 {-104+v} Q 135 {-9+v} 236 {v} Q 166 {35+v} 73 {111+v} Q 206 {47+v} 424 44 Z',0,y)
 path("M 302 5 C 445 -8 542 -72 702 -54 C 771 -48 789 -97 845 -67 Q 860 -57 871 -36 L 937 -16 L 865 -7 Q 844 14 786 21 C 638 144 467 42 302 28 Z",0,y)
 wing(True)
 dot(834,y-39,10,0);dot(836,y-42,2,255)
 path("M 721 -21 Q 777 -8 806 -39 Q 785 1 721 -21 Z M 791 0 Q 778 17 710 29 Q 759 20 791 0 Z",0,y,42)
 return finish()
