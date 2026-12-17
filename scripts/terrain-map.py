"""Generate the Tranquility Base technical plate from the embedded DTM grids."""
import base64, re
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
from scipy.ndimage import gaussian_filter
root=Path(__file__).resolve().parents[1]
src=(root/'site/relief.mjs').read_text()
raw=re.findall(r"heightGrid\('([A-Za-z0-9+/=]+)'",src)
close,far=[np.frombuffer(base64.b64decode(b),'<i2').reshape((n,n))*.01 for b,n in zip(raw,[241,251])]
bg='#090b0e'
cream='#f3f2eb'
accent='#ffbc63'
muted='#a3afbb'
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10,'text.color':cream})
fig=plt.figure(figsize=(14,8),facecolor=bg)
fig.text(.04,.925,'Tranquility Base',fontsize=27,fontweight='medium')
fig.text(.96,.935,'FED–004   /   FIELD PLATE  01      +      00°40′27″ N     23°28′23″ E',fontsize=10,color=accent,family='DejaVu Sans Mono',ha='right')
def panel(rect,arr,step,xlim,zlim,inc,interval):
    ax=fig.add_axes(rect,facecolor=bg)
    coords=step*(np.arange(len(arr))-len(arr)//2)
    gz,gx=np.gradient(gaussian_filter(arr,.55),step)
    light=np.clip((.249-.969*gx)/(1+gz*gz+gx*gx)**.5,0,.60)

    img=np.stack([.12+light*.83,.132+light*.81,.154+light*.75],axis=-1)
    ax.imshow(img,origin='upper',extent=[coords[0]-step/2,coords[-1]+step/2,coords[-1]+step/2,coords[0]-step/2],interpolation='bicubic')
    ax.contour(coords,coords,arr,levels=np.arange(-40,31,interval),colors='white',linewidths=.3,alpha=.25)
    ax.set_xticks(np.arange(np.ceil(xlim[0]/inc)*inc,xlim[1],inc))
    ax.set_yticks(np.arange(np.ceil(zlim[0]/inc)*inc,zlim[1],inc))
    ax.set_xlim(xlim);ax.set_ylim(zlim[::-1])
    ax.grid(alpha=.21, color='white', lw=.4,ls='--')
    for s in ax.spines.values():s.set_visible(False)
    ax.tick_params(left=False,bottom=False,labelcolor=muted,labelsize=8)
    return ax
def mark(ax,x,z,s,dx,dy):
    ax.plot(x,z,'o',color=accent,ms=4)
    ax.annotate(s,(x,z),xytext=(x+dx,z+dy),va='center',ha='right' if dx<0 else 'left',arrowprops=dict(arrowstyle='-',lw=.8,color=accent),color=cream,fontsize=9,bbox=dict(facecolor=bg,alpha=.78,edgecolor='none',pad=2))
def scale(ax,x,z,d):
    ax.plot([x,x+d],[z,z],color=cream,lw=1.6)
    ax.text(x+d*.5,z-d*.2,str(d)+' m',fontsize=8,ha='center',va='bottom')
ax=panel([.045,.28,.54,.56],close,2,[-39,96],[-40,40],20,1)
a=np.arange(4)*np.pi/2-np.deg2rad(13.3)
ax.plot(4.57*np.cos(a),4.57*np.sin(a),'o',mfc='none',mec=accent,ms=3.8)
mark(ax,0,0,'Eagle',11,-5)
mark(ax,-8.6,-6.3,'Flag',-6,-10)
mark(ax,-2.1,21.5,'Laser reflector',14,-4)
mark(ax,-6,26,'Seismometer',15,4)
mark(ax,-7,5,'Solar wind foil',-9,8)
mark(ax,70,-8,'Little West',-10,23)
scale(ax,69,34,20)
ax.text(-35,-33,'↑ N',color=cream,fontsize=10,weight='medium')
ax=panel([.64,.28,.32,.56],far,8,[-125,675],[-350,450],200,5)
ax.add_patch(plt.Rectangle((-39,-40),135,80,fc='none',ec=accent,lw=1))
mark(ax,0,0,'Eagle',56,-120)
mark(ax,552,104,'West crater',-86,130)
scale(ax,405,388,200)
fig.text(.046,.195,'A  /  EVA AREA  ·  2 m posting  ·  1 m contours',family='DejaVu Sans Mono',color=accent)
fig.text(.64,.195,'B  /  APPROACH  ·  8 m posting  ·  5 m contours',family='DejaVu Sans Mono',color=accent)
fig.text(.046,.121,'Distances in metres from Eagle. East is right. South is positive down the page. Equipment locations are reconstructed estimates.',color=cream,fontsize=10.4)
fig.text(.046,.071,'NASA/GSFC/Intuitive Machines    •    LROC NAC_DTM_APOLLO11, Arizona State University    •    Simulated morning light from the east, elevation 14°',color=muted,fontsize=9)
fig.savefig(root/'docs'/'Terrain.png',dpi=150)
