import numpy as np, trimesh as t, json, struct, math, wave
from pathlib import Path
from io import BytesIO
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
def stone(x, z, radius, height, seed, sides=23, layers=15, shape="spire"):
    random = np.random.default_rng(seed)
    vertices = []
    faces = []
    phase = random.uniform(0, 2 * np.pi, 4)
    profiles = {
        "spire": [1.0, .99, .90, .89, .79, .83, .75, .81, .66, .71, .63, .62, .48, .48, .27],
        "mesa": [1.0, .96, .90, .87, .83, .82, .77, .83, .83, .81, .76, .70, .70, .67, .57],
        "escarpment": [1.0, .97, .93, .86, .82, .79, .83, .73, .65, .62, .59, .44, .42, .36, .25]
    }
    profile = profiles[shape]
    angles = np.arange(sides) / sides * 2 * np.pi
    silhouette = 1 + .12 * np.sin(3 * angles + phase[0]) + .08 * np.cos(5 * angles + phase[1])
    for i, level in enumerate(np.linspace(0, 1, layers)):
        width = np.interp(level, np.linspace(0, 1, len(profile)), profile)
        ledge = .93 + .07 * np.sin(i * 2.4 + phase[2])
        for j, angle in enumerate(angles):
            weathering = 1 + .044 * np.sin(angle * 7 + i * .8 + phase[3])
            rad = radius * width * silhouette[j] * ledge * weathering
            undulation = np.sin(angle * 2 + level * 3 + phase[2]) * np.sin(level * np.pi) * .027
            if shape == "escarpment":
                undulation += .18 * level * np.cos(angle + phase[1])
            length = 1.36 if shape == "mesa" else 1.15 if shape == "escarpment" else 1
            vertices.append([
                x + np.cos(angle) * rad * length + radius * level * .30 * np.cos(phase[0]),
                height * (level + undulation),
                z + np.sin(angle) * rad * .81 + radius * level * .26 * np.sin(phase[1])
            ])
    for i in range(layers - 1):
        for j in range(sides):
            a = i * sides + j
            b = i * sides + (j + 1) % sides
            faces.extend([[a, a + sides, b], [b, a + sides, b + sides]])
    cap = (layers - 1) * sides
    for j in range(1, sides - 1):
        faces.extend([[0, j, j + 1], [cap, cap + j + 1, cap + j]])
    form = mesh(vertices, faces, ROCK)
    form.fix_normals()
    return form


def height(x, z):
    rise = np.clip((-z - 55) / 27, 0, 1)
    west_edge = np.clip((x + 39) / 27, 0, 1)
    spur = 10 * rise**2 * (3 - 2 * rise) * west_edge**2 * (3 - 2 * west_edge)
    saddle = 2.4 * np.exp(-((x + 8) / 5.5)**2 - ((z + 70) / 9)**2)
    crest_bank = 2.4 * np.exp(-((x - 1) / 11)**2 - ((z + 91) / 4.5)**2)
    dunes = .46 * np.sin(x * .115 + z * .038) + .23 * np.sin(z * .23 - x * .11)
    shoulder = 1.3 * np.exp(-((x + 24) / 23)**2 - ((z + 50) / 23)**2)
    bowl = -.9 * np.exp(-((x - 15) / 26)**2 - ((z + 31) / 17)**2)
    return spur + saddle + crest_bank + dunes + shoulder + bowl

# Coarse samples outside the play area carry the valley under the distant cliffs.
s = scene()
xs = np.concatenate((np.linspace(-186, -98, 16, endpoint=False), np.arange(-98, 99, 1.75), np.linspace(99, 154, 8)))
zs = np.concatenate((np.linspace(-192, -110, 14, endpoint=False), np.arange(-110, 52, 1.75), np.linspace(52, 96, 8)))
v = [[x, height(x, z), z] for z in zs for x in xs]
f = []
nx = len(xs)
for i in range(len(zs)-1):
 for j in range(nx-1):
  a=i*nx+j; f.extend([[a,a+nx,a+1],[a+1,a+nx,a+nx+1]])
terrain = mesh(v, f, SAND)
terrain.vertex_normals
add(s, terrain, 'terrain')
save(s, 'terrain')

s = scene()
add(s, stone(-2.2, 0, 1.8, 8.7, 10, shape='mesa'), 'pillar_left')
add(s, stone(2.4, .5, 2, 13.6, 11, shape='escarpment'), 'pillar_right')
save(s, 'twin_pillars')

