import numpy as np, trimesh as t, json, struct, math, wave
from pathlib import Path
from PIL import Image
from trimesh.visual.material import PBRMaterial
from trimesh.visual import TextureVisuals
ROOT=Path(__file__).resolve().parents[1]; M=ROOT/'assets/models'; rng=np.random.default_rng(62)
SAND=[191,112,67]; ROCK=[157,77,45]; DARK=[105,50,35]
def mesh(v,f,c):
 a=t.Trimesh(vertices=v,faces=f,process=False); a.visual=TextureVisuals(material=PBRMaterial(baseColorFactor=[*c,255],roughnessFactor=0.94,metallicFactor=0.0)); return a
def color(a,c):
 a.visual=TextureVisuals(material=PBRMaterial(baseColorFactor=[*c,255],roughnessFactor=.94,metallicFactor=0)); return a
def ball(p,s,c):
 a=t.creation.icosphere(subdivisions=1); a.vertices*=s; a.vertices+=p; return color(a,c)
def box(p,s,c):
 a=t.creation.box(extents=s); a.apply_translation(p); return color(a,c)
def cylinder(p,r1,r2,h,c,n=10):
 v=[]; f=[]
 for y,r in [(-h/2,r1),(h/2,r2)]:
  for j in range(n):
   q=2*np.pi*j/n; v.append([p[0]+r*np.cos(q),p[1]+y,p[2]+r*np.sin(q)])
 v.extend([[p[0],p[1]-h/2,p[2]],[p[0],p[1]+h/2,p[2]]])
 for j in range(n):
  k=(j+1)%n; f.extend([[j,j+n,k],[k,j+n,k+n],[2*n,j,k],[2*n+1,k+n,j+n]])
 return mesh(v,f,c)
def scene():return t.Scene(base_frame='world')
def add(s,a,name,parent='world',pos=None):
 mat=np.eye(4); mat[:3,3]=[0,0,0] if pos is None else pos
 s.add_geometry(a,node_name=name,geom_name=name,parent_node_name=parent,transform=mat)
def group(s,name,parent='world',pos=(0,0,0)):
 mat=np.eye(4);mat[:3,3]=pos;s.graph.update(frame_to=name,frame_from=parent,matrix=mat)
def save(s,name): (M/(name+'.glb')).write_bytes(s.export(file_type='glb'))
def stone(x,z,r,h,seed):
 rr=np.random.default_rng(seed); n=10; levels=[0,.13,.39,.68,.87,1]; v=[]; f=[]
 for i,l in enumerate(levels):
  for j in range(n):
   q=2*np.pi*j/n; rad=r*[1,.94,.82,.91,.67,.45][i]*rr.uniform(.82,1.18); v.append([x+np.cos(q)*rad+.15*r*l,l*h,z+np.sin(q)*rad*.77])
 for i in range(len(levels)-1):
  for j in range(n):
   a=i*n+j;b=i*n+(j+1)%n; f.extend([[a,a+n,b],[b,a+n,b+n]])
 for j in range(1,n-1):f.extend([[0,j,j+1],[(len(levels)-1)*n,(len(levels)-1)*n+j+1,(len(levels)-1)*n+j]])
 a=mesh(v,f,ROCK); a.fix_normals(); return a
def height(x,z):
 u=np.clip((-z-55)/24,0,1); return 8*u*u*(3-2*u)+.17*np.sin(x*.16)*np.sin(z*.13)
# terrain with material and slight relief
s=scene(); xs=np.arange(-90,91,3); zs=np.arange(-102,47,3); v=[[x,height(x,z),z] for z in zs for x in xs]; f=[]; nx=len(xs)
for i in range(len(zs)-1):
 for j in range(nx-1):
  a=i*nx+j; f.extend([[a,a+nx,a+1],[a+1,a+nx,a+nx+1]])
add(s,mesh(v,f,SAND),'terrain');save(s,'terrain')
s=scene();add(s,stone(-2.2,0,1.8,10,10),'pillar_left');add(s,stone(2.4,.5,2,13,11),'pillar_right');save(s,'twin_pillars')
# arch tube vertical plane, open center
s=scene(); v=[]; f=[]; n=12; steps=24
for i in range(steps+1):
 q=np.pi*i/steps; cx=6.3*np.cos(q); cy=7.6*np.sin(q); rad=1.55+0.32*np.sin(i*1.7)
 for j in range(n):
  a=2*np.pi*j/n; rr=rad*(1+.10*np.sin(i*3+j*2));v.append([cx+np.cos(q)*rr*np.cos(a),cy+np.sin(q)*rr*np.cos(a),rr*np.sin(a)])
