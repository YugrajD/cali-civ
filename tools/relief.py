# SPDX-License-Identifier: LGPL-3.0-or-later
# Supply shadedrelief.jpg and etopo1.jpg from basemap-data 2 in /tmp
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter
Image.MAX_IMAGE_PIXELS=None
def crop(name,r):
 return np.asarray(Image.open('/tmp/'+name+'.jpg').crop((32*r,38*r,86*r,68*r)).resize((3240,1800),Image.Resampling.BICUBIC),float)
s=crop('shadedrelief',30)
e=crop('etopo1',15)
rng=np.random.default_rng(71)
g=s.mean(2)
detail=g-gaussian_filter(g,5)
fine=g-gaussian_filter(g,1.4)
grain=rng.normal(0,1,g.shape)
shade=detail*1.18+fine*2+grain*5
a=shade*.51+g*.23+50+grain*3
land=np.stack([a*.96,a,a*1.01],2)
def save(name,arr):
 Image.fromarray(np.clip(arr,0,255).astype('uint8')).save('public/'+name+'.webp',quality=87)
save('light',shade*.90+g*.25+158+grain*6)
depth=(e[:,:,1]-115)*.41+(s[:,:,0]-117)*.4
depth+=1.1*(e[:,:,1]-gaussian_filter(e[:,:,1],6))+grain*3
depth=gaussian_filter(depth,1.7)*.42+grain*4+(s[:,:,0]-130)*.35
sea=np.stack([13+depth*.42,49+depth*.93,90+depth],2)
mask=gaussian_filter(((s[:,:,2]>s[:,:,0]+14)&(s[:,:,2]>s[:,:,1]+3)).astype(float),1.6)[:,:,None]
save('earth',sea*mask+land*(1-mask))