# arch tube vertical plane, open center
s=scene(); v=[]; f=[]; n=16; steps=32
for i in range(steps+1):
 q=np.pi*i/steps
 cx=6.3*np.cos(q)+.74*np.sin(q)**2
 cy=7.2*np.sin(q)**.89+.72*np.sin(q*2)
 cz=.42*np.sin(q*2)-.19*np.sin(q)
 rad=1.46+.28*np.sin(q*5)+.30*np.cos(q*2)+.11*np.cos(q)
 for j in range(n):
  a=2*np.pi*j/n; rr=rad*(1+.11*np.sin(q*8+a*3)+.07*np.sin(a*6-q*4));v.append([cx+np.cos(q)*rr*np.cos(a),cy+np.sin(q)*rr*np.cos(a),cz+rr*np.sin(a)])
for i in range(steps):
 for j in range(n):
  a=i*n+j;b=i*n+(j+1)%n;f.extend([[a,b,a+n],[b,b+n,a+n]])
for j in range(1,n-1):f.extend([[0,j+1,j],[steps*n,steps*n+j,steps*n+j+1]])
a=mesh(v,f,[173,89,51]);a.fix_normals();add(s,a,'arch_span');add(s,stone(-6.3,0,2,2.8,9,shape='mesa'),'left_base');add(s,stone(6.3,0,2,2.1,8),'right_base');save(s,'sandstone_arch')
s = scene()
for side, center, width, top, seed in [(-1, -2.0, 2.82, 5.7, 15), (1, 2.1, 2.65, 5.8, 16)]:
    slab = stone(center, 0, width, top, seed, shape='mesa')
    y, z = slab.vertices[:, 1], slab.vertices[:, 2]
    slab.vertices[:, 0] = center + (slab.vertices[:, 0] - center) / 1.2
    fracture = side * (.29 + .035 * y) + .19 * np.sin(1.2 * y + .6 * z)
    slab.vertices[:, 0] = np.minimum(slab.vertices[:, 0], fracture) if side < 0 else np.maximum(slab.vertices[:, 0], fracture)
    slab.vertices[:, 1] += .16 * slab.vertices[:, 0] * np.minimum(1, y)
    add(s, slab, 'split_left' if side < 0 else 'split_right')
save(s, 'split_boulder')
s=scene();add(s,stone(0,0,1.25,1.7,21),'lookout_cairn_base');add(s,ball([0,1.65,0],[.75,.43,.66],ROCK),'cairn_top');add(s,ball([0,2.07,0],[.46,.28,.43],DARK),'cairn_cap');save(s,'lookout_cairn')
for i in range(3):
    for quality, sides, layers in [('', 24, 16), ('_lod', 10, 7)]:
        massif = scene()
        add(massif, stone(0, 0, 5.0+i, 15+i*4, 50+i, sides, layers, ['mesa', 'escarpment', 'spire'][i]), 'cliff')
        add(massif, stone(4, 1, 3.1, 10+i*2, 60+i, sides, layers), 'cliff_buttress')
        add(massif, stone(-3.0, -.9, 2.6, 8+i*2, 66+i, sides, layers), 'cliff_shelf')
        save(massif, f'cliff_{i+1}{quality}')

s = scene()
add(s, stone(0, 0, 1, .8, 67, 11, 5), 'boulder')
save(s, 'boulder')

s = scene()
# Low, open-front woven shelter with a sloping back and segmented fabric bays.
vertices = []
for x in np.linspace(-3.7, 3.7, 9):
    sag = .15 * np.sin((x + 3.7) / 7.4 * np.pi * 3)**2
    vertices.extend([[x, .16, -2.4], [x, 2.35-sag, -.05], [x, 1.92-sag, 2.1]])
for bay in range(8):
    faces = []
    for side in range(2):
        a = bay * 3 + side
        faces.extend([[a, a+1, a+3], [a+1, a+4, a+3]])
    cloth = mesh(vertices, faces, [48, 33, 29] if bay % 2 == 0 else [64, 43, 35])
    cloth.visual.material.doubleSided = True
    add(s, cloth, f'woven_bay_{bay}')