for i in range(steps):
 for j in range(n):
  a=i*n+j;b=i*n+(j+1)%n;f.extend([[a,b,a+n],[b,b+n,a+n]])
for j in range(1,n-1):f.extend([[0,j+1,j],[steps*n,steps*n+j,steps*n+j+1]])
a=mesh(v,f,[173,89,51]);a.fix_normals();add(s,a,'arch_span');add(s,stone(-6.3,0,2,2.2,9),'left_base');add(s,stone(6.3,0,2,2.2,8),'right_base');save(s,'sandstone_arch')
s=scene();add(s,stone(-2,0,2.6,5.5,15),'split_left');add(s,stone(2.1,.1,2.2,5,16),'split_right');save(s,'split_boulder')
s=scene();add(s,stone(0,0,1.25,1.7,21),'lookout_cairn_base');add(s,ball([0,1.65,0],[.75,.43,.66],ROCK),'cairn_top');add(s,ball([0,2.07,0],[.46,.28,.43],DARK),'cairn_cap');save(s,'lookout_cairn')
for i in range(3):
 s=scene();add(s,stone(0,0,5.0+i,15+i*4,50+i),'cliff');add(s,stone(4,1,3,10+i*2,60+i),'cliff_buttress');save(s,'cliff_'+str(i+1))