for i, x in enumerate([-3.5, 0, 3.5]):
    add(s, cylinder([x, .96, 2.04], .046, .038, 1.92, [92, 65, 42]), f'pole_{i}')
    add(s, cylinder([x, 1.16, -.04], .048, .04, 2.32, [92, 65, 42]), f'ridge_{i}')
add(s, box([0, .06, .48], [5.9, .08, 2.5], [111, 59, 42]), 'woven_mat')
save(s, 'trail_tent')

def drape(rings, tint, folds=0, segments=20):
    """Make a tailored garment from elliptical cross sections."""
    vertices = []
    faces = []
    for index, (y, width, depth, z) in enumerate(rings):
        for j in range(segments):
            q = 2 * np.pi * j / segments
            pleat = 1 + folds * np.sin(q * 6 + index * .39)
            vertices.append([np.cos(q) * width * pleat, y, z + np.sin(q) * depth * pleat])
    for i in range(len(rings) - 1):
        for j in range(segments):
            a = i * segments + j
            b = i * segments + (j + 1) % segments
            faces.extend([[a, a + segments, b], [b, a + segments, b + segments]])
    garment = mesh(vertices, faces, tint)
    garment.fix_normals()
    garment.vertex_normals
    return garment


def rounded_form(center, scales, tint):
    form = t.creation.icosphere(subdivisions=2)
    form.vertices *= scales
    form.vertices += center
    form.vertex_normals
    return color(form, tint)


def sew_strip(points, width, tint):
    vertices = []
    faces = []
    for index, point in enumerate(points):
        previous = np.array(points[max(0, index - 1)])
        following = np.array(points[min(len(points) - 1, index + 1)])
        dx, dy = (following - previous)[:2]
        across = np.array([dy, -dx, 0]) / max(np.hypot(dx, dy), .001) * width * .5
        vertices.extend([point - across, point + across])
        if index:
            a = 2 * (index - 1)
            faces.extend([[a, a + 2, a + 1], [a + 1, a + 2, a + 3]])
    strip = mesh(vertices, faces, tint)
    strip.visual.material.doubleSided = True
    return strip


def join_details(parts, tint, double_sided=False):
    vertices, faces, normals = [], [], []
    offset = 0
    for part in parts:
        vertices.extend(part.vertices)
        faces.extend(part.faces + offset)
        normals.extend(part.vertex_normals)
        offset += len(part.vertices)
    combined = mesh(vertices, faces, tint)
    combined.vertex_normals = np.array(normals)
    combined.visual.material.doubleSided = double_sided
    return combined