s=scene();add(s,ball([0,.36,0],[1,.5,.7],ROCK),'boulder');save(s,'boulder')
s=scene();
# open-front simple tent, roof pitched and rear wall
add(s,mesh([[-3,0,-2],[3,0,-2],[-3,2.4,0],[3,2.4,0],[-3,0,2],[3,0,2]],[[0,1,2],[1,3,2],[2,3,4],[3,5,4],[0,2,4],[1,5,3]], [58,43,36]),'tent_cloth');add(s,cylinder([-2.7,1.2,0],.07,.07,2.4,[92,65,42]),'pole_l');add(s,cylinder([2.7,1.2,0],.07,.07,2.4,[92,65,42]),'pole_r');save(s,'trail_tent')
# articulated characters, +Z faces forward, origin at feet
for guide in [False,True]:
 s=scene(); cloth=[93,70,52] if guide else [221,213,189]; scarf=[229,221,203]; red=[144,43,39]; skin=[165,111,77]; boots=[63,43,34]
 group(s,'body');add(s,cylinder([0,1.11,0],.30,.23,.68,cloth),'robe','body');add(s,ball([0,1.48,0],[.24,.14,.18],cloth),'shoulders','body');add(s,cylinder([0,1.18,0],.255,.25,.095,[80,56,38]),'belt','body');add(s,ball([0,1.68,0],[.145,.19,.14],skin),'head','body');add(s,ball([0,1.78,-.015],[.176,.13,.17],scarf),'headwrap','body');add(s,cylinder([0,1.83,-.012],.16,.155,.042,[35,29,25]),'agal','body');
 add(s,box([0,1.59,-.14],[.27,.38,.075],scarf),'scarf_back','body');
 for i in range(3):
  for j in range(4):add(s,box([-.10+j*.067,1.46+i*.087,-.183],[.047,.049,.009],red),'check_%s_%s'%(i,j),'body')
 for side,x in [('L',-.16),('R',.16)]:
  group(s,'leg_'+side,'body',(x,.84,0));add(s,cylinder([0,-.29,0],.105,.13,.57,cloth),'trouser_'+side,'leg_'+side);add(s,box([0,-.73,.055],[.17,.16,.29],boots),'boot_'+side,'leg_'+side)
 for side,x in [('L',-.29),('R',.29)]:
  group(s,'arm_'+side,'body',(x,1.42,0));add(s,cylinder([0,-.20,0],.083,.105,.40,cloth),'sleeve_'+side,'arm_'+side);add(s,ball([0,-.45,0],[.073,.095,.072],skin),'hand_'+side,'arm_'+side)
 if guide:add(s,cylinder([.44,.64,.17],.027,.027,1.28,[100,71,44]),'staff','body')
 name='bedouin_guide' if guide else 'bedouin_player';save(s,name)
 # Inject glTF animation channels for articulated node rotations and body bob.
 path=M/(name+'.glb'); raw=path.read_bytes(); jl,jt=struct.unpack_from('<II',raw,12); g=json.loads(raw[20:20+jl]); bl,bt=struct.unpack_from('<II',raw,20+jl); buf=bytearray(raw[28+jl:28+jl+bl]); nodes={n.get('name'):i for i,n in enumerate(g['nodes'])};
 for name2 in ['body','leg_L','leg_R','arm_L','arm_R']:
  n=g['nodes'][nodes[name2]]; mat=n.pop('matrix',None)
  if mat:n['translation']=mat[12:15]
 def accessor(a,typ):
  a=np.array(a,dtype='<f4'); off=len(buf);buf.extend(a.tobytes()); g['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':a.nbytes}); d={'bufferView':len(g['bufferViews'])-1,'componentType':5126,'count':len(a),'type':typ};
  if typ=='SCALAR':d.update(min=[float(a.min())],max=[float(a.max())]);
  g['accessors'].append(d);return len(g['accessors'])-1
 g['animations']=[]
 for clip,dur,amp in [('Idle',2.0,.035),('Walk',.85,.48),('Run',.60,.82)]:
  ts=np.linspace(0,dur,17);ti=accessor(ts,'SCALAR'); anim={'name':clip,'samplers':[],'channels':[]}
  for nd,sign,ratio in [('leg_L',1,1),('leg_R',-1,1),('arm_L',-1,.63),('arm_R',1,.63)]:
   ang=np.sin(ts/dur*2*np.pi)*amp*sign*ratio; vals=[[np.sin(a/2),0,0,np.cos(a/2)] for a in ang]; ai=accessor(vals,'VEC4');anim['samplers'].append({'input':ti,'output':ai,'interpolation':'LINEAR'});anim['channels'].append({'sampler':len(anim['samplers'])-1,'target':{'node':nodes[nd],'path':'rotation'}})
  vals=[[0,(.018 if clip=='Idle' else .055)*(.5-.5*np.cos(ts0/dur*4*np.pi)),0] for ts0 in ts];ai=accessor(vals,'VEC3');anim['samplers'].append({'input':ti,'output':ai,'interpolation':'LINEAR'});anim['channels'].append({'sampler':len(anim['samplers'])-1,'target':{'node':nodes['body'],'path':'translation'}});g['animations'].append(anim)
 g['buffers'][0]['byteLength']=len(buf); j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4);buf+=b'\0'*((-len(buf))%4);path.write_bytes(struct.pack('<III',0x46546c67,2,12+8+len(j)+8+len(buf))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(buf),0x004e4942)+buf)
# tileable procedural texture reference swatches
for name,base in [('sand',[191,112,67]),('sandstone',[157,77,45]),('woven_cloth',[220,211,190])]:
 n=256; yy,xx=np.mgrid[0:n,0:n]; noise=rng.normal(0,4,(n,n)); wave1=5*np.sin(2*np.pi*(yy/n*8+ .15*np.sin(xx/n*2*np.pi))) if name=='sandstone' else 3*np.sin(xx*2*np.pi/8)*np.sin(yy*2*np.pi/8); a=np.clip(np.array(base)[None,None,:]+(noise+wave1)[:,:,None],0,255).astype('uint8');Image.fromarray(a).save(ROOT/'assets/textures'/f'{name}.png')
# quiet seamless-ish wind loop, generated audio, no recordings
sr=22050; n=sr*8; freqs=np.fft.rfftfreq(n,1/sr); spec=(rng.normal(size=len(freqs))+1j*rng.normal(size=len(freqs)))*np.exp(-freqs/550)*np.minimum(freqs/25,1); a=np.fft.irfft(spec,n);a=a/max(abs(a))*.16
with wave.open(str(ROOT/'assets/audio/desert_wind.wav'),'wb') as w:w.setparams((1,2,sr,0,'NONE','not compressed'));w.writeframes((a*32767).astype('<i2').tobytes())