# Meter-scale characters. The bone hierarchy is animated through glTF node transforms.
for guide in [False, True]:
 s = scene()
 cloth = [151, 90, 62] if guide else [55, 94, 101]
 lining = [191, 148, 109] if guide else [56, 66, 61]
 trim = [209, 173, 128] if guide else [170, 141, 98]
 scarf = [218, 199, 169] if guide else [192, 172, 135]
 skin = [111, 67, 49] if guide else [139, 91, 66]
 leather = [79, 52, 39] if guide else [94, 65, 43]
 features = [43, 31, 26]
 group(s, 'body')
 add(s, drape([
     (.50, .267, .223, .023), (.56, .263, .211, .024), (.68, .249, .194, .01),
     (.83, .216, .158, 0), (.94, .191, .135, 0), (1.05, .184, .125, -.002),
     (1.18, .194, .139, .003), (1.29, .214, .146, .002), (1.39, .228, .126, -.001),
     (1.46, .172, .100, -.007), (1.49, .078, .071, 0)
 ], cloth, .11, 32), 'thobe', 'body')
 add(s, drape([
     (.50, .270, .226, .023), (.528, .270, .223, .023), (.55, .265, .217, .024)
 ], trim, .107, 32), 'hem_binding', 'body')
 add(s, drape([
     (1.45, .103, .076, .038), (1.482, .077, .073, .011), (1.518, .077, .071, .005)
 ], trim), 'collar', 'body')
 add(s, sew_strip([(0, 1.445, .132), (.003, 1.315, .155), (.008, 1.15, .144), (.012, 1.072, .134)],
                  .032, trim), 'front_seam', 'body')
 add(s, drape([(.962, .195, .144, .001), (1.002, .193, .143, -.002),
               (1.039, .188, .137, -.002)], leather, .023, 26), 'travel_belt', 'body')
 face = [rounded_form([0, 1.51, .008], [.065, .089, .066], skin),
         rounded_form([0, 1.645, .024], [.099, .135, .099], skin),
         rounded_form([0, 1.650, .116], [.024, .036, .027], skin)]
 add(s, join_details(face, skin), 'head_and_neck', 'body')
 rear = mesh([[-.109,1.754,-.066], [0,1.76,-.121], [.113,1.744,-.068],
              [-.146,1.62,-.109], [-.067,1.60,-.151], [.051,1.604,-.168], [.145,1.60,-.102],
              [-.127,1.46,-.138], [-.057,1.48,-.16], [.051,1.466,-.181], [.12,1.452,-.119],
              [-.076,1.357,-.125], [-.040,1.343,-.153], [.05,1.36,-.174], [.101,1.407,-.132]],
             [[0,3,4], [0,4,1], [1,4,5], [1,5,2], [2,5,6], [3,7,8], [3,8,4], [4,8,9], [4,9,5],
              [5,9,10], [5,10,6], [7,11,12], [7,12,8], [8,12,13], [8,13,9], [9,13,14], [9,14,10]], scarf)
 wraps = [rounded_form([0, 1.752, -.005], [.125, .079, .123], scarf), rear]
 facial_features = []
 for sign, label in [(-1, 'L'), (1, 'R')]:
  facial_features.extend([ball([sign*.039, 1.679, .116], [.015, .005, .006], features),
                          ball([sign*.039, 1.696, .112], [.021, .0045, .005], features)])
  wraps.append(mesh([[sign*.082,1.771,.076], [sign*.129,1.733,-.038], [sign*.143,1.52,-.081],
                     [sign*.120,1.552,.056], [sign*.116,1.674,.084], [sign*.135,1.641,.008]],
                    [[0,1,5], [0,5,4], [4,5,3], [5,2,3], [1,2,5]], scarf))

  group(s, 'leg_'+label, 'body', (sign*.095, .84, 0))
  add(s, drape([(-.428,.063,.065,0),(-.31,.076,.078,0),(-.12,.093,.09,.002),(0,.097,.094,0)], lining, .07), 'trouser_'+label, 'leg_'+label)
  group(s, 'shin_'+label, 'leg_'+label, (0, -.415, .012))
  add(s, drape([(-.33,.050,.049,0),(-.23,.054,.059,-.009),(-.10,.067,.071,-.011),(0,.067,.067,0)], lining, .08), 'lower_leg_'+label, 'shin_'+label)
  add(s, rounded_form([0,-.350,.046],[.068,.066,.125],leather), 'boot_'+label, 'shin_'+label)
  add(s, rounded_form([0,-.385,.047],[.069,.032,.127],[43, 34, 30]), 'sole_'+label, 'shin_'+label)

  group(s, 'arm_'+label, 'body', (sign*.207, 1.414, .007))
  add(s, drape([(-.26,.060,.063,0),(-.18,.068,.067,-.005),(-.076,.082,.076,-.005),(0,.083,.081,0),(.057,.043,.054,.001)], cloth, .09, 24), 'sleeve_'+label, 'arm_'+label)
  group(s, 'elbow_'+label, 'arm_'+label, (0, -.239, 0))
  add(s, drape([(-.21,.043,.045,.013),(-.135,.051,.052,.011),(-.06,.061,.059,.006),(0,.062,.064,0)], cloth, .07), 'forearm_'+label, 'elbow_'+label)
  add(s, drape([(-.216,.045,.047,.013),(-.186,.050,.050,.012)], trim, .032, 18), 'cuff_'+label, 'elbow_'+label)
  add(s, rounded_form([0,-.249,.022],[.040,.061,.038],skin), 'hand_'+label, 'elbow_'+label)

 add(s, join_details(wraps, scarf, double_sided=True), 'scarf_wrap', 'body')
 band = [37, 30, 27] if guide else [73, 63, 49]
 add(s, drape([(1.783, .116, .112, -.009), (1.791, .121, .117, -.009), (1.800, .117, .114, -.009),
              (1.808, .119, .113, -.008), (1.816, .114, .107, -.008)], band, .02, 32), 'head_band', 'body')
 if guide:
  facial_features.append(rounded_form([0, 1.577, .087], [.072, .060, .046], features))
  add(s, cylinder([.035,-.531,.056],.022,.016,1.12,[111,78,52],14), 'walking_staff', 'elbow_R')
  add(s, cylinder([.035,-.231,.056],.023,.024,.114,trim,14), 'staff_grip', 'elbow_R')
 else:
  add(s, drape([(1.032,.102,.067,-.190),(1.052,.135,.090,-.193),(1.093,.149,.102,-.196),
                (1.226,.148,.107,-.201),(1.302,.138,.093,-.193),(1.334,.101,.070,-.182),
                (1.347,.038,.037,-.173),(1.350,.002,.002,-.172)], [109,79,55], .035, 24), 'trail_pack', 'body')
  add(s, drape([(1.217,.151,.109,-.203),(1.246,.153,.111,-.204),(1.303,.143,.099,-.195),
                (1.337,.105,.075,-.179),(1.355,.039,.042,-.170),(1.360,.002,.002,-.170)], [170,124,75], .036, 24), 'pack_flap', 'body')
  straps = [sew_strip([(sign*.115,1.436,-.119),(sign*.138,1.477,.002),(sign*.140,1.416,.112),
                       (sign*.111,1.267,.136),(sign*.107,1.098,.129)], .036, leather) for sign in [-1, 1]]
  straps.append(sew_strip([(-.110,1.239,.15),(0,1.217,.17),(.113,1.208,.152)], .025, leather))
  straps.extend(sew_strip([(sign*.073,1.325,-.269),(sign*.077,1.276,-.304),(sign*.079,1.208,-.305),
                           (sign*.078,1.125,-.291),(sign*.067,1.068,-.274)], .026, leather) for sign in [-1, 1])
  add(s, join_details(straps, leather, double_sided=True), 'pack_harness', 'body')
  add(s, rounded_form([-.182,1.001,-.083],[.062,.086,.057],[166,112,62]), 'trail_flask', 'body')
 add(s, join_details(facial_features, features), 'facial_features', 'body')
 name='bedouin_guide' if guide else 'bedouin_player';save(s,name)
 # Inject glTF animation channels for articulated node rotations and body bob.
 path=M/(name+'.glb'); raw=path.read_bytes(); jl,jt=struct.unpack_from('<II',raw,12); g=json.loads(raw[20:20+jl]); bl,bt=struct.unpack_from('<II',raw,20+jl); buf=bytearray(raw[28+jl:28+jl+bl]); nodes={n.get('name'):i for i,n in enumerate(g['nodes'])};
 for name2 in ['body','leg_L','leg_R','shin_L','shin_R','arm_L','arm_R','elbow_L','elbow_R']:
  n=g['nodes'][nodes[name2]]; mat=n.pop('matrix',None)
  if mat:n['translation']=mat[12:15]
 def accessor(a,typ):
  a=np.array(a,dtype='<f4'); off=len(buf);buf.extend(a.tobytes()); g['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':a.nbytes}); d={'bufferView':len(g['bufferViews'])-1,'componentType':5126,'count':len(a),'type':typ};
  if typ=='SCALAR':d.update(min=[float(a.min())],max=[float(a.max())]);
  g['accessors'].append(d);return len(g['accessors'])-1
 g['animations']=[]
 for clip,dur,amp in [('Idle',2.0,.035),('Walk',.85,.48),('Run',.60,.82)]:
  ts=np.linspace(0,dur,17);ti=accessor(ts,'SCALAR'); anim={'name':clip,'samplers':[],'channels':[]}
  for nd, sign in [('leg_L', 1), ('leg_R', -1), ('shin_L', 1), ('shin_R', -1),
                   ('arm_L', -1), ('arm_R', 1), ('elbow_L', -1), ('elbow_R', 1)]:
   stride = np.sin(ts / dur * 2 * np.pi) * sign
   if nd.startswith('shin'):
    angles = -.045 - np.maximum(stride, 0) * amp * .78
   elif nd.startswith('elbow'):
    angles = .13 + np.maximum(stride, 0) * amp * .43
   else:
    angles = stride * amp * (.56 if nd.startswith('arm') else .66)
   vals = [[np.sin(angle/2), 0, 0, np.cos(angle/2)] for angle in angles]
   ai = accessor(vals, 'VEC4')
   anim['samplers'].append({'input':ti,'output':ai,'interpolation':'LINEAR'})
   anim['channels'].append({'sampler':len(anim['samplers'])-1,'target':{'node':nodes[nd],'path':'rotation'}})
  vals=[[0,(.018 if clip=='Idle' else .034)*(.5-.5*np.cos(ts0/dur*4*np.pi)),0] for ts0 in ts];ai=accessor(vals,'VEC3');anim['samplers'].append({'input':ti,'output':ai,'interpolation':'LINEAR'});anim['channels'].append({'sampler':len(anim['samplers'])-1,'target':{'node':nodes['body'],'path':'translation'}});g['animations'].append(anim)
 g['buffers'][0]['byteLength']=len(buf); j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4);buf+=b'\0'*((-len(buf))%4);path.write_bytes(struct.pack('<III',0x46546c67,2,12+8+len(j)+8+len(buf))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(buf),0x004e4942)+buf)
# Tileable procedural grain maps. DDS levels are concatenated per the DDS
# header format because Pillow's DXT1 writer emits one level at a time.
def compressed_texture(image, path):
    levels = []
    header = None
    while True:
        output = BytesIO()
        image.save(output, format='DDS', pixel_format='DXT1')
        encoded = output.getvalue()
        if header is None:
            header = bytearray(encoded[:128])
        levels.append(encoded[128:])
        if image.size == (1, 1):
            break
        image = image.resize(tuple(max(1, size // 2) for size in image.size), Image.Resampling.BOX)
    flags = struct.unpack_from('<I', header, 8)[0]
    caps = struct.unpack_from('<I', header, 108)[0]
    struct.pack_into('<I', header, 8, flags | 0x20000)
    struct.pack_into('<I', header, 28, len(levels))
    struct.pack_into('<I', header, 108, caps | 0x400008)
    path.write_bytes(header + b''.join(levels))


def tile_noise(random, size, columns, rows):
    lattice = random.uniform(-1, 1, (rows, columns))
    y, x = np.mgrid[0:size, 0:size] / size
    x *= columns
    y *= rows
    left, top = x.astype(int), y.astype(int)
    right, bottom = (left + 1) % columns, (top + 1) % rows
    horizontal, vertical = x - left, y - top
    horizontal = horizontal**2 * (3 - 2 * horizontal)
    vertical = vertical**2 * (3 - 2 * vertical)
    a = lattice[top, left] * (1 - horizontal) + lattice[top, right] * horizontal
    b = lattice[bottom, left] * (1 - horizontal) + lattice[bottom, right] * horizontal
    return a * (1 - vertical) + b * vertical


def sandstone_texture(size):
    random = np.random.default_rng(87)
    beds = tile_noise(random, size, 8, 23)
    grains = tile_noise(random, size, 35, 64)
    pitting = np.maximum(tile_noise(random, size, 89, 81), .15) - .15
    flecks = random.uniform(-1, 1, (size, size))
    mineral = beds * 27 + grains * 15 - pitting * 37 + flecks * 5
    return np.clip(np.stack([156 + mineral, 100 + mineral * .85, 72 + mineral * .74], axis=-1), 0, 255).astype('uint8')


for name, base in [('sand', [191, 112, 67]), ('sandstone', [157, 77, 45]), ('woven_cloth', [220, 211, 190])]:
    size = 256
    noise = rng.normal(0, 4, (size, size))
    if name == 'sandstone':
        pixels = sandstone_texture(size)
    else:
        y, x = np.mgrid[0:size, 0:size]
        weave = 3 * np.sin(x * 2 * np.pi / 8) * np.sin(y * 2 * np.pi / 8)
        pixels = np.clip(np.array(base)[None, None, :] + (noise + weave)[:, :, None], 0, 255).astype('uint8')
    image = Image.fromarray(pixels)
    image.save(ROOT/'assets/textures'/f'{name}.png')
    compressed_texture(image, ROOT/'assets/textures'/f'{name}.dds')
# quiet seamless-ish wind loop, generated audio, no recordings
sr=22050; n=sr*8; freqs=np.fft.rfftfreq(n,1/sr); spec=(rng.normal(size=len(freqs))+1j*rng.normal(size=len(freqs)))*np.exp(-freqs/550)*np.minimum(freqs/25,1); a=np.fft.irfft(spec,n);a=a/max(abs(a))*.16
with wave.open(str(ROOT/'assets/audio/desert_wind.wav'),'wb') as w:w.setparams((1,2,sr,0,'NONE','not compressed'));w.writeframes((a*32767).astype('<i2').tobytes())
